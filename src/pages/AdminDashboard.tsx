import * as React from "react";
import {
  AlertCircle,
  AlertOctagon,
  CheckCircle2,
  ClipboardList,
  Clock,
  CopyCheck,
  Eye,
  Filter,
  Loader2,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CategoryBadge } from "@/components/complaints/CategoryBadge";
import { MetricCard } from "@/components/complaints/MetricCard";
import { PriorityBadge } from "@/components/complaints/PriorityBadge";
import { StatusBadge } from "@/components/complaints/StatusBadge";
import { Badge } from "@/components/ui/badge";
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useComplaints } from "@/context/ComplaintContext";
import { formatShortDate } from "@/lib/utils";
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

const PRIORITY_CHART_COLORS: Record<PriorityLevel, string> = {
  Critical: "#dc2626",
  High: "#f59e0b",
  Medium: "#2563eb",
  Low: "#64748b",
};

export function AdminDashboard() {
  const location = useLocation();
  const {
    complaints,
    loading,
    error,
    adminStats,
    adminAnalytics,
    refreshAdminData,
    inspectHistoricalDuplicates,
    updateComplaintStatus,
  } = useComplaints();

  const [queueTab, setQueueTab] = React.useState<"all" | "resolved">("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"All" | ComplaintStatus>("All");
  const [priorityFilter, setPriorityFilter] = React.useState<"All" | PriorityLevel>("All");
  const [aiCategoryFilter, setAiCategoryFilter] = React.useState<string>("All");
  const [duplicateFilter, setDuplicateFilter] = React.useState<"all" | "duplicates">("all");
  const effectiveStatusFilter = queueTab === "resolved" ? "Resolved" : statusFilter;

  // Manage Dialog State
  const [editingComplaint, setEditingComplaint] = React.useState<Complaint | null>(null);
  const [editStatus, setEditStatus] = React.useState<ComplaintStatus>("Pending");
  const [editPriority, setEditPriority] = React.useState<PriorityLevel>("Medium");
  const [editCategory, setEditCategory] = React.useState<IssueCategory>("Road Damage");
  const [editDuplicateStatus, setEditDuplicateStatus] =
    React.useState<DuplicateStatus>("None");
  const [editDuplicateNotes, setEditDuplicateNotes] = React.useState("");
  const [editRemarks, setEditRemarks] = React.useState("");
  const [historicalMatches, setHistoricalMatches] = React.useState<
    SimilarComplaintMatch[] | null
  >(null);
  const [loadingHistorical, setLoadingHistorical] = React.useState(false);

  const [savingUpdate, setSavingUpdate] = React.useState(false);
  const [actionSuccess, setActionSuccess] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);

  React.useEffect(() => {
    void refreshAdminData({
      aiCategory: aiCategoryFilter,
      status: effectiveStatusFilter,
      priority: priorityFilter,
      potentialDuplicates: duplicateFilter === "duplicates",
      search: searchQuery,
    });
  }, [
    refreshAdminData,
    aiCategoryFilter,
    effectiveStatusFilter,
    priorityFilter,
    duplicateFilter,
    searchQuery,
  ]);

  React.useEffect(() => {
    if (!location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView({ behavior: "smooth" });
  }, [location.hash]);

  const totalComplaints = adminStats?.totalComplaints ?? complaints.length;
  const resolvedComplaints =
    adminStats?.resolvedComplaints ??
    complaints.filter((c) => c.status === "Resolved").length;
  const pendingComplaints =
    adminStats !== null
      ? adminStats.pendingComplaints +
        adminStats.underReviewComplaints +
        adminStats.inProgressComplaints
      : complaints.filter(
          (c) =>
            c.status === "Pending" ||
            c.status === "Under Review" ||
            c.status === "In Progress"
        ).length;
  const highPriorityComplaints =
    adminStats?.highPriorityComplaints ??
    complaints.filter((c) => c.priority === "High" || c.priority === "Critical")
      .length;
  const potentialDuplicatesCount =
    adminStats?.potentialDuplicatesCount ??
    complaints.filter((c) => c.isPotentialDuplicate).length;

  const categoryChartData = React.useMemo(() => {
    const source = adminAnalytics?.categoryDistribution ?? [];
    return source.map((row) => ({
      category: row.category
        .replace(" Management", "")
        .replace(" Problems", "")
        .replace(" Issues", ""),
      Pending: row.pending,
      Resolved: row.resolved,
    }));
  }, [adminAnalytics]);

  const priorityChartData = React.useMemo(() => {
    const source = adminAnalytics?.priorityDistribution ?? [];
    return source
      .map((row) => ({
        name: row.name,
        value: row.count,
        color: PRIORITY_CHART_COLORS[row.name as PriorityLevel] || "#2563eb",
      }))
      .filter((item) => item.value > 0);
  }, [adminAnalytics]);

  const openManageModal = (complaint: Complaint) => {
    setEditingComplaint(complaint);
    setEditStatus(complaint.status);
    setEditPriority(complaint.priority);
    setEditCategory(complaint.category);
    setEditDuplicateStatus(complaint.duplicateStatus);
    setEditDuplicateNotes(complaint.adminDuplicateNotes || "");
    setEditRemarks("");
    setHistoricalMatches(null);
    setActionError(null);
  };

  const handleLoadHistoricalMatches = async () => {
    if (!editingComplaint) return;
    setLoadingHistorical(true);
    try {
      const matches = await inspectHistoricalDuplicates(editingComplaint.id, true);
      setHistoricalMatches(matches);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to load historical matches."
      );
    } finally {
      setLoadingHistorical(false);
    }
  };

  const handleInlineStatusChange = async (
    complaintId: string,
    nextStatus: ComplaintStatus
  ) => {
    setActionError(null);
    setActionSuccess(null);
    try {
      await updateComplaintStatus(complaintId, { status: nextStatus });
      setActionSuccess(`Complaint ${complaintId} updated to "${nextStatus}".`);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to update complaint status."
      );
    }
  };

  const handleSaveManagement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingComplaint) return;
    setSavingUpdate(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      await updateComplaintStatus(editingComplaint.id, {
        status: editStatus,
        priority: editPriority,
        category: editCategory,
        duplicate_status: editDuplicateStatus,
        duplicate_notes: editDuplicateNotes.trim() || undefined,
        remarks: editRemarks.trim() || undefined,
      });
      setActionSuccess(
        `Updated ${editingComplaint.id} (Status: ${editStatus}, Category: ${editCategory}, Priority: ${editPriority}).`
      );
      setEditingComplaint(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unable to update complaint."
      );
    } finally {
      setSavingUpdate(false);
    }
  };

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("All");
    setPriorityFilter("All");
    setAiCategoryFilter("All");
    setDuplicateFilter("all");
  };

  const displayedMatches =
    historicalMatches ?? editingComplaint?.similarComplaints ?? [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl bg-gradient-to-r from-[#061326] via-[#0b1f3a] to-[#1a4073] p-6 text-white shadow-lg sm:flex-row sm:items-center sm:p-8">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-blue-500/20 border border-blue-400/30 px-3 py-1 text-xs font-semibold text-sky-200">
            <Sparkles className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            <span>Municipal Command Center • Local AI Triage Active</span>
          </span>
          <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
            Admin Operations Dashboard
          </h1>
          <p className="max-w-2xl text-sm text-blue-100/90">
            Review AI-predicted categories, rule-based priority reasoning, and
            TF-IDF potential duplicate alerts. Overrides are stored separately.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            onClick={() =>
              void refreshAdminData({
                aiCategory: aiCategoryFilter,
                status: effectiveStatusFilter,
                priority: priorityFilter,
                potentialDuplicates: duplicateFilter === "duplicates",
                search: searchQuery,
              })
            }
            className="border-white/25 bg-white/10 text-white hover:bg-white/20"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>Refresh Data</span>
          </Button>
        </div>
      </div>

      {/* Feedback Banners */}
      {actionSuccess && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-sm font-semibold text-emerald-900"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            <span>{actionSuccess}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionSuccess(null)}
            className="text-xs underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {(error || actionError) && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-sm font-semibold text-red-800"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
            <span>{actionError || error}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refreshAdminData()}
          >
            Retry
          </Button>
        </div>
      )}

      {/* KPI Metrics */}
      <section
        aria-label="Administrative KPI overview"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <MetricCard
          label="Total Complaints"
          value={totalComplaints}
          helperText={`${potentialDuplicatesCount} flagged as potential duplicate`}
          icon={ClipboardList}
          tone="navy"
        />
        <MetricCard
          label="Pending & Active"
          value={pendingComplaints}
          helperText="Pending, Review & In Progress"
          icon={Clock}
          tone="amber"
        />
        <MetricCard
          label="Resolved Complaints"
          value={resolvedComplaints}
          helperText={`${
            totalComplaints
              ? Math.round((resolvedComplaints / totalComplaints) * 100)
              : 0
          }% citywide closure rate`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <MetricCard
          label="High-Priority Complaints"
          value={highPriorityComplaints}
          helperText="High & Critical SLA items"
          icon={AlertOctagon}
          tone="rose"
        />
      </section>

      {/* Analytics Charts */}
      <section
        id="analytics"
        aria-label="Civic analytics charts"
        className="grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle>Category Distribution</CardTitle>
            <CardDescription>
              Open versus resolved complaints across municipal service wings
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full">
              {categoryChartData.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-slate-500">
                  {loading ? "Loading analytics..." : "No complaint analytics yet."}
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={categoryChartData}
                    margin={{ top: 10, right: 16, left: -12, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="category"
                      tick={{ fill: "#334155", fontSize: 12, fontWeight: 500 }}
                      axisLine={{ stroke: "#cbd5e1" }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: "#475569", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "12px",
                        border: "1px solid #cbd5e1",
                        boxShadow: "0 10px 25px -5px rgba(11, 31, 58, 0.12)",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                    <Bar
                      dataKey="Pending"
                      stackId="a"
                      fill="#1d4ed8"
                      radius={[0, 0, 4, 4]}
                    />
                    <Bar
                      dataKey="Resolved"
                      stackId="a"
                      fill="#38bdf8"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Priority Mix</CardTitle>
            <CardDescription>
              Distribution by urgency tier
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full">
              {priorityChartData.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-slate-500">
                  {loading ? "Loading chart..." : "No priority data yet."}
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={priorityChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="46%"
                      innerRadius={52}
                      outerRadius={84}
                      paddingAngle={4}
                    >
                      {priorityChartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: "12px",
                        border: "1px solid #cbd5e1",
                      }}
                    />
                    <Legend
                      verticalAlign="bottom"
                      height={36}
                      wrapperStyle={{ fontSize: "12px" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Filters & Management Table */}
      <Card id="queue">
        <CardHeader className="border-b border-slate-100 space-y-4">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <CardTitle id="admin-table-caption">
                {queueTab === "resolved"
                  ? "Completed & Resolved Complaints"
                  : "All Complaints Queue & AI Triage"}
              </CardTitle>
              <CardDescription>
                {queueTab === "resolved"
                  ? `Showing ${complaints.length} completed complaints that have been resolved by municipal crews.`
                  : `Showing ${complaints.length} records. Filter by AI-predicted category, priority, potential duplicates, or status.`}
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Tabs
                value={queueTab}
                onValueChange={(val) => setQueueTab(val as "all" | "resolved")}
              >
                <TabsList aria-label="Complaint queue views">
                  <TabsTrigger value="all" className="gap-2">
                    <span>All Complaints</span>
                    <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-bold text-[#0b1f3a]">
                      {totalComplaints}
                    </span>
                  </TabsTrigger>
                  <TabsTrigger value="resolved" className="gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    <span>Completed / Resolved</span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                      {resolvedComplaints}
                    </span>
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              {(searchQuery ||
                statusFilter !== "All" ||
                priorityFilter !== "All" ||
                aiCategoryFilter !== "All" ||
                duplicateFilter !== "all") && (
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  Reset All Filters
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <search className="relative">
              <label htmlFor="admin-search" className="visually-hidden">
                Search complaints
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <Input
                id="admin-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ID, title, locality..."
                className="pl-10 min-h-11"
              />
            </search>

            <Select
              value={aiCategoryFilter}
              onValueChange={setAiCategoryFilter}
            >
              <SelectTrigger aria-label="Filter by AI-predicted category">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#1d4ed8]" aria-hidden="true" />
                  <SelectValue placeholder="AI Category: All" />
                </span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">AI Category: All</SelectItem>
                {ISSUE_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    AI: {cat}
                  </SelectItem>
                ))}
                <SelectItem value="Uncertain">AI: Uncertain</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={priorityFilter}
              onValueChange={(val) =>
                setPriorityFilter(val as "All" | PriorityLevel)
              }
            >
              <SelectTrigger aria-label="Filter by priority">
                <span className="inline-flex items-center gap-1.5">
                  <Filter className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <SelectValue placeholder="Priority: All" />
                </span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">Priority: All</SelectItem>
                {PRIORITY_LEVELS.map((level) => (
                  <SelectItem key={level} value={level}>
                    {level}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={effectiveStatusFilter}
              disabled={queueTab === "resolved"}
              onValueChange={(val) =>
                setStatusFilter(val as "All" | ComplaintStatus)
              }
            >
              <SelectTrigger aria-label="Filter by status">
                <SelectValue placeholder="Status: All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">Status: All</SelectItem>
                {COMPLAINT_STATUSES.map((st) => (
                  <SelectItem key={st} value={st}>
                    {st}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={duplicateFilter}
              onValueChange={(val) =>
                setDuplicateFilter(val as "all" | "duplicates")
              }
            >
              <SelectTrigger aria-label="Filter by duplicate status">
                <span className="inline-flex items-center gap-1.5">
                  <CopyCheck className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                  <SelectValue placeholder="Duplicates: All" />
                </span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Duplicates: All</SelectItem>
                <SelectItem value="duplicates">
                  Potential Duplicates Only
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {loading && complaints.length === 0 ? (
            <div className="flex items-center justify-center gap-3 px-4 py-14 text-sm font-semibold text-slate-600">
              <Loader2 className="h-5 w-5 animate-spin text-[#1d4ed8]" aria-hidden="true" />
              <span>Loading citywide complaints...</span>
            </div>
          ) : complaints.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
              <ClipboardList
                className="h-10 w-10 text-slate-400"
                aria-hidden="true"
              />
              <p className="mt-3 font-display text-base font-bold text-[#0b1f3a]">
                No complaints match the current filters
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearFilters}
                className="mt-4"
              >
                Clear filters
              </Button>
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="admin-table-caption"
              className="responsive-table-region overflow-x-auto"
            >
              <Table className="min-w-[1060px]">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Complaint ID</TableHead>
                    <TableHead>Issue &amp; Duplicate Alert</TableHead>
                    <TableHead>Category &amp; AI Prediction</TableHead>
                    <TableHead>Priority &amp; AI Reason</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Reported</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {complaints.map((complaint) => {
                    const topMatch = complaint.similarComplaints[0];
                    return (
                      <TableRow key={complaint.id}>
                        <th
                          scope="row"
                          className="px-4 py-3.5 text-left font-mono text-xs font-semibold text-[#1d4ed8] whitespace-nowrap align-top"
                        >
                          <Link
                            to={`/complaints/${complaint.id}`}
                            className="hover:underline"
                          >
                            {complaint.id}
                          </Link>
                          {complaint.isDemoData && (
                            <span className="mt-1 block w-fit rounded bg-slate-100 px-1.5 py-0.5 font-sans text-[10px] font-bold uppercase tracking-wide text-slate-600">
                              Demo Record
                            </span>
                          )}
                        </th>
                        <TableCell className="max-w-xs align-top space-y-1">
                          <Link
                            to={`/complaints/${complaint.id}`}
                            className="block font-semibold text-[#0b1f3a] hover:text-[#1d4ed8] line-clamp-1"
                          >
                            {complaint.title}
                          </Link>
                          <span className="block text-xs text-slate-500">
                            {complaint.locality} • {complaint.citizenName}
                          </span>
                          {complaint.isPotentialDuplicate && (
                            <div className="pt-1 flex flex-wrap items-center gap-1.5">
                              <Badge variant="warning">
                                <CopyCheck className="h-3 w-3" aria-hidden="true" />
                                <span>
                                  {complaint.duplicateStatus === "Confirmed Duplicate"
                                    ? "Confirmed Duplicate"
                                    : "Potential Duplicate"}
                                </span>
                              </Badge>
                              {topMatch && (
                                <span className="text-[11px] font-semibold text-amber-800">
                                  {topMatch.complaintId} ({topMatch.similarityPercent}%)
                                </span>
                              )}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap align-top space-y-1">
                          <CategoryBadge category={complaint.category} />
                          <div className="text-[11px] text-slate-500">
                            {complaint.aiPredictedCategory ? (
                              <span>
                                AI: <strong>{complaint.aiPredictedCategory}</strong>{" "}
                                ({Math.round((complaint.aiConfidence ?? 0) * 100)}%)
                              </span>
                            ) : (
                              <span>AI: Uncertain (fallback used)</span>
                            )}
                            {complaint.adminCategoryOverride && (
                              <span className="ml-1 text-[#1d4ed8] font-semibold">
                                • Overridden
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="max-w-[220px] align-top space-y-1">
                          <div className="flex items-center gap-1.5">
                            <PriorityBadge priority={complaint.priority} />
                            {complaint.adminPriorityOverride && (
                              <span className="text-[10px] font-bold uppercase text-[#1d4ed8]">
                                Override
                              </span>
                            )}
                          </div>
                          {complaint.aiPriorityReason && (
                            <p className="line-clamp-2 text-[11px] leading-snug text-slate-500">
                              {complaint.aiPriorityReason}
                            </p>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap align-top">
                          <Select
                            value={complaint.status}
                            onValueChange={(val) =>
                              void handleInlineStatusChange(
                                complaint.id,
                                val as ComplaintStatus
                              )
                            }
                          >
                            <SelectTrigger
                              aria-label={`Change status for ${complaint.id}`}
                              className="min-h-9 w-40 rounded-lg border-slate-200 px-2.5 py-1 text-xs"
                            >
                              <StatusBadge
                                status={complaint.status}
                                className="border-0 bg-transparent px-0 py-0"
                              />
                            </SelectTrigger>
                            <SelectContent>
                              {COMPLAINT_STATUSES.map((st) => (
                                <SelectItem key={st} value={st}>
                                  {st}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-xs text-slate-500 align-top">
                          {formatShortDate(complaint.createdAt)}
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap align-top">
                          <div className="inline-flex items-center justify-end gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              onClick={() => openManageModal(complaint)}
                            >
                              <SlidersHorizontal
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Review &amp; AI</span>
                            </Button>
                            <Button asChild size="sm" variant="outline">
                              <Link to={`/complaints/${complaint.id}`}>
                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>View</span>
                              </Link>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Admin Management & AI Override Dialog */}
      <Dialog
        open={Boolean(editingComplaint)}
        onOpenChange={(open) => {
          if (!open) setEditingComplaint(null);
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Review &amp; Override — {editingComplaint?.id}
            </DialogTitle>
            <DialogDescription>
              {editingComplaint?.title} — {editingComplaint?.locality}
            </DialogDescription>
          </DialogHeader>

          {editingComplaint && (
            <form onSubmit={handleSaveManagement} className="space-y-4 pt-1">
              {/* AI Summary Box */}
              <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#0b1f3a]">
                    <Sparkles className="h-3.5 w-3.5 text-[#1d4ed8]" aria-hidden="true" />
                    AI Engine Analysis (Preserved Reference)
                  </span>
                  {editingComplaint.aiConfidence !== null && (
                    <span className="rounded-full bg-white px-2 py-0.5 font-semibold text-[#1d4ed8] border border-blue-200">
                      Match strength: {Math.round(editingComplaint.aiConfidence * 100)}%
                    </span>
                  )}
                </div>
                <p className="text-slate-700">
                  <strong>Predicted Category:</strong>{" "}
                  {editingComplaint.aiPredictedCategory || "Uncertain (citizen fallback retained)"}{" "}
                  — {editingComplaint.aiClassificationReason}
                </p>
                <p className="text-slate-700">
                  <strong>Suggested Priority ({editingComplaint.aiSuggestedPriority || editingComplaint.priority}):</strong>{" "}
                  {editingComplaint.aiPriorityReason}
                </p>
              </div>

              {/* Controls */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="manage-status">Workflow Status</Label>
                  <Select
                    value={editStatus}
                    onValueChange={(val) =>
                      setEditStatus(val as ComplaintStatus)
                    }
                  >
                    <SelectTrigger id="manage-status">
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
                  <Label htmlFor="manage-category">Correct Category</Label>
                  <Select
                    value={editCategory}
                    onValueChange={(val) =>
                      setEditCategory(val as IssueCategory)
                    }
                  >
                    <SelectTrigger id="manage-category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ISSUE_CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="manage-priority">Override Priority</Label>
                  <Select
                    value={editPriority}
                    onValueChange={(val) =>
                      setEditPriority(val as PriorityLevel)
                    }
                  >
                    <SelectTrigger id="manage-priority">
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
              </div>

              {/* Duplicate Confirmation & Historical Inspection */}
              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0b1f3a] inline-flex items-center gap-1.5">
                    <CopyCheck className="h-4 w-4 text-amber-600" aria-hidden="true" />
                    TF-IDF Duplicate Review
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={loadingHistorical}
                    onClick={handleLoadHistoricalMatches}
                  >
                    {loadingHistorical
                      ? "Checking..."
                      : "Include Resolved Historical Matches"}
                  </Button>
                </div>

                {displayedMatches.length === 0 ? (
                  <p className="text-xs text-slate-600">
                    No textual duplicates exceeded the TF-IDF similarity
                    threshold.
                  </p>
                ) : (
                  <ul className="space-y-1.5 text-xs">
                    {displayedMatches.map((m) => (
                      <li
                        key={m.complaintId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-white px-3 py-2"
                      >
                        <span className="font-medium text-[#0b1f3a]">
                          <strong className="font-mono text-[#1d4ed8]">
                            {m.complaintId}
                          </strong>{" "}
                          — {m.title} ({m.locality}, {m.status})
                        </span>
                        <span className="font-bold text-amber-700">
                          {m.similarityPercent}% similarity
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="manage-dup-status" className="text-xs">
                      Duplicate Confirmation
                    </Label>
                    <Select
                      value={editDuplicateStatus}
                      onValueChange={(val) =>
                        setEditDuplicateStatus(val as DuplicateStatus)
                      }
                    >
                      <SelectTrigger id="manage-dup-status">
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
                  <div className="space-y-1">
                    <Label htmlFor="manage-dup-notes" className="text-xs">
                      Duplicate Review Note
                    </Label>
                    <Input
                      id="manage-dup-notes"
                      value={editDuplicateNotes}
                      onChange={(e) => setEditDuplicateNotes(e.target.value)}
                      placeholder="e.g., Linked to same junction incident"
                      className="min-h-11 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="manage-remarks">
                  Official Remarks (recorded in Complaint History)
                </Label>
                <Textarea
                  id="manage-remarks"
                  value={editRemarks}
                  onChange={(e) => setEditRemarks(e.target.value)}
                  placeholder="Add crew dispatch notes, inspection findings, or override rationale..."
                />
              </div>

              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingComplaint(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={savingUpdate}>
                  {savingUpdate ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Overrides &amp; Update History</span>
                  )}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
