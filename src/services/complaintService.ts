import { CATEGORY_CONFIG } from "@/data/mockComplaints";
import { apiRequest, resolveAssetUrl } from "@/services/apiClient";
import type {
  AIAnalysisPreview,
  AdminAnalyticsData,
  AdminDashboardStats,
  Complaint,
  ComplaintStatus,
  CreateComplaintInput,
  DuplicateStatus,
  IssueCategory,
  PriorityLevel,
  SimilarComplaintMatch,
  TimelineEvent,
} from "@/types/complaint";

interface BackendHistoryDto {
  id: number;
  previous_status: string | null;
  new_status: string;
  remarks: string | null;
  updated_by?: string | null;
  updated_at: string;
}

interface BackendSimilarDto {
  complaint_id: string;
  title: string;
  locality: string;
  category: string;
  status: string;
  similarity_score: number;
  similarity_percent: number;
  same_locality: boolean;
}

interface BackendComplaintDto {
  id: number;
  complaint_id: string;
  user_id: number;
  citizen_name: string;
  citizen_email: string;
  title: string;
  description: string;
  category: IssueCategory;
  locality: string;
  landmark: string;
  image_path: string | null;
  priority: PriorityLevel;
  status: ComplaintStatus;
  ai_predicted_category?: string | null;
  ai_confidence?: number | null;
  ai_classification_reason?: string | null;
  ai_suggested_priority?: PriorityLevel | null;
  ai_priority_reason?: string | null;
  is_potential_duplicate?: boolean;
  duplicate_status?: DuplicateStatus;
  similar_complaints?: BackendSimilarDto[];
  ai_processed_at?: string | null;
  admin_category_override?: boolean;
  admin_priority_override?: boolean;
  admin_duplicate_notes?: string | null;
  is_demo_data?: boolean;
  created_at: string;
  updated_at: string;
  history: BackendHistoryDto[];
}

interface BackendStatsDto {
  total_complaints: number;
  pending_complaints: number;
  under_review_complaints: number;
  in_progress_complaints: number;
  resolved_complaints: number;
  rejected_complaints: number;
  high_priority_complaints: number;
  potential_duplicates_count?: number;
}

interface BackendAnalyticsDto {
  category_distribution: Array<{
    category: string;
    total: number;
    pending: number;
    resolved: number;
  }>;
  status_distribution: Array<{ name: string; count: number }>;
  priority_distribution: Array<{ name: string; count: number }>;
}

interface BackendAIAnalyzeDto {
  predicted_category: string | null;
  resolved_category: string | null;
  confidence: number;
  confidence_label: string;
  is_uncertain: boolean;
  classification_reason: string;
  suggested_priority: PriorityLevel;
  priority_reason: string;
  is_potential_duplicate: boolean;
  duplicate_note: string;
  similar_complaints: BackendSimilarDto[];
  processed_at: string;
}

function mapSimilarItem(dto: BackendSimilarDto): SimilarComplaintMatch {
  return {
    complaintId: dto.complaint_id,
    title: dto.title,
    locality: dto.locality,
    category: dto.category,
    status: dto.status,
    similarityScore: dto.similarity_score,
    similarityPercent: dto.similarity_percent,
    sameLocality: dto.same_locality,
  };
}

function mapHistoryItem(dto: BackendHistoryDto): TimelineEvent {
  return {
    id: String(dto.id),
    previousStatus: dto.previous_status,
    status: dto.new_status as ComplaintStatus,
    title: dto.previous_status
      ? `Status: ${dto.previous_status} → ${dto.new_status}`
      : `Complaint Registered (${dto.new_status})`,
    description: dto.remarks || `Updated to ${dto.new_status}.`,
    actor: dto.updated_by || "ManaCity Operations",
    timestamp: dto.updated_at,
  };
}

