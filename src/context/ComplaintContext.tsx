import * as React from "react";
import { useAuth } from "@/context/AuthContext";
import {
  analyzeComplaintDraft,
  fetchAdminAnalytics,
  fetchAdminComplaints,
  fetchAdminDashboardStats,
  fetchAdminHistoricalDuplicates,
  fetchComplaintDetail,
  fetchMyComplaints,
  submitCitizenComplaint,
  updateAdminComplaintStatus,
} from "@/services/complaintService";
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
} from "@/types/complaint";

interface ComplaintContextValue {
  complaints: Complaint[];
  loading: boolean;
  error: string | null;
  adminStats: AdminDashboardStats | null;
  adminAnalytics: AdminAnalyticsData | null;
  liveAnnouncement: string;
  refreshMyComplaints: () => Promise<void>;
  refreshAdminData: (filters?: {
    category?: string;
    aiCategory?: string;
    status?: string;
    priority?: string;
    potentialDuplicates?: boolean;
    search?: string;
  }) => Promise<void>;
  previewAIAnalysis: (payload: {
    title: string;
    description: string;
    locality: string;
    category?: IssueCategory;
  }) => Promise<AIAnalysisPreview>;
  createComplaint: (input: CreateComplaintInput) => Promise<Complaint>;
  loadComplaintById: (complaintId: string) => Promise<Complaint>;
  inspectHistoricalDuplicates: (
    complaintId: string,
    includeResolved?: boolean
  ) => Promise<SimilarComplaintMatch[]>;
  updateComplaintStatus: (
    complaintId: string,
    payload: {
      status: ComplaintStatus;
      priority?: PriorityLevel;
      category?: IssueCategory;
      duplicate_status?: DuplicateStatus;
      duplicate_notes?: string;
      remarks?: string;
    }
  ) => Promise<Complaint>;
}

const ComplaintContext = React.createContext<ComplaintContextValue | undefined>(
  undefined
);

export function ComplaintProvider({ children }: { children: React.ReactNode }) {
  const { user, accessToken } = useAuth();
  const [complaints, setComplaints] = React.useState<Complaint[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [adminStats, setAdminStats] = React.useState<AdminDashboardStats | null>(
    null
  );
  const [adminAnalytics, setAdminAnalytics] =
    React.useState<AdminAnalyticsData | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = React.useState("");

  const announce = React.useCallback((message: string) => {
    setLiveAnnouncement("");
    window.setTimeout(() => setLiveAnnouncement(message), 60);
  }, []);

  React.useEffect(() => {
    if (!user || !accessToken) {
      setComplaints([]);
      setAdminStats(null);
      setAdminAnalytics(null);
      setError(null);
    }
  }, [user, accessToken]);

  const refreshMyComplaints = React.useCallback(async () => {
    if (!accessToken || user?.role !== "citizen") return;
    setLoading(true);
    setError(null);
    try {
      const items = await fetchMyComplaints(accessToken);
      setComplaints(items);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load your complaints."
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken, user?.role]);

  const refreshAdminData = React.useCallback(
    async (filters?: {
      category?: string;
      aiCategory?: string;
      status?: string;
      priority?: string;
      potentialDuplicates?: boolean;
      search?: string;
    }) => {
      if (!accessToken || user?.role !== "admin") return;
      setLoading(true);
      setError(null);
      try {
        const [items, stats, analytics] = await Promise.all([
          fetchAdminComplaints(accessToken, filters),
          fetchAdminDashboardStats(accessToken),
          fetchAdminAnalytics(accessToken),
        ]);
        setComplaints(items);
        setAdminStats(stats);
        setAdminAnalytics(analytics);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load municipal operations data."
        );
      } finally {
        setLoading(false);
      }
    },
    [accessToken, user?.role]
  );

  const previewAIAnalysis = React.useCallback(
    async (payload: {
      title: string;
      description: string;
      locality: string;
      category?: IssueCategory;
    }): Promise<AIAnalysisPreview> => {
      if (!accessToken) {
        throw new Error("Authentication required for AI analysis.");
      }
      return analyzeComplaintDraft(payload, accessToken);
    },
    [accessToken]
  );

  const createComplaint = React.useCallback(
    async (input: CreateComplaintInput): Promise<Complaint> => {
      if (!accessToken || user?.role !== "citizen") {
        throw new Error("Citizen authentication is required to submit reports.");
      }
      const created = await submitCitizenComplaint(input, accessToken);
      setComplaints((prev) => [created, ...prev]);
      announce(`Complaint ${created.id} submitted successfully.`);
      return created;
    },
    [accessToken, user?.role, announce]
  );

  const loadComplaintById = React.useCallback(
    async (complaintId: string): Promise<Complaint> => {
      if (!accessToken) {
        throw new Error("Authentication required.");
      }
      const detail = await fetchComplaintDetail(complaintId, accessToken);
      setComplaints((prev) => {
        const exists = prev.some((c) => c.id === detail.id);
        return exists
          ? prev.map((c) => (c.id === detail.id ? detail : c))
          : [detail, ...prev];
      });
      return detail;
    },
    [accessToken]
  );

  const inspectHistoricalDuplicates = React.useCallback(
    async (
      complaintId: string,
      includeResolved = true
    ): Promise<SimilarComplaintMatch[]> => {
      if (!accessToken || user?.role !== "admin") {
        throw new Error("Administrator authorization required.");
      }
      return fetchAdminHistoricalDuplicates(
        complaintId,
        includeResolved,
        accessToken
      );
    },
    [accessToken, user?.role]
  );

  const updateComplaintStatus = React.useCallback(
    async (
      complaintId: string,
      payload: {
        status: ComplaintStatus;
        priority?: PriorityLevel;
        category?: IssueCategory;
        duplicate_status?: DuplicateStatus;
        duplicate_notes?: string;
        remarks?: string;
      }
    ): Promise<Complaint> => {
      if (!accessToken || user?.role !== "admin") {
        throw new Error("Administrator authorization required.");
      }
      const updated = await updateAdminComplaintStatus(
        complaintId,
        payload,
        accessToken
      );
      setComplaints((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c))
      );
      const [stats, analytics] = await Promise.all([
        fetchAdminDashboardStats(accessToken),
        fetchAdminAnalytics(accessToken),
      ]);
      setAdminStats(stats);
      setAdminAnalytics(analytics);
      announce(`Complaint ${complaintId} updated to ${updated.status}.`);
      return updated;
    },
    [accessToken, user?.role, announce]
  );

  const value = React.useMemo<ComplaintContextValue>(
    () => ({
      complaints,
      loading,
      error,
      adminStats,
      adminAnalytics,
      liveAnnouncement,
      refreshMyComplaints,
      refreshAdminData,
      previewAIAnalysis,
      createComplaint,
      loadComplaintById,
      inspectHistoricalDuplicates,
      updateComplaintStatus,
    }),
    [
      complaints,
      loading,
      error,
      adminStats,
      adminAnalytics,
      liveAnnouncement,
      refreshMyComplaints,
      refreshAdminData,
      previewAIAnalysis,
      createComplaint,
      loadComplaintById,
      inspectHistoricalDuplicates,
      updateComplaintStatus,
    ]
  );

  return (
    <ComplaintContext.Provider value={value}>
      {children}
    </ComplaintContext.Provider>
  );
}

export function useComplaints(): ComplaintContextValue {
  const ctx = React.useContext(ComplaintContext);
  if (!ctx) {
    throw new Error("useComplaints must be used within ComplaintProvider");
  }
  return ctx;
}
