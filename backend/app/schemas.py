from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator

ISSUE_CATEGORIES = (
    "Road Damage",
    "Garbage Management",
    "Drainage Problems",
    "Streetlight Issues",
    "Water Supply",
)

COMPLAINT_STATUSES = (
    "Pending",
    "Under Review",
    "In Progress",
    "Resolved",
    "Rejected",
)

PRIORITY_LEVELS = ("Low", "Medium", "High", "Critical")

DUPLICATE_STATUSES = ("None", "Flagged", "Confirmed Duplicate", "Not Duplicate")

IssueCategoryLiteral = Literal[
    "Road Damage",
    "Garbage Management",
    "Drainage Problems",
    "Streetlight Issues",
    "Water Supply",
]

ComplaintStatusLiteral = Literal[
    "Pending",
    "Under Review",
    "In Progress",
    "Resolved",
    "Rejected",
]

PriorityLiteral = Literal["Low", "Medium", "High", "Critical"]

DuplicateStatusLiteral = Literal[
    "None",
    "Flagged",
    "Confirmed Duplicate",
    "Not Duplicate",
]


class UserRegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    confirm_password: str = Field(..., min_length=6, max_length=128)
    locality: str | None = Field(default=None, max_length=120)

    @model_validator(mode="after")
    def passwords_match(self):
        if self.password != self.confirm_password:
            raise ValueError("Password and confirmation password do not match.")
        return self


class UserLoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)
    portal: Literal["citizen", "admin"] | None = None


class AdminSetupOTPRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr


class AdminSetupVerifyRequest(BaseModel):
    email: EmailStr
    otp_code: str = Field(..., min_length=6, max_length=6, pattern=r"^\d{6}$")
    password: str = Field(..., min_length=8, max_length=128)
    confirm_password: str = Field(..., min_length=8, max_length=128)

    @model_validator(mode="after")
    def passwords_match(self):
        if self.password != self.confirm_password:
            raise ValueError("Password and confirmation password do not match.")
        return self


class AdminForgotPasswordOTPRequest(BaseModel):
    email: EmailStr


class AdminForgotPasswordVerifyRequest(BaseModel):
    email: EmailStr
    otp_code: str = Field(..., min_length=6, max_length=6, pattern=r"^\d{6}$")
    password: str = Field(..., min_length=8, max_length=128)
    confirm_password: str = Field(..., min_length=8, max_length=128)

    @model_validator(mode="after")
    def passwords_match(self):
        if self.password != self.confirm_password:
            raise ValueError("Password and confirmation password do not match.")
        return self


class OTPDispatchResponse(BaseModel):
    message: str
    email: EmailStr
    expires_in_minutes: int
    delivery_mode: Literal["email", "demo"]
    demo_otp: str | None = None


class AdminPasswordResetResponse(BaseModel):
    message: str
    email: EmailStr


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: EmailStr
    role: Literal["citizen", "admin"]
    locality: str | None = None
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"
    expires_at: datetime
    user: UserResponse


class SimilarComplaintItem(BaseModel):
    complaint_id: str
    title: str
    locality: str
    category: str
    status: str
    similarity_score: float
    similarity_percent: int
    same_locality: bool


class AIAnalyzeRequest(BaseModel):
    title: str = Field(default="", max_length=200)
    description: str = Field(default="", max_length=2000)
    locality: str = Field(default="", max_length=120)
    category: IssueCategoryLiteral | None = None


class AIAnalysisSummary(BaseModel):
    predicted_category: str | None
    resolved_category: str | None
    confidence: float
    confidence_label: str
    is_uncertain: bool
    classification_reason: str
    suggested_priority: str
    priority_reason: str
    is_potential_duplicate: bool
    duplicate_note: str
    similar_complaints: list[SimilarComplaintItem] = []
    processed_at: datetime


class ComplaintHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    previous_status: str | None
    new_status: str
    remarks: str | None
    updated_by: str | None = None
    updated_at: datetime


class ComplaintResponse(BaseModel):
    id: int
    complaint_id: str
    user_id: int
    citizen_name: str
    citizen_email: str
    title: str
    description: str
    category: str
    locality: str
    landmark: str
    image_path: str | None = None
    priority: str
    status: str

    # Phase 3 AI Intelligence Output
    ai_predicted_category: str | None = None
    ai_confidence: float | None = None
    ai_classification_reason: str | None = None
    ai_suggested_priority: str | None = None
    ai_priority_reason: str | None = None
    is_potential_duplicate: bool = False
    duplicate_status: str = "None"
    similar_complaints: list[SimilarComplaintItem] = []
    ai_processed_at: datetime | None = None
    admin_category_override: bool = False
    admin_priority_override: bool = False
    admin_duplicate_notes: str | None = None
    is_demo_data: bool = False

    created_at: datetime
    updated_at: datetime
    history: list[ComplaintHistoryResponse] = []


class AdminStatusUpdateRequest(BaseModel):
    status: ComplaintStatusLiteral
    priority: PriorityLiteral | None = None
    category: IssueCategoryLiteral | None = None
    duplicate_status: DuplicateStatusLiteral | None = None
    duplicate_notes: str | None = Field(default=None, max_length=500)
    remarks: str | None = Field(default=None, max_length=1000)


class AdminDashboardStats(BaseModel):
    total_complaints: int
    pending_complaints: int
    under_review_complaints: int
    in_progress_complaints: int
    resolved_complaints: int
    rejected_complaints: int
    high_priority_complaints: int
    potential_duplicates_count: int = 0


class CategoryAnalyticsItem(BaseModel):
    category: str
    total: int
    pending: int
    resolved: int


class DistributionItem(BaseModel):
    name: str
    count: int


class AdminAnalyticsResponse(BaseModel):
    category_distribution: list[CategoryAnalyticsItem]
    status_distribution: list[DistributionItem]
    priority_distribution: list[DistributionItem]
