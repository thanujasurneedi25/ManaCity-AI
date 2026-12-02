export const ISSUE_CATEGORIES = [
  "Road Damage",
  "Garbage Management",
  "Drainage Problems",
  "Streetlight Issues",
  "Water Supply",
] as const;

export type IssueCategory = (typeof ISSUE_CATEGORIES)[number];

export const COMPLAINT_STATUSES = [
  "Pending",
  "Under Review",
  "In Progress",
  "Resolved",
  "Rejected",
] as const;

export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];

export const PRIORITY_LEVELS = [
  "Low",
  "Medium",
  "High",
  "Critical",
] as const;

export type PriorityLevel = (typeof PRIORITY_LEVELS)[number];

export const DUPLICATE_STATUSES = [
  "None",
  "Flagged",
  "Confirmed Duplicate",
  "Not Duplicate",
] as const;

export type DuplicateStatus = (typeof DUPLICATE_STATUSES)[number];

export interface SimilarComplaintMatch {
  complaintId: string;
  title: string;
  locality: string;
  category: string;
  status: string;
  similarityScore: number;
  similarityPercent: number;
  sameLocality: boolean;
}

export interface AIAnalysisPreview {
  predictedCategory: string | null;
  resolvedCategory: string | null;
  confidence: number;
  confidenceLabel: string;
  isUncertain: boolean;
  classificationReason: string;
  suggestedPriority: PriorityLevel;
  priorityReason: string;
  isPotentialDuplicate: boolean;
  duplicateNote: string;
  similarComplaints: SimilarComplaintMatch[];
  processedAt: string;
}

export interface TimelineEvent {
  id: string;
  previousStatus: string | null;
  status: ComplaintStatus;
  title: string;
  description: string;
  actor: string;
  timestamp: string;
}

export interface Complaint {
  id: string;
  dbId?: number;
  title: string;
  description: string;
  category: IssueCategory;
  locality: string;
  landmark: string;
  ward: string;
  status: ComplaintStatus;
  priority: PriorityLevel;
  imageUrl: string;
  hasUploadedImage: boolean;
  imageAlt: string;
  citizenName: string;
  citizenEmail?: string;
  citizenId?: number | string;
  assignedDepartment: string;

  // Phase 3 AI Fields
  aiPredictedCategory: string | null;
  aiConfidence: number | null;
  aiClassificationReason: string | null;
  aiSuggestedPriority: PriorityLevel | null;
  aiPriorityReason: string | null;
  isPotentialDuplicate: boolean;
  duplicateStatus: DuplicateStatus;
  similarComplaints: SimilarComplaintMatch[];
  aiProcessedAt: string | null;
  adminCategoryOverride: boolean;
  adminPriorityOverride: boolean;
  adminDuplicateNotes: string | null;
  isDemoData: boolean;

  createdAt: string;
  updatedAt: string;
  estimatedResolution: string;
  timeline: TimelineEvent[];
}

export interface CreateComplaintInput {
  title: string;
  description: string;
  category: IssueCategory;
  locality: string;
  landmark: string;
  imageFile?: File | null;
}

export interface AdminDashboardStats {
  totalComplaints: number;
  pendingComplaints: number;
  underReviewComplaints: number;
  inProgressComplaints: number;
  resolvedComplaints: number;
  rejectedComplaints: number;
  highPriorityComplaints: number;
  potentialDuplicatesCount: number;
}

export interface AdminAnalyticsData {
  categoryDistribution: Array<{
    category: string;
    total: number;
    pending: number;
    resolved: number;
  }>;
  statusDistribution: Array<{ name: string; count: number }>;
  priorityDistribution: Array<{ name: string; count: number }>;
}
