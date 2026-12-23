from datetime import datetime, timedelta, timezone
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import (
    create_access_token,
    generate_otp_code,
    hash_otp_code,
    hash_password,
    verify_otp_code,
    verify_password,
)
from app.config import settings
from app.database import get_db
from app.dependencies import get_current_user
from app.email_service import is_admin_email_allowed, send_admin_otp_email
from app.models import AdminOTPCode, User, utc_now
from app.schemas import (
    AdminForgotPasswordOTPRequest,
    AdminForgotPasswordVerifyRequest,
    AdminPasswordResetResponse,
    AdminSetupOTPRequest,
    AdminSetupVerifyRequest,
    OTPDispatchResponse,
    TokenResponse,
    UserLoginRequest,
    UserRegisterRequest,
    UserResponse,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

MAX_OTP_ATTEMPTS = 5


def _as_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _issue_admin_otp(
    db: Session,
    email: str,
    purpose: Literal["setup", "reset"],
    full_name: str | None = None,
) -> OTPDispatchResponse:
    now = utc_now()
    prior_active = db.scalars(
        select(AdminOTPCode).where(
            AdminOTPCode.email == email,
            AdminOTPCode.purpose == purpose,
            AdminOTPCode.used_at.is_(None),
        )
    ).all()
    for row in prior_active:
        row.used_at = now

    otp_code = generate_otp_code()
    sent_via_email, demo_otp = send_admin_otp_email(
        recipient_email=email,
        otp_code=otp_code,
        purpose=purpose,
        full_name=full_name,
    )

    otp_record = AdminOTPCode(
        email=email,
        full_name=full_name,
        purpose=purpose,
        otp_hash=hash_otp_code(email, purpose, otp_code),
        expires_at=now + timedelta(minutes=settings.OTP_EXPIRE_MINUTES),
    )
    db.add(otp_record)
    db.commit()

    delivery_mode: Literal["email", "demo"] = "email" if sent_via_email else "demo"
    message = (
        f"A 6-digit verification OTP has been sent to {email}."
        if sent_via_email
        else f"Verification OTP generated for {email} (SMTP not configured; prototype OTP displayed below)."
    )
    return OTPDispatchResponse(
        message=message,
        email=email,
        expires_in_minutes=settings.OTP_EXPIRE_MINUTES,
        delivery_mode=delivery_mode,
        demo_otp=demo_otp,
    )


def _consume_admin_otp(
    db: Session,
    email: str,
    purpose: Literal["setup", "reset"],
    otp_code: str,
) -> AdminOTPCode:
    record = db.scalar(
        select(AdminOTPCode)
        .where(
            AdminOTPCode.email == email,
            AdminOTPCode.purpose == purpose,
            AdminOTPCode.used_at.is_(None),
        )
        .order_by(AdminOTPCode.created_at.desc(), AdminOTPCode.id.desc())
    )
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active verification OTP found for this email. Please request a new OTP.",
        )

    now = utc_now()
    if _as_utc(record.expires_at) < now:
        record.used_at = now
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This verification OTP has expired. Please request a new OTP.",
        )

    if record.attempts >= MAX_OTP_ATTEMPTS:
        record.used_at = now
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many invalid OTP attempts. Please request a new OTP.",
        )

    if not verify_otp_code(email, purpose, otp_code, record.otp_hash):
        record.attempts += 1
        if record.attempts >= MAX_OTP_ATTEMPTS:
            record.used_at = now
        db.commit()
        remaining = max(0, MAX_OTP_ATTEMPTS - record.attempts)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid verification OTP. {remaining} attempt(s) remaining.",
        )

    record.used_at = now
    return record


