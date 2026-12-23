from email.message import EmailMessage
import logging
import smtplib

from fastapi import HTTPException, status

from app.config import settings

logger = logging.getLogger("manacity.email")


def is_admin_email_allowed(email: str) -> bool:
    """Return True if no allowlist is configured or if email matches an allowed address/@domain."""
    patterns = settings.allowed_admin_patterns
    if not patterns:
        return True
    normalized = email.strip().lower()
    return any(
        normalized.endswith(pattern) if pattern.startswith("@") else normalized == pattern
        for pattern in patterns
    )


def send_admin_otp_email(
    recipient_email: str,
    otp_code: str,
    purpose: str,
    full_name: str | None = None,
) -> tuple[bool, str | None]:
    """
    Send a 6-digit verification OTP via SMTP when configured.
    Falls back to prototype OTP delivery only when SMTP is unconfigured and OTP_DEMO_FALLBACK=True.
    """
    action_label = (
        "first-time Admin Portal account setup"
        if purpose == "setup"
        else "Admin Portal password reset"
    )
    greeting_name = full_name or "Municipal Officer"

    if settings.smtp_configured:
        msg = EmailMessage()
        msg["Subject"] = f"ManaCity AI Admin OTP: {otp_code}"
        msg["From"] = settings.SMTP_FROM_EMAIL.strip() or settings.SMTP_USER.strip()
        msg["To"] = recipient_email
        msg.set_content(
            f"Hello {greeting_name},\n\n"
            f"Your one-time verification code for {action_label} on ManaCity AI is:\n\n"
            f"    {otp_code}\n\n"
            f"This code expires in {settings.OTP_EXPIRE_MINUTES} minutes. "
            "If you did not request this, please ignore this email.\n"
        )
        try:
            with smtplib.SMTP(settings.SMTP_HOST.strip(), settings.SMTP_PORT, timeout=15) as server:
                if settings.SMTP_USE_TLS:
                    server.starttls()
                if settings.SMTP_USER.strip():
                    server.login(settings.SMTP_USER.strip(), settings.SMTP_PASSWORD)
                server.send_message(msg)
            return True, None
        except Exception as exc:
            logger.exception("Failed to send admin OTP email to %s: %s", recipient_email, exc)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Unable to send verification OTP email via SMTP. Check SMTP settings.",
            ) from exc

    if settings.OTP_DEMO_FALLBACK:
        logger.info(
            "Prototype OTP generated for %s (%s): %s",
            recipient_email,
            purpose,
            otp_code,
        )
        return False, otp_code

    raise HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail="Email OTP delivery is not configured on this server.",
    )
