import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Filter,
  Loader2,
  PlusCircle,
  RefreshCw,
  Search,
  Wrench,
} from "lucide-react";
import { Link } from "react-router-dom";
import { ComplaintCard } from "@/components/complaints/ComplaintCard";
import { MetricCard } from "@/components/complaints/MetricCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/context/AuthContext";
import { useComplaints } from "@/context/ComplaintContext";
import {
  COMPLAINT_STATUSES,
  ISSUE_CATEGORIES,
  type ComplaintStatus,
  type IssueCategory,
} from "@/types/complaint";

export function CitizenDashboard() {
  const { user } = useAuth();
  const { complaints, loading, error, refreshMyComplaints } = useComplaints();
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"All" | ComplaintStatus>("All");
  const [categoryFilter, setCategoryFilter] = React.useState<"All" | IssueCategory>("All");

  React.useEffect(() => {
    void refreshMyComplaints();
  }, [refreshMyComplaints]);

  const totalCount = complaints.length;
  const resolvedCount = complaints.filter((c) => c.status === "Resolved").length;
  const inProgressCount = complaints.filter(
    (c) => c.status === "In Progress"
  ).length;
  const pendingReviewCount = complaints.filter(
    (c) => c.status === "Pending" || c.status === "Under Review"
  ).length;

  const filteredComplaints = React.useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return complaints.filter((item) => {
      if (statusFilter !== "All" && item.status !== statusFilter) return false;
      if (categoryFilter !== "All" && item.category !== categoryFilter)
        return false;
      if (!query) return true;
      return (
        item.id.toLowerCase().includes(query) ||
        item.title.toLowerCase().includes(query) ||
        item.locality.toLowerCase().includes(query) ||
        item.landmark.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query)
      );
    });
  }, [complaints, searchQuery, statusFilter, categoryFilter]);

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("All");
    setCategoryFilter("All");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Citizen Header Banner */}
      <div className="flex flex-col justify-between gap-5 rounded-3xl border border-blue-200 bg-gradient-to-r from-[#1d4ed8] via-[#2563eb] to-[#0284c7] p-6 text-white shadow-lg sm:flex-row sm:items-center sm:p-8">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-blue-50">
            Resident Account • {user?.fullName}
            {user?.locality ? ` (${user.locality})` : ""}
          </span>
          <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
            My Citizen Dashboard
          </h1>
          <p className="max-w-xl text-sm text-blue-50/90">
            Submit new neighborhood issues, monitor live status updates, and
            inspect full resolution timelines for your complaints.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => void refreshMyComplaints()}
            disabled={loading}
            className="border-white/30 bg-white/10 text-white hover:bg-white/20"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </Button>
          <Button
            asChild
            size="lg"
            className="bg-white text-[#0b1f3a] shadow-md hover:bg-blue-50"
          >
            <Link to="/report">
              <PlusCircle className="h-5 w-5 text-[#1d4ed8]" aria-hidden="true" />
              <span>Submit New Complaint</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Overview KPIs */}
      <section
        aria-label="My complaint summary"
        className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <MetricCard
          label="My Total Complaints"
          value={totalCount}
          helperText="Submitted from your account"
          icon={ClipboardList}
          tone="blue"
        />
        <MetricCard
          label="Pending & Review"
          value={pendingReviewCount}
          helperText="Pending or Under Review"
          icon={Clock3}
          tone="navy"
        />
        <MetricCard
          label="In Progress"
          value={inProgressCount}
          helperText="Active municipal dispatch"
          icon={Wrench}
          tone="amber"
        />
        <MetricCard
          label="Resolved Issues"
          value={resolvedCount}
          helperText="Verified complete"
          icon={CheckCircle2}
          tone="emerald"
        />
      </section>

      {error && (
        <div
          role="alert"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-sm text-red-800"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refreshMyComplaints()}
          >
            Retry
          </Button>
        </div>
      )}

      {/* Search & Filters */}
      <Card className="mt-8 border-blue-100">
        <CardContent className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0b1f3a]">
                Track My Complaints
              </h2>
              <p className="text-xs text-slate-500">
                Showing only complaints linked to {user?.email}
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <search className="relative flex-1 sm:w-72">
                <label htmlFor="citizen-search" className="visually-hidden">
                  Search my complaints by ID, title, or locality
                </label>
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <Input
                  id="citizen-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search ID, title, locality..."
                  className="pl-10 min-h-11"
                />
              </search>

              <div className="w-full sm:w-52">
                <Select
                  value={categoryFilter}
                  onValueChange={(val) =>
                    setCategoryFilter(val as "All" | IssueCategory)
                  }
                >
                  <SelectTrigger aria-label="Filter by category">
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Categories</SelectItem>
                    {ISSUE_CATEGORIES.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Status Filter Pills */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <div
              className="flex flex-wrap items-center gap-2"
              role="group"
              aria-label="Filter by complaint status"
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 mr-1">
                <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                Status:
              </span>
              {(["All", ...COMPLAINT_STATUSES] as const).map((status) => {
                const active = statusFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    aria-pressed={active}
                    className={`min-h-9 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? "bg-[#1d4ed8] text-white shadow-xs"
                        : "bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-[#1d4ed8]"
                    }`}
                  >
                    {status}
                  </button>
                );
              })}
            </div>

            {(searchQuery || statusFilter !== "All" || categoryFilter !== "All") && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearFilters}
              >
                Clear filters
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Complaint List */}
      <section aria-label="My complaint tracking list" className="mt-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-[#0b1f3a]">
            My Complaints{" "}
            <span className="text-sm font-medium text-slate-500">
              ({filteredComplaints.length} shown)
            </span>
          </h2>
        </div>

        {loading && complaints.length === 0 ? (
          <Card className="bg-white">
            <CardContent className="flex items-center justify-center gap-3 py-14 text-sm font-semibold text-slate-600">
              <Loader2 className="h-5 w-5 animate-spin text-[#1d4ed8]" aria-hidden="true" />
              <span>Loading your civic complaints...</span>
            </CardContent>
          </Card>
        ) : filteredComplaints.length === 0 ? (
          <Card className="border-dashed border-slate-300 bg-white">
            <CardContent className="flex flex-col items-center justify-center py-14 text-center">
              <ClipboardList
                className="h-10 w-10 text-slate-400"
                aria-hidden="true"
              />
              <h3 className="mt-4 font-display text-lg font-bold text-[#0b1f3a]">
                {complaints.length === 0
                  ? "No complaints submitted yet"
                  : "No matching complaints found"}
              </h3>
              <p className="mt-1 max-w-md text-sm text-slate-600">
                {complaints.length === 0
                  ? "Report your first civic issue to start tracking municipal resolution progress."
                  : "Try adjusting your search keywords or filters, or submit a new civic issue report."}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                {complaints.length > 0 && (
                  <Button type="button" variant="outline" onClick={clearFilters}>
                    Reset Filters
                  </Button>
                )}
                <Button asChild variant="primary">
                  <Link to="/report">Submit New Complaint</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredComplaints.map((complaint) => (
              <ComplaintCard key={complaint.id} complaint={complaint} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