@router.post(
    "/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_citizen(
    payload: UserRegisterRequest,
    db: Session = Depends(get_db),
):
    normalized_email = payload.email.strip().lower()
    existing = db.scalar(select(User).where(User.email == normalized_email))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    # Security: Public registration is strictly locked to the 'citizen' role.
    user = User(
        full_name=payload.full_name.strip(),
        email=normalized_email,
        hashed_password=hash_password(payload.password),
        role="citizen",
        locality=payload.locality.strip() if payload.locality else None,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token, expires_at = create_access_token(
        subject=str(user.id),
        role=user.role,
        email=user.email,
    )
    return TokenResponse(
        access_token=token,
        expires_at=expires_at,
        user=UserResponse.model_validate(user),
    )


@router.post("/login", response_model=TokenResponse)
def login_user(
    payload: UserLoginRequest,
    db: Session = Depends(get_db),
):
    normalized_email = payload.email.strip().lower()
    user = db.scalar(select(User).where(User.email == normalized_email))

    if user is None or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if payload.portal == "admin" and user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator credentials are required for the Admin portal.",
        )

    if payload.portal == "citizen" and user.role != "citizen":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator accounts must sign in through the Admin Login portal.",
        )

    token, expires_at = create_access_token(
        subject=str(user.id),
        role=user.role,
        email=user.email,
    )
    return TokenResponse(
        access_token=token,
        expires_at=expires_at,
        user=UserResponse.model_validate(user),
    )


@router.post("/admin/setup/request-otp", response_model=OTPDispatchResponse)
def request_admin_setup_otp(
    payload: AdminSetupOTPRequest,
    db: Session = Depends(get_db),
):
    normalized_email = payload.email.strip().lower()
    if not is_admin_email_allowed(normalized_email):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This email address is not authorized for Administrator setup.",
        )

    existing = db.scalar(select(User).where(User.email == normalized_email))
    if existing is not None:
        if existing.role == "admin":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An administrator account already exists for this email. Sign in with your password or use Forgot Password.",
            )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This email is already registered as a Citizen account.",
        )

    return _issue_admin_otp(
        db=db,
        email=normalized_email,
        purpose="setup",
        full_name=payload.full_name.strip(),
    )


@router.post(
    "/admin/setup/verify",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
)
def verify_admin_setup_otp(
    payload: AdminSetupVerifyRequest,
    db: Session = Depends(get_db),
):
    normalized_email = payload.email.strip().lower()
    if not is_admin_email_allowed(normalized_email):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This email address is not authorized for Administrator setup.",
        )

    existing = db.scalar(select(User).where(User.email == normalized_email))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    otp_record = _consume_admin_otp(
        db=db,
        email=normalized_email,
        purpose="setup",
        otp_code=payload.otp_code,
    )

    admin_user = User(
        full_name=(otp_record.full_name or "Municipal Administrator").strip(),
        email=normalized_email,
        hashed_password=hash_password(payload.password),
        role="admin",
    )
    db.add(admin_user)
    db.commit()
    db.refresh(admin_user)

    token, expires_at = create_access_token(
        subject=str(admin_user.id),
        role=admin_user.role,
        email=admin_user.email,
    )
    return TokenResponse(
        access_token=token,
        expires_at=expires_at,
        user=UserResponse.model_validate(admin_user),
    )


@router.post("/admin/forgot-password/request-otp", response_model=OTPDispatchResponse)
def request_admin_forgot_password_otp(
    payload: AdminForgotPasswordOTPRequest,
    db: Session = Depends(get_db),
):
    normalized_email = payload.email.strip().lower()
    user = db.scalar(select(User).where(User.email == normalized_email))
    if user is None or user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No administrator account found for this email. Complete First-Time Setup first.",
        )

    return _issue_admin_otp(
        db=db,
        email=normalized_email,
        purpose="reset",
        full_name=user.full_name,
    )


@router.post("/admin/forgot-password/verify", response_model=AdminPasswordResetResponse)
def verify_admin_forgot_password_otp(
    payload: AdminForgotPasswordVerifyRequest,
    db: Session = Depends(get_db),
):
    normalized_email = payload.email.strip().lower()
    user = db.scalar(select(User).where(User.email == normalized_email))
    if user is None or user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No administrator account found for this email.",
        )

    _consume_admin_otp(
        db=db,
        email=normalized_email,
        purpose="reset",
        otp_code=payload.otp_code,
    )

    user.hashed_password = hash_password(payload.password)
    db.commit()

    return AdminPasswordResetResponse(
        message="Password reset successful. Sign in using your email and new password.",
        email=user.email,
    )


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return UserResponse.model_validate(current_user)
