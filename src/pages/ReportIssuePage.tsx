import * as React from "react";
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Loader2,
  LocateFixed,
  MapPin,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { CATEGORY_ICONS } from "@/data/categoryIcons";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useComplaints } from "@/context/ComplaintContext";
import { CATEGORY_CONFIG, LOCALITIES } from "@/data/mockComplaints";
import { detectCurrentLocation, type DetectedLocation } from "@/lib/geolocation";
import { cn } from "@/lib/utils";
import { ISSUE_CATEGORIES, type AIAnalysisPreview, type IssueCategory } from "@/types/complaint";

interface FormErrors {
  title?: string;
  description?: string;
  locality?: string;
  landmark?: string;
  image?: string;
}

export function ReportIssuePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { createComplaint, previewAIAnalysis } = useComplaints();
  const [aiPreview, setAiPreview] = React.useState<AIAnalysisPreview | null>(null);
  const [aiPreviewBusy, setAiPreviewBusy] = React.useState(false);
  const [aiPreviewError, setAiPreviewError] = React.useState<string | null>(null);

  const initialCategoryParam = searchParams.get("category");
  const defaultCategory: IssueCategory = ISSUE_CATEGORIES.includes(
    initialCategoryParam as IssueCategory
  )
    ? (initialCategoryParam as IssueCategory)
    : "Road Damage";

  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [category, setCategory] = React.useState<IssueCategory>(defaultCategory);
  const [locality, setLocality] = React.useState("");
  const [landmark, setLandmark] = React.useState("");
  const [locationStatus, setLocationStatus] = React.useState<
    "idle" | "detecting" | "detected" | "error"
  >("detecting");
  const [locationError, setLocationError] = React.useState<string | null>(null);
  const [detectedLocation, setDetectedLocation] =
    React.useState<DetectedLocation | null>(null);
  const [localityEditedManually, setLocalityEditedManually] = React.useState(false);
  const [landmarkEditedManually, setLandmarkEditedManually] = React.useState(false);
  const [imageFile, setImageFile] = React.useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = React.useState("");
  const [dragActive, setDragActive] = React.useState(false);

  const [touched, setTouched] = React.useState<Record<string, boolean>>({});
  const [submitAttempted, setSubmitAttempted] = React.useState(false);
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const titleRef = React.useRef<HTMLInputElement>(null);
  const descriptionRef = React.useRef<HTMLTextAreaElement>(null);
  const localityRef = React.useRef<HTMLInputElement>(null);
  const landmarkRef = React.useRef<HTMLInputElement>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const cameraInputRef = React.useRef<HTMLInputElement>(null);
  const localityEditedRef = React.useRef(false);
  const landmarkEditedRef = React.useRef(false);
  const [prevParam, setPrevParam] = React.useState(initialCategoryParam);

  if (
    initialCategoryParam !== prevParam &&
    initialCategoryParam &&
    ISSUE_CATEGORIES.includes(initialCategoryParam as IssueCategory)
  ) {
    setPrevParam(initialCategoryParam);
    setCategory(initialCategoryParam as IssueCategory);
  }

  const validateValues = React.useCallback(
    (values: {
      title: string;
      description: string;
      locality: string;
      landmark: string;
    }): FormErrors => {
      const next: FormErrors = {};
      if (values.title.trim().length < 8) {
        next.title = "Enter a clear title with at least 8 characters.";
      }
      if (values.description.trim().length < 20) {
        next.description =
          "Provide at least 20 characters describing the civic issue and impact.";
      }
      if (values.locality.trim().length < 2) {
        next.locality = "Enter the neighborhood or locality name.";
      }
      if (values.landmark.trim().length < 3) {
        next.landmark = "Provide a nearby landmark so field crews can locate it.";
      }
      return next;
    },
    []
  );

  const applyDetectedLocation = React.useCallback(
    (result: DetectedLocation, forceOverwrite: boolean) => {
      setDetectedLocation(result);
      setLocationStatus("detected");

      let nextLocality = "";
      let nextLandmark = "";

      if ((forceOverwrite || !localityEditedRef.current) && result.locality) {
        nextLocality = result.locality;
        setLocality(result.locality);
        setLocalityEditedManually(false);
        localityEditedRef.current = false;
      }

      if ((forceOverwrite || !landmarkEditedRef.current) && result.landmark) {
        nextLandmark = result.landmark;
        setLandmark(result.landmark);
        setLandmarkEditedManually(false);
        landmarkEditedRef.current = false;
      }

      setErrors((prev) => {
        const updated = { ...prev };
        if (nextLocality.trim().length >= 2) delete updated.locality;
        if (nextLandmark.trim().length >= 3) delete updated.landmark;
        return updated;
      });
    },
    []
  );

  const handleDetectLocation = React.useCallback(
    async (forceOverwrite = false) => {
      setLocationStatus("detecting");
      setLocationError(null);
      try {
        const result = await detectCurrentLocation();
        applyDetectedLocation(result, forceOverwrite);
      } catch (err) {
        setLocationStatus("error");
        setLocationError(
          err instanceof Error
            ? err.message
            : "Unable to detect your location automatically."
        );
      }
    },
    [applyDetectedLocation]
  );

  React.useEffect(() => {
    let cancelled = false;
    detectCurrentLocation()
      .then((result) => {
        if (!cancelled) {
          applyDetectedLocation(result, false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLocationStatus("error");
          setLocationError(
            err instanceof Error
              ? err.message
              : "Unable to detect your location automatically."
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [applyDetectedLocation]);

  const handleResetToDetectedLocation = () => {
    if (!detectedLocation) return;
    if (detectedLocation.locality) {
      setLocality(detectedLocation.locality);
      setLocalityEditedManually(false);
      localityEditedRef.current = false;
    }
    if (detectedLocation.landmark) {
      setLandmark(detectedLocation.landmark);
      setLandmarkEditedManually(false);
      landmarkEditedRef.current = false;
    }
    setErrors((prev) => ({
      ...prev,
      locality: undefined,
      landmark: undefined,
    }));
  };

  const handleBlur = (field: keyof FormErrors) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors(validateValues({ title, description, locality, landmark }));
  };

  const processImageFile = (file: File) => {
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setErrors((prev) => ({
        ...prev,
        image: "Please upload a valid JPG, JPEG, PNG, or WEBP image.",
      }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({
        ...prev,
        image: "Image file size must be 5 MB or less.",
      }));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImageFile(file);
        setImagePreviewUrl(reader.result);
        setErrors((prev) => ({ ...prev, image: undefined }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processImageFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processImageFile(file);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitAttempted(true);
    setSubmitError(null);

    const validationErrors = validateValues({
      title,
      description,
      locality,
      landmark,
    });
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      if (validationErrors.title) titleRef.current?.focus();
      else if (validationErrors.description) descriptionRef.current?.focus();
      else if (validationErrors.locality) localityRef.current?.focus();
      else if (validationErrors.landmark) landmarkRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createComplaint({
        title,
        description,
        category,
        locality,
        landmark,
        imageFile,
      });

      navigate(`/complaints/${created.id}`, {
        state: { justSubmitted: true },
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Unable to submit complaint. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const showError = (field: keyof FormErrors) =>
    (touched[field] || submitAttempted) && Boolean(errors[field]);

  const handleRunAIPreview = async () => {
    setAiPreviewError(null);
    if (!title.trim() && !description.trim()) {
      setAiPreviewError("Enter a title or description to run the AI pre-check.");
      return;
    }
    setAiPreviewBusy(true);
    try {
      const result = await previewAIAnalysis({
        title,
        description,
        locality,
        category,
      });
      setAiPreview(result);
    } catch (err) {
      setAiPreviewError(
        err instanceof Error ? err.message : "Unable to run AI analysis."
      );
    } finally {
      setAiPreviewBusy(false);
    }
  };

  const activeCategoryMeta = CATEGORY_CONFIG[category];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/citizen"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1d4ed8] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Citizen Dashboard</span>
          </Link>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0b1f3a]">
            Report a Civic Issue
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Submit structured location and photo evidence for fast municipal
            triage.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Form Column */}
        <Card className="lg:col-span-8">
          <CardHeader className="border-b border-slate-100 pb-5">
            <CardTitle>Complaint Submission Form</CardTitle>
            <CardDescription>
              Fields marked with <span className="text-red-600 font-semibold">*</span>{" "}
              are required for municipal dispatch.
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              {submitError && (
                <div
                  role="alert"
                  className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{submitError}</span>
                </div>
              )}

              {/* Complaint Title */}
              <div className="space-y-2">
                <Label htmlFor="complaint-title">
                  Complaint Title <span aria-hidden="true" className="text-red-600">*</span>
                </Label>
                <p id="title-hint" className="text-xs text-slate-500">
                  Summarize the issue concisely (e.g., &ldquo;Deep pothole near Cyber Towers Gate 2&rdquo;).
                </p>
                <Input
                  ref={titleRef}
                  id="complaint-title"
                  name="title"
                  required
                  minLength={8}
                  maxLength={120}
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (showError("title")) {
                      setErrors(
                        validateValues({
                          title: e.target.value,
                          description,
                          locality,
                          landmark,
                        })
                      );
                    }
                  }}
                  onBlur={() => handleBlur("title")}
                  placeholder="Enter a brief, descriptive issue title"
                  aria-invalid={showError("title") ? "true" : "false"}
                  aria-describedby={
                    showError("title") ? "title-hint title-error" : "title-hint"
                  }
                />
                {showError("title") && (
                  <p
                    id="title-error"
                    className="flex items-center gap-1.5 text-xs font-semibold text-red-600"
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Error: {errors.title}</span>
                  </p>
                )}
              </div>

              {/* Issue Category */}
              <fieldset className="space-y-2.5">
                <legend className="text-sm font-semibold text-[#0b1f3a]">
                  Issue Category <span aria-hidden="true" className="text-red-600">*</span>
                </legend>
                <p className="text-xs text-slate-500">
                  Select the municipal category that best matches this issue.
                </p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {ISSUE_CATEGORIES.map((cat) => {
                    const Icon = CATEGORY_ICONS[cat];
                    const selected = category === cat;
                    const inputId = `cat-${cat.toLowerCase().replace(/\s+/g, "-")}`;
                    return (
                      <label
                        key={cat}
                        htmlFor={inputId}
                        className={cn(
                          "flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 transition-all",
                          selected
                            ? "border-[#1d4ed8] bg-blue-50/80 ring-2 ring-blue-200"
                            : "border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50"
                        )}
                      >
                        <input
                          id={inputId}
                          type="radio"
                          name="category"
                          value={cat}
                          checked={selected}
                          onChange={() => setCategory(cat)}
                          className="h-4 w-4 accent-[#1d4ed8]"
                        />
                        <div
                          className={cn(
                            "flex size-9 shrink-0 items-center justify-center rounded-lg",
                            selected
                              ? "bg-[#1d4ed8] text-white"
                              : "bg-blue-50 text-[#1d4ed8]"
                          )}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#0b1f3a]">
                            {cat}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            SLA: {CATEGORY_CONFIG[cat].slaHours} hours
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {/* Detailed Description */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="complaint-description">
                    Detailed Description{" "}
                    <span aria-hidden="true" className="text-red-600">*</span>
                  </Label>
                  <span className="text-xs font-medium text-slate-400">
                    {description.length} / 600
                  </span>
                </div>
                <p id="desc-hint" className="text-xs text-slate-500">
                  Describe severity, safety hazards, and how long the issue has
                  persisted.
                </p>
                <Textarea
                  ref={descriptionRef}
                  id="complaint-description"
                  name="description"
                  required
                  minLength={20}
                  maxLength={600}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (showError("description")) {
                      setErrors(
                        validateValues({
                          title,
                          description: e.target.value,
                          locality,
                          landmark,
                        })
                      );
                    }
                  }}
                  onBlur={() => handleBlur("description")}
                  placeholder="Provide specific details to help the municipal crew prepare equipment..."
                  aria-invalid={showError("description") ? "true" : "false"}
                  aria-describedby={
                    showError("description")
                      ? "desc-hint desc-error"
                      : "desc-hint"
                  }
                />
                {showError("description") && (
                  <p
                    id="desc-error"
                    className="flex items-center gap-1.5 text-xs font-semibold text-red-600"
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Error: {errors.description}</span>
                  </p>
                )}
              </div>

              {/* Auto-Tracked Location & Address Verification */}
              <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex size-9 items-center justify-center rounded-xl bg-blue-100 text-[#1d4ed8]">
                      <LocateFixed className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-[#0b1f3a]">
                        Issue Location (Auto-Tracked)
                      </h2>
                      <p className="text-xs text-slate-500">
                        Automatically detected from your device. Verify and edit below if needed.
                      </p>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void handleDetectLocation(true)}
                    disabled={locationStatus === "detecting"}
                    className="bg-white"
                  >
                    {locationStatus === "detecting" ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        <span>Detecting...</span>
                      </>
                    ) : (
                      <>
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Re-detect Location</span>
                      </>
                    )}
                  </Button>
                </div>

                {/* Live Location Status Banner */}
                <div aria-live="polite">
                  {locationStatus === "detecting" && (
                    <div className="flex items-center gap-2.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs font-medium text-[#1d4ed8]">
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
                      <span>
                        Tracking your current GPS location and resolving street address...
                      </span>
                    </div>
                  )}

                  {locationStatus === "detected" && detectedLocation && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/90 p-3.5 text-xs text-emerald-950">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                          <span>Location tracked automatically</span>
                          {detectedLocation.accuracyMeters !== null && (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                              ±{detectedLocation.accuracyMeters}m accuracy
                            </span>
                          )}
                        </div>
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${detectedLocation.latitude}&mlon=${detectedLocation.longitude}#map=17/${detectedLocation.latitude}/${detectedLocation.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#1d4ed8] hover:underline"
                        >
                          <span>Check on Map</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-emerald-900">
                        {detectedLocation.formattedAddress}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-emerald-700">
                        <span>
                          GPS: {detectedLocation.latitude.toFixed(5)},{" "}
                          {detectedLocation.longitude.toFixed(5)}
                        </span>
                        {(localityEditedManually || landmarkEditedManually) && (
                          <button
                            type="button"
                            onClick={handleResetToDetectedLocation}
                            className="font-semibold text-[#1d4ed8] hover:underline"
                          >
                            Reset to auto-detected address
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {locationStatus === "error" && locationError && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                        <span>{locationError}</span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => void handleDetectLocation(true)}
                        className="h-7 px-2.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                      >
                        Try Again
                      </Button>
                    </div>
                  )}
                </div>

                {/* Editable Locality & Landmark / Street Address */}
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="complaint-locality">
                        Locality / Area{" "}
                        <span aria-hidden="true" className="text-red-600">*</span>
                      </Label>
                      {detectedLocation && (
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                            localityEditedManually
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-800"
                          )}
                        >
                          {localityEditedManually ? "Edited" : "Auto-filled"}
                        </span>
                      )}
                    </div>
                    <p id="locality-hint" className="text-xs text-slate-500">
                      Check the detected area or edit if incorrect.
                    </p>
                    <Input
                      ref={localityRef}
                      id="complaint-locality"
                      name="locality"
                      autoComplete="address-level2"
                      list="locality-suggestions"
                      required
                      value={locality}
                      onChange={(e) => {
                        setLocality(e.target.value);
                        setLocalityEditedManually(true);
                        localityEditedRef.current = true;
                        if (showError("locality")) {
                          setErrors(
                            validateValues({
                              title,
                              description,
                              locality: e.target.value,
                              landmark,
                            })
                          );
                        }
                      }}
                      onBlur={() => handleBlur("locality")}
                      placeholder="e.g., Madhapur"
                      aria-invalid={showError("locality") ? "true" : "false"}
                      aria-describedby={
                        showError("locality")
                          ? "locality-hint locality-error"
                          : "locality-hint"
                      }
                      className="bg-white"
                    />
                    <datalist id="locality-suggestions">
                      {LOCALITIES.map((loc) => (
                        <option key={loc} value={loc} />
                      ))}
                    </datalist>
                    {showError("locality") && (
                      <p
                        id="locality-error"
                        className="flex items-center gap-1.5 text-xs font-semibold text-red-600"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Error: {errors.locality}</span>
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="complaint-landmark">
                        Address / Nearby Landmark{" "}
                        <span aria-hidden="true" className="text-red-600">*</span>
                      </Label>
                      {detectedLocation && (
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                            landmarkEditedManually
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-800"
                          )}
                        >
                          {landmarkEditedManually ? "Edited" : "Auto-filled"}
                        </span>
                      )}
                    </div>
                    <p id="landmark-hint" className="text-xs text-slate-500">
                      Verify street/landmark or type the exact address.
                    </p>
                    <Input
                      ref={landmarkRef}
                      id="complaint-landmark"
                      name="landmark"
                      autoComplete="street-address"
                      required
                      value={landmark}
                      onChange={(e) => {
                        setLandmark(e.target.value);
                        setLandmarkEditedManually(true);
                        landmarkEditedRef.current = true;
                        if (showError("landmark")) {
                          setErrors(
                            validateValues({
                              title,
                              description,
                              locality,
                              landmark: e.target.value,
                            })
                          );
                        }
                      }}
                      onBlur={() => handleBlur("landmark")}
                      placeholder="e.g., Opposite Metro Pillar A712"
                      aria-invalid={showError("landmark") ? "true" : "false"}
                      aria-describedby={
                        showError("landmark")
                          ? "landmark-hint landmark-error"
                          : "landmark-hint"
                      }
                      className="bg-white"
                    />
                    {showError("landmark") && (
                      <p
                        id="landmark-error"
                        className="flex items-center gap-1.5 text-xs font-semibold text-red-600"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Error: {errors.landmark}</span>
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Image Upload */}
              <div className="space-y-2">
                <Label htmlFor="issue-image">Upload Evidence Photo</Label>
                <p id="image-hint" className="text-xs text-slate-500">
                  Optional. Supports JPG, JPEG, PNG, or WEBP up to 5 MB.
                </p>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={handleDrop}
                  className={cn(
                    "rounded-2xl border-2 border-dashed p-5 transition-colors",
                    dragActive
                      ? "border-[#1d4ed8] bg-blue-50"
                      : "border-slate-300 bg-slate-50/70"
                  )}
                >
                  <input
                    ref={fileInputRef}
                    id="issue-image"
                    name="image"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileChange}
                    aria-describedby="image-hint"
                    className="visually-hidden"
                  />
                  <input
                    ref={cameraInputRef}
                    id="issue-image-camera"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    capture="environment"
                    onChange={handleFileChange}
                    aria-hidden="true"
                    tabIndex={-1}
                    className="visually-hidden"
                  />

                  {imagePreviewUrl && imageFile ? (
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                      <img
                        src={imagePreviewUrl}
                        alt="Uploaded civic issue preview"
                        className="h-32 w-full rounded-xl border border-slate-200 object-cover sm:w-48"
                      />
                      <div className="flex-1 space-y-2">
                        <p className="text-sm font-bold text-[#0b1f3a]">
                          {imageFile.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {(imageFile.size / 1024).toFixed(1)} KB • Ready for secure upload
                        </p>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => fileInputRef.current?.click()}
                          >
                            Replace Photo
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setImageFile(null);
                              setImagePreviewUrl("");
                              if (fileInputRef.current) {
                                fileInputRef.current.value = "";
                              }
                            }}
                            className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Remove</span>
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-4 text-center">
                      <div className="flex size-12 items-center justify-center rounded-2xl bg-blue-100 text-[#1d4ed8]">
                        <ImagePlus className="h-6 w-6" aria-hidden="true" />
                      </div>
                      <p className="mt-3 text-sm font-semibold text-[#0b1f3a]">
                        Drag and drop a photo here, or browse from device
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Files are verified by extension and content signature on the server.
                      </p>
                      <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          onClick={() => cameraInputRef.current?.click()}
                        >
                          <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Take Photo</span>
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          Choose Image File
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                {errors.image && (
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-red-600">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Error: {errors.image}</span>
                  </p>
                )}
              </div>

              {/* Submit Bar */}
              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
                <Button asChild type="button" variant="outline">
                  <Link to="/citizen">Cancel</Link>
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Submitting Report...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" aria-hidden="true" />
                      <span>Submit Complaint</span>
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Sidebar Guidance */}
        <div className="space-y-6 lg:col-span-4">
          <Card className="border-blue-200 bg-gradient-to-br from-[#0b1f3a] to-[#112d52] text-white">
            <CardHeader>
              <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-sky-300">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Smart Routing Preview</span>
              </div>
              <CardTitle className="text-white pt-2">
                {category}
              </CardTitle>
              <CardDescription className="text-blue-100/85">
                {activeCategoryMeta.description}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-xl bg-white/10 p-3.5 text-xs space-y-1.5">
                <p className="text-sky-200 font-semibold uppercase tracking-wider">
                  Assigned Municipal Wing
                </p>
                <p className="text-sm font-bold text-white">
                  {activeCategoryMeta.department}
                </p>
              </div>
              <div className="rounded-xl bg-white/10 p-3.5 text-xs space-y-1.5">
                <p className="text-sky-200 font-semibold uppercase tracking-wider">
                  Expected Resolution SLA
                </p>
                <p className="text-sm font-bold text-white">
                  Within {activeCategoryMeta.slaHours} hours of verification
                </p>
              </div>

              <div className="border-t border-white/15 pt-4 space-y-3">
                <Button
                  type="button"
                  size="sm"
                  onClick={handleRunAIPreview}
                  disabled={aiPreviewBusy}
                  className="w-full bg-white text-[#0b1f3a] hover:bg-blue-50"
                >
                  {aiPreviewBusy ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      <span>Running Local AI Check...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5 text-[#1d4ed8]" aria-hidden="true" />
                      <span>Preview AI Triage &amp; Duplicates</span>
                    </>
                  )}
                </Button>

                {aiPreviewError && (
                  <p className="text-xs font-medium text-amber-200">
                    {aiPreviewError}
                  </p>
                )}

                {aiPreview && (
                  <div className="rounded-xl border border-sky-400/30 bg-[#061326]/70 p-3.5 text-xs space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sky-300 font-semibold">
                        AI Category:
                      </span>
                      <span className="font-bold text-white">
                        {aiPreview.predictedCategory || `Uncertain (Fallback: ${category})`}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sky-300 font-semibold">
                        Suggested Priority:
                      </span>
                      <span className="font-bold text-white">
                        {aiPreview.suggestedPriority}
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-blue-100/85">
                      {aiPreview.priorityReason}
                    </p>
                    {aiPreview.isPotentialDuplicate && aiPreview.similarComplaints.length > 0 && (
                      <div className="rounded-lg border border-amber-400/40 bg-amber-500/15 p-2.5 text-[11px] text-amber-100">
                        <p className="font-bold">
                          Similar active issue detected ({aiPreview.similarComplaints[0].similarityPercent}% text similarity)
                        </p>
                        <p className="mt-0.5">
                          Ref: {aiPreview.similarComplaints[0].complaintId} in{" "}
                          {aiPreview.similarComplaints[0].locality}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Tips for Faster Resolution
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-slate-600">
              <div className="flex items-start gap-2.5">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#1d4ed8]"
                  aria-hidden="true"
                />
                <span>
                  Include exact landmarks such as pillar numbers, bus bays, or
                  cross-streets.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                <span>
                  Mention immediate safety risks (e.g., open manholes, water
                  main bursts, dark zones) for rapid prioritization.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#0b1f3a]"
                  aria-hidden="true"
                />
                <span>
                  Once submitted, your complaint is saved with initial status{" "}
                  <strong>Pending</strong> and a unique tracking ID.
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