export function mapComplaintDto(dto: BackendComplaintDto): Complaint {
  const categoryMeta =
    CATEGORY_CONFIG[dto.category] || CATEGORY_CONFIG["Road Damage"];
  const created = new Date(dto.created_at);
  const etaDate = new Date(
    created.getTime() + categoryMeta.slaHours * 60 * 60 * 1000
  );
  const estimatedResolution =
    dto.status === "Resolved"
      ? "Completed"
      : dto.status === "Rejected"
        ? "Closed (Rejected)"
        : new Intl.DateTimeFormat("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }).format(etaDate);

  const hasUploadedImage = Boolean(dto.image_path);
  const imageUrl = dto.image_path
    ? resolveAssetUrl(dto.image_path)
    : categoryMeta.defaultImage;

  return {
    id: dto.complaint_id,
    dbId: dto.id,
    title: dto.title,
    description: dto.description,
    category: dto.category,
    locality: dto.locality,
    landmark: dto.landmark,
    ward: `${dto.locality} Civic Zone`,
    status: dto.status,
    priority: dto.priority,
    imageUrl,
    hasUploadedImage,
    imageAlt: hasUploadedImage
      ? `Uploaded evidence for ${dto.complaint_id}`
      : `${dto.category} reference illustration`,
    citizenName: dto.citizen_name,
    citizenEmail: dto.citizen_email,
    citizenId: dto.user_id,
    assignedDepartment: categoryMeta.department,
    aiPredictedCategory: dto.ai_predicted_category ?? null,
    aiConfidence: dto.ai_confidence ?? null,
    aiClassificationReason: dto.ai_classification_reason ?? null,
    aiSuggestedPriority: dto.ai_suggested_priority ?? null,
    aiPriorityReason: dto.ai_priority_reason ?? null,
    isPotentialDuplicate: Boolean(dto.is_potential_duplicate),
    duplicateStatus: dto.duplicate_status ?? "None",
    similarComplaints: (dto.similar_complaints ?? []).map(mapSimilarItem),
    aiProcessedAt: dto.ai_processed_at ?? null,
    adminCategoryOverride: Boolean(dto.admin_category_override),
    adminPriorityOverride: Boolean(dto.admin_priority_override),
    adminDuplicateNotes: dto.admin_duplicate_notes ?? null,
    isDemoData: Boolean(dto.is_demo_data),
    createdAt: dto.created_at,
    updatedAt: dto.updated_at,
    estimatedResolution,
    timeline: (dto.history || []).map(mapHistoryItem),
  };
}

export async function analyzeComplaintDraft(
  payload: {
    title: string;
    description: string;
    locality: string;
    category?: IssueCategory;
  },
  accessToken: string
): Promise<AIAnalysisPreview> {
  const dto = await apiRequest<BackendAIAnalyzeDto>("/api/ai/analyze", {
    method: "POST",
    body: JSON.stringify(payload),
    accessToken,
  });
  return {
    predictedCategory: dto.predicted_category,
    resolvedCategory: dto.resolved_category,
    confidence: dto.confidence,
    confidenceLabel: dto.confidence_label,
    isUncertain: dto.is_uncertain,
    classificationReason: dto.classification_reason,
    suggestedPriority: dto.suggested_priority,
    priorityReason: dto.priority_reason,
    isPotentialDuplicate: dto.is_potential_duplicate,
    duplicateNote: dto.duplicate_note,
    similarComplaints: (dto.similar_complaints ?? []).map(mapSimilarItem),
    processedAt: dto.processed_at,
  };
}

export async function submitCitizenComplaint(
  input: CreateComplaintInput,
  accessToken: string
): Promise<Complaint> {
  const formData = new FormData();
  formData.append("title", input.title.trim());
  formData.append("description", input.description.trim());
  formData.append("category", input.category);
  formData.append("locality", input.locality.trim());
  formData.append("landmark", input.landmark.trim());
  if (input.imageFile) {
    formData.append("image", input.imageFile);
  }

  const dto = await apiRequest<BackendComplaintDto>("/api/complaints", {
    method: "POST",
    body: formData,
    accessToken,
  });
  return mapComplaintDto(dto);
}

export async function fetchMyComplaints(
  accessToken: string
): Promise<Complaint[]> {
  const rows = await apiRequest<BackendComplaintDto[]>("/api/complaints/my", {
    method: "GET",
    accessToken,
  });
  return rows.map(mapComplaintDto);
}

export async function fetchComplaintDetail(
  complaintId: string,
  accessToken: string
): Promise<Complaint> {
  const dto = await apiRequest<BackendComplaintDto>(
    `/api/complaints/${encodeURIComponent(complaintId)}`,
    {
      method: "GET",
      accessToken,
    }
  );
  return mapComplaintDto(dto);
}

export async function fetchAdminComplaints(
  accessToken: string,
  filters?: {
    category?: string;
    aiCategory?: string;
    status?: string;
    priority?: string;
    potentialDuplicates?: boolean;
    search?: string;
  }
): Promise<Complaint[]> {
  const params = new URLSearchParams();
  if (filters?.category && filters.category !== "All") {
    params.set("category", filters.category);
  }
  if (filters?.aiCategory && filters.aiCategory !== "All") {
    params.set("ai_category", filters.aiCategory);
  }
  if (filters?.status && filters.status !== "All") {
    params.set("status", filters.status);
  }
  if (filters?.priority && filters.priority !== "All") {
    params.set("priority", filters.priority);
  }
  if (filters?.potentialDuplicates) {
    params.set("potential_duplicates", "true");
  }
  if (filters?.search?.trim()) {
    params.set("search", filters.search.trim());
  }
  const qs = params.toString();
  const rows = await apiRequest<BackendComplaintDto[]>(
    `/api/admin/complaints${qs ? `?${qs}` : ""}`,
    {
      method: "GET",
      accessToken,
    }
  );
  return rows.map(mapComplaintDto);
}

export async function fetchAdminHistoricalDuplicates(
  complaintId: string,
  includeResolved: boolean,
  accessToken: string
): Promise<SimilarComplaintMatch[]> {
  const rows = await apiRequest<BackendSimilarDto[]>(
    `/api/admin/complaints/${encodeURIComponent(complaintId)}/duplicates?include_resolved=${includeResolved}`,
    {
      method: "GET",
      accessToken,
    }
  );
  return rows.map(mapSimilarItem);
}

export async function fetchAdminDashboardStats(
  accessToken: string
): Promise<AdminDashboardStats> {
  const dto = await apiRequest<BackendStatsDto>("/api/admin/dashboard/stats", {
    method: "GET",
    accessToken,
  });
  return {
    totalComplaints: dto.total_complaints,
    pendingComplaints: dto.pending_complaints,
    underReviewComplaints: dto.under_review_complaints,
    inProgressComplaints: dto.in_progress_complaints,
    resolvedComplaints: dto.resolved_complaints,
    rejectedComplaints: dto.rejected_complaints,
    highPriorityComplaints: dto.high_priority_complaints,
    potentialDuplicatesCount: dto.potential_duplicates_count ?? 0,
  };
}

export async function fetchAdminAnalytics(
  accessToken: string
): Promise<AdminAnalyticsData> {
  const dto = await apiRequest<BackendAnalyticsDto>("/api/admin/analytics", {
    method: "GET",
    accessToken,
  });
  return {
    categoryDistribution: dto.category_distribution,
    statusDistribution: dto.status_distribution,
    priorityDistribution: dto.priority_distribution,
  };
}

export async function updateAdminComplaintStatus(
  complaintId: string,
  payload: {
    status: ComplaintStatus;
    priority?: PriorityLevel;
    category?: IssueCategory;
    duplicate_status?: DuplicateStatus;
    duplicate_notes?: string;
    remarks?: string;
  },
  accessToken: string
): Promise<Complaint> {
  const dto = await apiRequest<BackendComplaintDto>(
    `/api/admin/complaints/${encodeURIComponent(complaintId)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
      accessToken,
    }
  );
  return mapComplaintDto(dto);
}
