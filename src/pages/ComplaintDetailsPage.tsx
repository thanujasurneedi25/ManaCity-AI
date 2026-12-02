import * as React from "react";
import {
  ArrowLeft,
  Building,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  CopyCheck,
  Loader2,
  Maximize2,
  MapPin,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  User,
} from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { CategoryBadge } from "@/components/complaints/CategoryBadge";
import { PriorityBadge } from "@/components/complaints/PriorityBadge";
import { StatusBadge } from "@/components/complaints/StatusBadge";
import { StatusTimeline } from "@/components/complaints/StatusTimeline";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { useComplaints } from "@/context/ComplaintContext";
import { formatDateTime } from "@/lib/utils";
import { ApiError } from "@/services/apiClient";
import {
  COMPLAINT_STATUSES,
  DUPLICATE_STATUSES,
  ISSUE_CATEGORIES,
  PRIORITY_LEVELS,
  type Complaint,
  type ComplaintStatus,
  type DuplicateStatus,
  type IssueCategory,
  type PriorityLevel,
  type SimilarComplaintMatch,
} from "@/types/complaint";

export function ComplaintDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const { user } = useAuth();
  const {
    loadComplaintById,
    inspectHistoricalDuplicates,
    updateComplaintStatus,
  } = useComplaints();

  const isAdmin = user?.role === "admin";
  const [complaint, setComplaint] = React.useState<Complaint | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [errorStatus, setErrorStatus] = React.useState<number | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const justSubmitted = Boolean(
    (location.state as { justSubmitted?: boolean } | null)?.justSubmitted
  );

  const [copied, setCopied] = React.useState(false);
  const [lightboxOpen, setLightboxOpen] = React.useState(false);
  const [manageOpen, setManageOpen] = React.useState(false);

  const [nextStatus, setNextStatus] = React.useState<ComplaintStatus>("Pending");
  const [nextPriority, setNextPriority] = React.useState<PriorityLevel>("Medium");
  const [nextCategory, setNextCategory] = React.useState<IssueCategory>("Road Damage");
  const [nextDuplicateStatus, setNextDuplicateStatus] =
    React.useState<DuplicateStatus>("None");
  const [updateRemarks, setUpdateRemarks] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [saveMessage, setSaveMessage] = React.useState<string | null>(null);
  const [saveError, setSaveError] = React.useState<string | null>(null);

  const [historicalMatches, setHistoricalMatches] = React.useState<
    SimilarComplaintMatch[] | null
  >(null);
  const [loadingHistorical, setLoadingHistorical] = React.useState(false);

  React.useEffect(() => {
    if (!id) {
      setLoading(false);
      setErrorStatus(404);
      setErrorMessage("Missing complaint ID.");
      return;
    }

    let cancelled = false;
    setLoading(true);
    setErrorStatus(null);
    setErrorMessage(null);

    loadComplaintById(id)
      .then((loaded) => {
        if (cancelled) return;
        setComplaint(loaded);
        setNextStatus(loaded.status);
        setNextPriority(loaded.priority);
        setNextCategory(loaded.category);
        setNextDuplicateStatus(loaded.duplicateStatus);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError) {
          setErrorStatus(err.status);
          setErrorMessage(err.message);
        } else {
          setErrorStatus(500);
          setErrorMessage(
            err instanceof Error ? err.message : "Failed to load complaint details."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, loadComplaintById]);

  const openManageDialog = () => {
    if (complaint) {
      setNextStatus(complaint.status);
      setNextPriority(complaint.priority);
      setNextCategory(complaint.category);
      setNextDuplicateStatus(complaint.duplicateStatus);
    }
    setManageOpen(true);
  };

  const handleLoadHistorical = async () => {
    if (!complaint || !isAdmin) return;
    setLoadingHistorical(true);
    try {
      const matches = await inspectHistoricalDuplicates(complaint.id, true);
      setHistoricalMatches(matches);
    } finally {
      setLoadingHistorical(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <Card className="p-8 flex items-center justify-center gap-3 text-sm font-semibold text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-[#1d4ed8]" aria-hidden="true" />
          <span>Loading complaint details...</span>
        </Card>
      </div>
    );
  }

  if (errorStatus === 403) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <Card className="border-rose-200 p-8">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-[#0b1f3a]">
            Access Not Authorized
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {errorMessage ||
              "You are only authorized to inspect your own submitted complaints."}
          </p>
          <div className="mt-6 flex justify-center">
            <Button asChild variant="primary">
              <Link to="/citizen">Return to My Complaints</Link>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (!complaint || errorMessage) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <Card className="p-8">
          <h1 className="font-display text-2xl font-extrabold text-[#0b1f3a]">
            Complaint Record Not Found
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {errorMessage ||
              `We couldn't locate complaint ID ${id}. It may not exist.`}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button asChild variant="primary">
              <Link to={isAdmin ? "/admin" : "/citizen"}>
                {isAdmin ? "Go to Admin Console" : "Go to Citizen Dashboard"}
              </Link>
            </Button>
            {!isAdmin && (
              <Button asChild variant="outline">
                <Link to="/report">Report New Issue</Link>
              </Button>
            )}
          </div>
        </Card>
      </div>
    );
  }

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(complaint.id);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleAdminUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveMessage(null);
    setSaveError(null);
    try {
      const updated = await updateComplaintStatus(complaint.id, {
        status: nextStatus,
        priority: nextPriority,
        category: nextCategory,
        duplicate_status: nextDuplicateStatus,
        remarks: updateRemarks.trim() || undefined,
      });
      setComplaint(updated);
      setUpdateRemarks("");
      setManageOpen(false);
      setSaveMessage(`Complaint updated (Status: ${updated.status}).`);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Unable to save complaint update."
      );
    } finally {
      setSaving(false);
    }
  };

  const displayedMatches = historicalMatches ?? complaint.similarComplaints;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 space-y-6">
      {/* Top Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to={isAdmin ? "/admin" : "/citizen"}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1d4ed8] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{isAdmin ? "Back to Admin Console" : "Back to My Complaints"}</span>
          </Link>
        </div>

        {isAdmin && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={openManageDialog}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>Update Status / AI Overrides</span>
          </Button>
        )}
      </div>

      {/* Confirmation Banner */}
      {(justSubmitted || saveMessage) && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900"
        >
          <CheckCircle2
            className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
            aria-hidden="true"
          />
          <div>
            <p className="font-display text-sm font-bold">
              {saveMessage ? "Complaint Updated" : "Complaint Submitted & Analyzed!"}
            </p>
            <p className="text-xs text-emerald-800 mt-0.5">
              {saveMessage ||
                `Tracking ID ${complaint.id} saved with status "${complaint.status}" and ${complaint.priority} priority.`}
            </p>
          </div>
        </div>
      )}

      {/* Citizen-safe Duplicate Advisory Banner */}
      {!isAdmin && complaint.isPotentialDuplicate && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900"
        >
          <CopyCheck
            className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
            aria-hidden="true"
          />
          <div>
            <p className="font-display text-sm font-bold">
              Similar Issue Notice ({complaint.duplicateStatus})
            </p>
            <p className="text-xs text-amber-800 mt-0.5">
              Our local TF-IDF similarity check flagged this report as textually
              similar to an active issue in {complaint.locality}. Municipal
              officers review flagged reports without merging or deleting your
              submission.
            </p>
          </div>
        </div>
      )}

      {/* Main Header Card */}
      <Card className="border-slate-200">
        <CardContent className="p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyId}
                  title="Copy Complaint ID"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1 font-mono text-xs font-bold text-[#1d4ed8] transition-colors hover:bg-blue-100 cursor-pointer"
                >
                  <span>{complaint.id}</span>
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
                <CategoryBadge category={complaint.category} />
                <PriorityBadge priority={complaint.priority} />
                <StatusBadge status={complaint.status} />
                {complaint.isDemoData && (
                  <span className="rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                    Demo Record
                  </span>
                )}
              </div>

              <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#0b1f3a] sm:text-3xl">
                {complaint.title}
              </h1>

              <p className="max-w-3xl text-base leading-relaxed text-slate-700">
                {complaint.description}
              </p>
            </div>

            <div className="shrink-0 rounded-2xl border border-blue-100 bg-blue-50/60 p-4 text-sm lg:w-64 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Target Resolution
              </p>
              <p className="font-display text-lg font-extrabold text-[#0b1f3a]">
                {complaint.estimatedResolution}
              </p>
              <p className="text-xs text-slate-600">
                Last updated {formatDateTime(complaint.updatedAt)}
              </p>
            </div>
          </div>

          {/* Key Metadata Grid */}
          <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-[#1d4ed8]" aria-hidden="true" />
                <span>Location</span>
              </dt>
              <dd className="mt-1 text-sm font-bold text-[#0b1f3a]">
                {complaint.locality}
              </dd>
              <dd className="text-xs text-slate-600">{complaint.landmark}</dd>
            </div>

            <div className="rounded-xl bg-slate-50 p-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Building className="h-3.5 w-3.5 text-[#1d4ed8]" aria-hidden="true" />
                <span>Municipal Department</span>
              </dt>
              <dd className="mt-1 text-sm font-bold text-[#0b1f3a]">
                {complaint.assignedDepartment}
              </dd>
              <dd className="text-xs text-slate-600">{complaint.ward}</dd>
            </div>

            <div className="rounded-xl bg-slate-50 p-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <User className="h-3.5 w-3.5 text-[#1d4ed8]" aria-hidden="true" />
                <span>Reported By</span>
              </dt>
              <dd className="mt-1 text-sm font-bold text-[#0b1f3a]">
                {complaint.citizenName}
              </dd>
              <dd className="text-xs text-slate-600">{complaint.citizenEmail}</dd>
            </div>

            <div className="rounded-xl bg-slate-50 p-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Calendar className="h-3.5 w-3.5 text-[#1d4ed8]" aria-hidden="true" />
                <span>Submitted On</span>
              </dt>
              <dd className="mt-1 text-sm font-bold text-[#0b1f3a]">
                {formatDateTime(complaint.createdAt)}
              </dd>
              <dd className="text-xs text-slate-600">Stored in SQLite</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      {/* Admin-Only AI Triage & Duplicate Intelligence Card */}
      {isAdmin && (
        <Card className="border-blue-200 bg-gradient-to-br from-blue-50/60 to-white">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-[#1d4ed8]" aria-hidden="true" />
                  <span>AI Intelligence Triage &amp; Similarity Insights</span>
                </CardTitle>
                <CardDescription>
                  Rule-based NLP classification &amp; priority reasoning plus
                  Scikit-learn TF-IDF cosine similarity matches.
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loadingHistorical}
                onClick={handleLoadHistorical}
              >
                {loadingHistorical
                  ? "Checking History..."
                  : "Check Historical Resolved Matches"}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-blue-100 bg-white p-4 space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Rule-Based NLP Classification
              </p>
              <p className="font-display text-base font-bold text-[#0b1f3a]">
                {complaint.aiPredictedCategory || "Uncertain (Fallback Used)"}
              </p>
              {complaint.aiConfidence !== null && (
                <p className="text-xs font-semibold text-[#1d4ed8]">
                  Matching Strength: {Math.round(complaint.aiConfidence * 100)}%
                </p>
              )}
              <p className="text-xs text-slate-600">
                {complaint.aiClassificationReason || "No AI classification note."}
              </p>
            </div>

            <div className="rounded-xl border border-blue-100 bg-white p-4 space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Rule-Based Priority Recommendation
              </p>
              <p className="font-display text-base font-bold text-[#0b1f3a]">
                {complaint.aiSuggestedPriority || complaint.priority}
              </p>
              <p className="text-xs text-slate-600">
                {complaint.aiPriorityReason || "Standard priority applied."}
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-white p-4 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                TF-IDF Duplicate Similarity ({complaint.duplicateStatus})
              </p>
              {displayedMatches.length === 0 ? (
                <p className="text-xs text-slate-600">
                  No complaints exceeded the TF-IDF cosine similarity threshold.
                </p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {displayedMatches.map((m) => (
                    <li
                      key={m.complaintId}
                      className="rounded-lg bg-amber-50/70 px-2.5 py-1.5 border border-amber-100"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          to={`/complaints/${m.complaintId}`}
                          className="font-mono font-bold text-[#1d4ed8] hover:underline"
                        >
                          {m.complaintId}
                        </Link>
                        <span className="font-bold text-amber-800">
                          {m.similarityPercent}%
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 line-clamp-1">
                        {m.title} • {m.locality} ({m.status})
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Evidence Image & Status Timeline */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 h-fit">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle>
                  {complaint.hasUploadedImage ? "Uploaded Evidence" : "Category Reference"}
                </CardTitle>
                <CardDescription>
                  {complaint.hasUploadedImage
                    ? "Citizen-submitted photo stored on backend"
                    : "No photo uploaded; displaying category graphic"}
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setLightboxOpen(true)}
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Expand</span>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="group relative block w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 cursor-pointer"
              aria-label="Open full-size image preview"
            >
              <img
                src={complaint.imageUrl}
                alt={complaint.imageAlt}
                className="h-72 w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </button>
            <p className="mt-3 text-xs text-slate-500">
              {complaint.imageAlt} • {complaint.locality} ({complaint.landmark})
            </p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Status Timeline</CardTitle>
            <CardDescription>
              Real-time chronological complaint history from registration to
              completion
            </CardDescription>
          </CardHeader>
          <CardContent>
            <StatusTimeline
              events={complaint.timeline}
              currentStatus={complaint.status}
            />
          </CardContent>
        </Card>
      </div>

      {/* Image Lightbox Modal */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Evidence Image — {complaint.id}</DialogTitle>
          </DialogHeader>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
            <img
              src={complaint.imageUrl}
              alt={complaint.imageAlt}
              className="max-h-[70dvh] w-full object-contain"
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* Quick Status & AI Override Modal (Admin Only) */}
      {isAdmin && (
        <Dialog open={manageOpen} onOpenChange={setManageOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Update Complaint {complaint.id}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAdminUpdate} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="detail-status">Status</Label>
                  <Select
                    value={nextStatus}
                    onValueChange={(v) => setNextStatus(v as ComplaintStatus)}
                  >
                    <SelectTrigger id="detail-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {COMPLAINT_STATUSES.map((st) => (
                        <SelectItem key={st} value={st}>
                          {st}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="detail-category">Category</Label>
                  <Select
                    value={nextCategory}
                    onValueChange={(v) => setNextCategory(v as IssueCategory)}
                  >
                    <SelectTrigger id="detail-category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ISSUE_CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="detail-priority">Priority</Label>
                  <Select
                    value={nextPriority}
                    onValueChange={(v) => setNextPriority(v as PriorityLevel)}
                  >
                    <SelectTrigger id="detail-priority">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PRIORITY_LEVELS.map((p) => (
                        <SelectItem key={p} value={p}>
                          {p}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="detail-dup">Duplicate Status</Label>
                  <Select
                    value={nextDuplicateStatus}
                    onValueChange={(v) =>
                      setNextDuplicateStatus(v as DuplicateStatus)
                    }
                  >
                    <SelectTrigger id="detail-dup">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DUPLICATE_STATUSES.map((ds) => (
                        <SelectItem key={ds} value={ds}>
                          {ds}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="detail-note">Remarks</Label>
                <Textarea
                  id="detail-note"
                  value={updateRemarks}
                  onChange={(e) => setUpdateRemarks(e.target.value)}
                  placeholder="Enter field inspection, override, or resolution remarks..."
                />
              </div>

              {saveError && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700"
                >
                  {saveError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setManageOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={saving}>
                  {saving ? "Saving..." : "Save Update"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
