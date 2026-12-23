import * as React from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LocateFixed,
  Lock,
  MailCheck,
  MapPin,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context/AuthContext";
import { LOCALITIES } from "@/data/mockComplaints";
import { detectCurrentLocation, type DetectedLocation } from "@/lib/geolocation";
import { ApiError } from "@/services/apiClient";
import {
  requestAdminForgotPasswordOtp,
  requestAdminSetupOtp,
  verifyAdminForgotPasswordOtp,
} from "@/services/authService";
import type { OtpDispatchResult } from "@/types/auth";

type AdminPortalMode = "signin" | "setup" | "forgot";

export function LoginPage() {
  const {
    user,
    isAuthenticated,
    loginCitizen,
    registerCitizen,
    loginAdmin,
    completeAdminSetup,
    logout,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const redirectParam = searchParams.get("redirect");
  const roleHint = searchParams.get("role");
  const stateFrom = (location.state as { from?: string; message?: string } | null)
    ?.from;
  const authMessage = (location.state as { message?: string } | null)?.message;

  const [citizenTab, setCitizenTab] = React.useState<"signin" | "register">(
    "signin"
  );

  // Citizen Sign In state
  const [citEmail, setCitEmail] = React.useState("");
  const [citPassword, setCitPassword] = React.useState("");
  const [showCitPassword, setShowCitPassword] = React.useState(false);
  const [citError, setCitError] = React.useState<string | null>(null);
  const [citBusy, setCitBusy] = React.useState(false);

  // Citizen Register state
  const [regName, setRegName] = React.useState("");
  const [regEmail, setRegEmail] = React.useState("");
  const [regLocality, setRegLocality] = React.useState("");
  const [regLocalityEdited, setRegLocalityEdited] = React.useState(false);
  const regLocalityEditedRef = React.useRef(false);
  const [loginLocationStatus, setLoginLocationStatus] = React.useState<
    "detecting" | "detected" | "error"
  >("detecting");
  const [loginLocation, setLoginLocation] = React.useState<DetectedLocation | null>(
    null
  );
  const [loginLocationError, setLoginLocationError] = React.useState<string | null>(
    null
  );
  const [regPassword, setRegPassword] = React.useState("");
  const [regConfirmPassword, setRegConfirmPassword] = React.useState("");
  const [showRegPassword, setShowRegPassword] = React.useState(false);
  const [regError, setRegError] = React.useState<string | null>(null);
  const [regBusy, setRegBusy] = React.useState(false);

  // Admin Portal state
  const [adminMode, setAdminMode] = React.useState<AdminPortalMode>("signin");
  const [admEmail, setAdmEmail] = React.useState("");
  const [admPassword, setAdmPassword] = React.useState("");
  const [showAdmPassword, setShowAdmPassword] = React.useState(false);
  const [admError, setAdmError] = React.useState<string | null>(null);
  const [admSuccess, setAdmSuccess] = React.useState<string | null>(null);
  const [admBusy, setAdmBusy] = React.useState(false);

  // First-time Admin OTP Setup state
  const [setupName, setSetupName] = React.useState("");
  const [setupEmail, setSetupEmail] = React.useState("");
  const [setupOtpInfo, setSetupOtpInfo] =
    React.useState<OtpDispatchResult | null>(null);
  const [setupOtpCode, setSetupOtpCode] = React.useState("");
  const [setupPassword, setSetupPassword] = React.useState("");
  const [setupConfirmPassword, setSetupConfirmPassword] = React.useState("");
  const [showSetupPassword, setShowSetupPassword] = React.useState(false);

  // Admin Forgot Password OTP state
  const [forgotEmail, setForgotEmail] = React.useState("");
  const [forgotOtpInfo, setForgotOtpInfo] =
    React.useState<OtpDispatchResult | null>(null);
  const [forgotOtpCode, setForgotOtpCode] = React.useState("");
  const [forgotPassword, setForgotPassword] = React.useState("");
  const [forgotConfirmPassword, setForgotConfirmPassword] = React.useState("");
  const [showForgotPassword, setShowForgotPassword] = React.useState(false);

  const applyLoginLocation = React.useCallback(
    (result: DetectedLocation, forceOverwrite: boolean) => {
      setLoginLocation(result);
      setLoginLocationStatus("detected");
      setLoginLocationError(null);
      if ((forceOverwrite || !regLocalityEditedRef.current) && result.locality) {
        setRegLocality(result.locality);
        setRegLocalityEdited(false);
        regLocalityEditedRef.current = false;
      }
      try {
        window.sessionStorage.setItem(
          "manacity-ai.last-location",
          JSON.stringify(result)
        );
      } catch {
        // Ignore storage failures
      }
    },
    []
  );

  const handleRefreshLoginLocation = React.useCallback(async () => {
    setLoginLocationStatus("detecting");
    setLoginLocationError(null);
    try {
      const result = await detectCurrentLocation();
      applyLoginLocation(result, true);
    } catch (err) {
      setLoginLocationStatus("error");
      setLoginLocationError(
        err instanceof Error ? err.message : "Unable to detect location."
      );
    }
  }, [applyLoginLocation]);

  React.useEffect(() => {
    let cancelled = false;
    detectCurrentLocation()
      .then((result) => {
        if (!cancelled) {
          applyLoginLocation(result, false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoginLocationStatus("error");
          setLoginLocationError(
            err instanceof Error ? err.message : "Unable to detect location."
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [applyLoginLocation]);

  if (isAuthenticated && user && !redirectParam && !stateFrom) {
    return (
      <Navigate
        to={user.role === "admin" ? "/admin" : "/citizen"}
        replace
      />
    );
  }

  const getCitizenDestination = () => {
    const candidate = redirectParam || stateFrom || "";
    if (
      candidate.startsWith("/citizen") ||
      candidate.startsWith("/report") ||
      candidate.startsWith("/complaints/")
    ) {
      return candidate;
    }
    return "/citizen";
  };

  const getAdminDestination = () => {
    const candidate = redirectParam || stateFrom || "";
    if (candidate.startsWith("/admin") || candidate.startsWith("/complaints/")) {
      return candidate;
    }
    return "/admin";
  };

  const switchAdminMode = (nextMode: AdminPortalMode) => {
    setAdmError(null);
    if (nextMode !== "signin") {
      setAdmSuccess(null);
    }
    if (nextMode === "forgot" && !forgotEmail && admEmail.trim()) {
      setForgotEmail(admEmail.trim());
    }
    if (nextMode === "setup" && !setupEmail && admEmail.trim()) {
      setSetupEmail(admEmail.trim());
    }
    setAdminMode(nextMode);
  };

  const handleCitizenSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setCitError(null);
    if (!citEmail.trim() || !citPassword) {
      setCitError("Please enter both your email address and password.");
      return;
    }
    setCitBusy(true);
    try {
      await loginCitizen({ email: citEmail, password: citPassword });
      navigate(getCitizenDestination(), { replace: true });
    } catch (err) {
      setCitError(
        err instanceof ApiError
          ? err.message
          : "Unable to sign in. Please check your credentials."
      );
    } finally {
      setCitBusy(false);
    }
  };

  const handleCitizenRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    if (regName.trim().length < 2) {
      setRegError("Enter your full name (at least 2 characters).");
      return;
    }
    if (!regEmail.trim().includes("@")) {
      setRegError("Enter a valid email address.");
      return;
    }
    if (regPassword.length < 6) {
      setRegError("Password must be at least 6 characters.");
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setRegError("Password and confirmation password do not match.");
      return;
    }

    setRegBusy(true);
    try {
      await registerCitizen({
        fullName: regName,
        email: regEmail,
        locality: regLocality,
        password: regPassword,
        confirmPassword: regConfirmPassword,
      });
      navigate(getCitizenDestination(), { replace: true });
    } catch (err) {
      setRegError(
        err instanceof ApiError
          ? err.message
          : "Registration failed. Please try again."
      );
    } finally {
      setRegBusy(false);
    }
  };

  const handleAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdmError(null);
    setAdmSuccess(null);
    if (!admEmail.trim() || !admPassword) {
      setAdmError("Please enter your administrator email and password.");
      return;
    }
    setAdmBusy(true);
    try {
      await loginAdmin({ email: admEmail, password: admPassword });
      navigate(getAdminDestination(), { replace: true });
    } catch (err) {
      setAdmError(
        err instanceof ApiError
          ? err.message
          : "Administrator authentication failed."
      );
    } finally {
      setAdmBusy(false);
    }
  };

  const handleRequestSetupOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdmError(null);
    if (setupName.trim().length < 2) {
      setAdmError("Enter your full name (at least 2 characters).");
      return;
    }
    if (!setupEmail.trim().includes("@")) {
      setAdmError("Enter a valid administrator email address.");
      return;
    }
    setAdmBusy(true);
    try {
      const result = await requestAdminSetupOtp({
        fullName: setupName,
        email: setupEmail,
      });
      setSetupOtpInfo(result);
      setSetupOtpCode("");
    } catch (err) {
      setAdmError(
        err instanceof ApiError
          ? err.message
          : "Unable to send verification OTP."
      );
    } finally {
      setAdmBusy(false);
    }
  };

  const handleVerifySetupOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdmError(null);
    const cleanedOtp = setupOtpCode.trim();
    if (!/^\d{6}$/.test(cleanedOtp)) {
      setAdmError("Enter the 6-digit verification OTP sent to your email.");
      return;
    }
    if (setupPassword.length < 8) {
      setAdmError("Administrator password must be at least 8 characters.");
      return;
    }
    if (setupPassword !== setupConfirmPassword) {
      setAdmError("Password and confirmation password do not match.");
      return;
    }
    setAdmBusy(true);
    try {
      await completeAdminSetup({
        email: setupEmail,
        otpCode: cleanedOtp,
        password: setupPassword,
        confirmPassword: setupConfirmPassword,
      });
      navigate(getAdminDestination(), { replace: true });
    } catch (err) {
      setAdmError(
        err instanceof ApiError
          ? err.message
          : "OTP verification failed. Please check your code."
      );
    } finally {
      setAdmBusy(false);
    }
  };

  const handleRequestForgotOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdmError(null);
    if (!forgotEmail.trim().includes("@")) {
      setAdmError("Enter your registered administrator email address.");
      return;
    }
    setAdmBusy(true);
    try {
      const result = await requestAdminForgotPasswordOtp(forgotEmail);
      setForgotOtpInfo(result);
      setForgotOtpCode("");
    } catch (err) {
      setAdmError(
        err instanceof ApiError
          ? err.message
          : "Unable to send password reset OTP."
      );
    } finally {
      setAdmBusy(false);
    }
  };

  const handleVerifyForgotOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdmError(null);
    const cleanedOtp = forgotOtpCode.trim();
    if (!/^\d{6}$/.test(cleanedOtp)) {
      setAdmError("Enter the 6-digit reset OTP sent to your email.");
      return;
    }
    if (forgotPassword.length < 8) {
      setAdmError("New password must be at least 8 characters.");
      return;
    }
    if (forgotPassword !== forgotConfirmPassword) {
      setAdmError("New password and confirmation password do not match.");
      return;
    }
    setAdmBusy(true);
    try {
      const res = await verifyAdminForgotPasswordOtp({
        email: forgotEmail,
        otpCode: cleanedOtp,
        password: forgotPassword,
        confirmPassword: forgotConfirmPassword,
      });
      setAdmEmail(res.email);
      setAdmPassword("");
      setForgotOtpInfo(null);
      setForgotOtpCode("");
      setForgotPassword("");
      setForgotConfirmPassword("");
      setAdmSuccess(res.message);
      setAdminMode("signin");
    } catch (err) {
      setAdmError(
        err instanceof ApiError
          ? err.message
          : "Password reset failed. Please verify the OTP."
      );
    } finally {
      setAdmBusy(false);
    }
  };

  const renderOtpNotice = (info: OtpDispatchResult) => (
    <div
      role="status"
      className="space-y-2 rounded-xl border border-sky-400/40 bg-sky-950/50 px-3.5 py-3 text-xs text-sky-100"
    >
      <div className="flex items-start gap-2">
        <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" aria-hidden="true" />
        <div>
          <p className="font-semibold text-white">{info.message}</p>
          <p className="mt-0.5 text-sky-200/80">
            Valid for {info.expiresInMinutes} minutes.
          </p>
        </div>
      </div>
      {info.deliveryMode === "demo" && info.demoOtp && (
        <div className="flex items-center justify-between rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-amber-100">
          <span className="font-medium">Prototype OTP (no SMTP configured):</span>
          <span className="font-mono text-sm font-bold tracking-widest text-amber-200">
            {info.demoOtp}
          </span>
        </div>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 space-y-8">
      {/* Header */}
      <div className="mx-auto max-w-2xl text-center space-y-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-[#1d4ed8]">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Role-Separated Access Portal</span>
        </span>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#0b1f3a] sm:text-4xl">
          Sign In to ManaCity AI
        </h1>
        <p className="text-sm text-slate-600 sm:text-base">
          Choose your dedicated portal below. Citizens and municipal
          administrators authenticate via JWT-backed role verification.
        </p>
      </div>

      {(authMessage || redirectParam || stateFrom) && (
        <div
          role="status"
          className="mx-auto flex max-w-4xl items-center justify-between gap-4 rounded-2xl border border-blue-200 bg-blue-50 px-5 py-3.5 text-sm text-[#0b1f3a]"
        >
          <div className="flex items-center gap-2.5">
            <ShieldAlert
              className="h-5 w-5 shrink-0 text-[#1d4ed8]"
              aria-hidden="true"
            />
            <span>
              {authMessage ||
                (roleHint === "admin"
                  ? "Administrator sign-in is required to access the Municipal Admin Console."
                  : "Sign in or register as a Citizen to submit complaints and track your reports.")}
            </span>
          </div>
          {isAuthenticated && (
            <Button type="button" size="sm" variant="outline" onClick={logout}>
              Switch Account
            </Button>
          )}
        </div>
      )}

      {/* Two Clearly Separated Portals */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-stretch">
        {/* Option 1: Citizen Login / Register */}
        <Card
          className={`flex flex-col border-2 transition-shadow ${
            roleHint === "citizen"
              ? "border-[#1d4ed8] shadow-lg"
              : "border-blue-200 shadow-sm"
          }`}
        >
          <CardHeader className="border-b border-blue-100 bg-gradient-to-r from-blue-50 to-white rounded-t-2xl">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="flex size-11 items-center justify-center rounded-xl bg-[#1d4ed8] text-white">
                  <UserCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <CardTitle>Citizen Login / Register</CardTitle>
                  <CardDescription>
                    Submit civic issues &amp; track your personal reports
                  </CardDescription>
                </div>
              </div>
              <span className="rounded-full bg-blue-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#1d4ed8]">
                Resident
              </span>
            </div>
          </CardHeader>

          <CardContent className="flex-1 pt-6 space-y-4">
            <div
              aria-live="polite"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
            >
              {loginLocationStatus === "detecting" && (
                <div className="flex items-center gap-2 text-[#1d4ed8] font-medium">
                  <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
                  <span>Tracking your current location...</span>
                </div>
              )}
              {loginLocationStatus === "detected" && loginLocation && (
                <div className="flex min-w-0 flex-1 items-center gap-2 text-emerald-800">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                  <span className="truncate font-medium">
                    Location: <strong>{loginLocation.locality || "Detected"}</strong>
                    {loginLocation.landmark ? ` — ${loginLocation.landmark}` : ""}
                  </span>
                </div>
              )}
              {loginLocationStatus === "error" && (
                <div className="flex min-w-0 flex-1 items-center gap-2 text-amber-800">
                  <LocateFixed className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                  <span className="truncate">
                    {loginLocationError || "Location unavailable — enter manually if registering."}
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={() => void handleRefreshLoginLocation()}
                disabled={loginLocationStatus === "detecting"}
                className="inline-flex items-center gap-1 font-semibold text-[#1d4ed8] hover:underline disabled:opacity-50"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                <span>Refresh</span>
              </button>
            </div>

            <Tabs
              value={citizenTab}
              onValueChange={(v) => setCitizenTab(v as "signin" | "register")}
            >
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="signin">Citizen Sign In</TabsTrigger>
                <TabsTrigger value="register">Register Account</TabsTrigger>
              </TabsList>

              {/* Citizen Sign In */}
              <TabsContent value="signin" className="space-y-5 pt-2">
                <form onSubmit={handleCitizenSignIn} noValidate className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="cit-email">Citizen Email</Label>
                    <Input
                      id="cit-email"
                      name="email"
                      type="email"
                      autoComplete="username"
                      spellCheck={false}
                      enterKeyHint="next"
                      required
                      value={citEmail}
                      onChange={(e) => setCitEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="cit-password">Password</Label>
                    <div className="relative">
                      <Input
                        id="cit-password"
                        name="password"
                        type={showCitPassword ? "text" : "password"}
                        autoComplete="current-password"
                        enterKeyHint="done"
                        required
                        value={citPassword}
                        onChange={(e) => setCitPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="pr-11"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCitPassword((p) => !p)}
                        aria-pressed={showCitPassword}
                        aria-label={
                          showCitPassword ? "Hide password" : "Show password"
                        }
                        className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex size-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                      >
                        {showCitPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  {citError && (
                    <p
                      role="alert"
                      className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{citError}</span>
                    </p>
                  )}

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    disabled={citBusy}
                    className="w-full"
                  >
                    {citBusy ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Signing In...</span>
                      </>
                    ) : (
                      <>
                        <span>Sign In to Citizen Dashboard</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </>
                    )}
                  </Button>
                </form>

                <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-xs text-slate-600">
                  New resident? Switch to the{" "}
                  <button
                    type="button"
                    onClick={() => setCitizenTab("register")}
                    className="font-bold text-[#1d4ed8] hover:underline cursor-pointer"
                  >
                    Register Account
                  </button>{" "}
                  tab to create a verified citizen account.
                </div>
              </TabsContent>

              {/* Citizen Register */}
              <TabsContent value="register" className="space-y-4 pt-2">
                <form onSubmit={handleCitizenRegister} noValidate className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-name">Full Name</Label>
                    <Input
                      id="reg-name"
                      name="fullName"
                      type="text"
                      autoComplete="name"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="e.g., Arjun Mehta"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-email">Email Address</Label>
                      <Input
                        id="reg-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        spellCheck={false}
                        required
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="you@example.com"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <Label htmlFor="reg-locality">Neighborhood (Optional)</Label>
                        {loginLocation?.locality && (
                          <span className="text-[10px] font-semibold text-emerald-700">
                            {regLocalityEdited ? "Edited" : "Auto-detected"}
                          </span>
                        )}
                      </div>
                      <Input
                        id="reg-locality"
                        name="locality"
                        autoComplete="address-level2"
                        list="login-localities"
                        value={regLocality}
                        onChange={(e) => {
                          setRegLocality(e.target.value);
                          setRegLocalityEdited(true);
                          regLocalityEditedRef.current = true;
                        }}
                        placeholder="e.g., Madhapur"
                      />
                      <datalist id="login-localities">
                        {LOCALITIES.map((loc) => (
                          <option key={loc} value={loc} />
                        ))}
                      </datalist>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-password">Password</Label>
                      <div className="relative">
                        <Input
                          id="reg-password"
                          name="password"
                          type={showRegPassword ? "text" : "password"}
                          autoComplete="new-password"
                          minLength={6}
                          required
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="Min 6 characters"
                          className="pr-11"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword((p) => !p)}
                          aria-pressed={showRegPassword}
                          aria-label={
                            showRegPassword ? "Hide password" : "Show password"
                          }
                          className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex size-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                        >
                          {showRegPassword ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="reg-confirm-password">
                        Confirm Password
                      </Label>
                      <Input
                        id="reg-confirm-password"
                        name="confirmPassword"
                        type={showRegPassword ? "text" : "password"}
                        autoComplete="new-password"
                        minLength={6}
                        required
                        value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                      />
                    </div>
                  </div>

                  {regError && (
                    <p
                      role="alert"
                      className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{regError}</span>
                    </p>
                  )}

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    disabled={regBusy}
                    className="w-full"
                  >
                    {regBusy ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Creating Account...</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-4 w-4" aria-hidden="true" />
                        <span>Create Citizen Account &amp; Continue</span>
                      </>
                    )}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Option 2: Admin Portal (Sign In, First-Time OTP Setup, Forgot Password) */}
        <Card
          className={`flex flex-col border-2 bg-[#061326] text-white transition-shadow ${
            roleHint === "admin"
              ? "border-sky-400 shadow-xl"
              : "border-[#1a4073] shadow-sm"
          }`}
        >
          <CardHeader className="border-b border-white/10 bg-gradient-to-r from-[#0b1f3a] to-[#112d52] rounded-t-2xl">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="flex size-11 items-center justify-center rounded-xl bg-sky-500/20 border border-sky-400/40 text-sky-300">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <CardTitle className="text-white">Admin Portal</CardTitle>
                  <CardDescription className="text-blue-200">
                    Email OTP verification for first-time setup &amp; password reset
                  </CardDescription>
                </div>
              </div>
              <span className="rounded-full border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-sky-300">
                Staff Only
              </span>
            </div>
          </CardHeader>

          <CardContent className="flex flex-1 flex-col justify-between gap-5 pt-6">
            <div className="space-y-5">
              {/* Mode Switcher: Sign In vs First-Time OTP Setup */}
              <div
                role="tablist"
                aria-label="Admin authentication mode"
                className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#0b1f3a] p-1 border border-white/10"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={adminMode === "signin" || adminMode === "forgot"}
                  onClick={() => switchAdminMode("signin")}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    adminMode === "signin" || adminMode === "forgot"
                      ? "bg-[#2563eb] text-white shadow-sm"
                      : "text-blue-200 hover:text-white hover:bg-white/5"
                  }`}
                >
                  Admin Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={adminMode === "setup"}
                  onClick={() => switchAdminMode("setup")}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    adminMode === "setup"
                      ? "bg-[#2563eb] text-white shadow-sm"
                      : "text-blue-200 hover:text-white hover:bg-white/5"
                  }`}
                >
                  First-Time OTP Setup
                </button>
              </div>

              {/* Mode 1: Returning Admin Sign In (Email + Password) */}
              {adminMode === "signin" && (
                <div className="space-y-4">
                  {admSuccess && (
                    <p
                      role="status"
                      className="flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-950/60 px-3.5 py-2.5 text-xs font-semibold text-emerald-200"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{admSuccess}</span>
                    </p>
                  )}

                  <form onSubmit={handleAdminSignIn} noValidate className="space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="adm-email" className="text-blue-100">
                        Administrator Email
                      </Label>
                      <Input
                        id="adm-email"
                        name="email"
                        type="email"
                        autoComplete="username"
                        spellCheck={false}
                        enterKeyHint="next"
                        required
                        value={admEmail}
                        onChange={(e) => setAdmEmail(e.target.value)}
                        placeholder="officer@municipality.gov"
                        className="border-white/20 bg-white/10 text-white placeholder:text-blue-200/50 focus:border-sky-400"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="adm-password" className="text-blue-100">
                        Administrator Password
                      </Label>
                      <div className="relative">
                        <Input
                          id="adm-password"
                          name="password"
                          type={showAdmPassword ? "text" : "password"}
                          autoComplete="current-password"
                          enterKeyHint="done"
                          required
                          value={admPassword}
                          onChange={(e) => setAdmPassword(e.target.value)}
                          placeholder="Enter the password you set"
                          className="border-white/20 bg-white/10 pr-11 text-white placeholder:text-blue-200/50 focus:border-sky-400"
                        />
                        <button
                          type="button"
                          onClick={() => setShowAdmPassword((p) => !p)}
                          aria-pressed={showAdmPassword}
                          aria-label={
                            showAdmPassword ? "Hide password" : "Show password"
                          }
                          className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex size-9 items-center justify-center rounded-lg text-blue-200 hover:bg-white/10 cursor-pointer"
                        >
                          {showAdmPassword ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>

                    {admError && (
                      <p
                        role="alert"
                        className="flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-950/60 px-3.5 py-2.5 text-xs font-semibold text-rose-200"
                      >
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{admError}</span>
                      </p>
                    )}

                    <Button
                      type="submit"
                      size="lg"
                      disabled={admBusy}
                      className="w-full bg-[#2563eb] text-white hover:bg-[#1d4ed8]"
                    >
                      {admBusy ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span>Verifying Officer...</span>
                        </>
                      ) : (
                        <>
                          <span>Sign In to Admin Console</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </>
                      )}
                    </Button>
                  </form>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                    <button
                      type="button"
                      onClick={() => switchAdminMode("forgot")}
                      className="inline-flex items-center gap-1.5 font-semibold text-sky-300 hover:text-sky-200 hover:underline cursor-pointer"
                    >
                      <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Forgot password?</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => switchAdminMode("setup")}
                      className="font-semibold text-blue-200 hover:text-white hover:underline cursor-pointer"
                    >
                      First-time login? Verify OTP
                    </button>
                  </div>
                </div>
              )}

              {/* Mode 2: First-Time Admin OTP Setup */}
              {adminMode === "setup" && (
                <div className="space-y-4">
                  {!setupOtpInfo ? (
                    <form onSubmit={handleRequestSetupOtp} noValidate className="space-y-4">
                      <p className="text-xs text-blue-200/90">
                        First-time admin login requires email OTP verification. Enter
                        your details to receive a 6-digit OTP and set your password.
                      </p>

                      <div className="space-y-1.5">
                        <Label htmlFor="adm-setup-name" className="text-blue-100">
                          Officer Full Name
                        </Label>
                        <Input
                          id="adm-setup-name"
                          name="fullName"
                          type="text"
                          autoComplete="name"
                          enterKeyHint="next"
                          required
                          value={setupName}
                          onChange={(e) => setSetupName(e.target.value)}
                          placeholder="e.g., R. Vikram (Commissioner)"
                          className="border-white/20 bg-white/10 text-white placeholder:text-blue-200/50 focus:border-sky-400"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="adm-setup-email" className="text-blue-100">
                          Administrator Email
                        </Label>
                        <Input
                          id="adm-setup-email"
                          name="email"
                          type="email"
                          autoComplete="username"
                          spellCheck={false}
                          enterKeyHint="done"
                          required
                          value={setupEmail}
                          onChange={(e) => setSetupEmail(e.target.value)}
                          placeholder="officer@municipality.gov"
                          className="border-white/20 bg-white/10 text-white placeholder:text-blue-200/50 focus:border-sky-400"
                        />
                      </div>

                      {admError && (
                        <p
                          role="alert"
                          className="flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-950/60 px-3.5 py-2.5 text-xs font-semibold text-rose-200"
                        >
                          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{admError}</span>
                        </p>
                      )}

                      <Button
                        type="submit"
                        size="lg"
                        disabled={admBusy}
                        className="w-full bg-[#2563eb] text-white hover:bg-[#1d4ed8]"
                      >
                        {admBusy ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            <span>Sending OTP...</span>
                          </>
                        ) : (
                          <>
                            <MailCheck className="h-4 w-4" aria-hidden="true" />
                            <span>Send Verification OTP</span>
                          </>
                        )}
                      </Button>
                    </form>
                  ) : (
                    <form onSubmit={handleVerifySetupOtp} noValidate className="space-y-4">
                      {renderOtpNotice(setupOtpInfo)}

                      <div className="space-y-1.5">
                        <Label htmlFor="adm-setup-otp" className="text-blue-100">
                          6-Digit Email OTP
                        </Label>
                        <Input
                          id="adm-setup-otp"
                          name="otpCode"
                          type="text"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          pattern="\d{6}"
                          maxLength={6}
                          spellCheck={false}
                          enterKeyHint="next"
                          required
                          value={setupOtpCode}
                          onChange={(e) =>
                            setSetupOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                          }
                          placeholder="Enter 6-digit OTP"
                          className="border-white/20 bg-white/10 font-mono tracking-widest text-white placeholder:text-blue-200/50 focus:border-sky-400"
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor="adm-setup-password" className="text-blue-100">
                            Set Password
                          </Label>
                          <div className="relative">
                            <Input
                              id="adm-setup-password"
                              name="password"
                              type={showSetupPassword ? "text" : "password"}
                              autoComplete="new-password"
                              minLength={8}
                              enterKeyHint="next"
                              required
                              value={setupPassword}
                              onChange={(e) => setSetupPassword(e.target.value)}
                              placeholder="Min 8 characters"
                              className="border-white/20 bg-white/10 pr-11 text-white placeholder:text-blue-200/50 focus:border-sky-400"
                            />
                            <button
                              type="button"
                              onClick={() => setShowSetupPassword((p) => !p)}
                              aria-pressed={showSetupPassword}
                              aria-label={
                                showSetupPassword ? "Hide password" : "Show password"
                              }
                              className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex size-9 items-center justify-center rounded-lg text-blue-200 hover:bg-white/10 cursor-pointer"
                            >
                              {showSetupPassword ? (
                                <EyeOff className="h-4 w-4" aria-hidden="true" />
                              ) : (
                                <Eye className="h-4 w-4" aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <Label
                            htmlFor="adm-setup-confirm-password"
                            className="text-blue-100"
                          >
                            Confirm Password
                          </Label>
                          <Input
                            id="adm-setup-confirm-password"
                            name="confirmPassword"
                            type={showSetupPassword ? "text" : "password"}
                            autoComplete="new-password"
                            minLength={8}
                            enterKeyHint="done"
                            required
                            value={setupConfirmPassword}
                            onChange={(e) => setSetupConfirmPassword(e.target.value)}
                            placeholder="Re-enter password"
                            className="border-white/20 bg-white/10 text-white placeholder:text-blue-200/50 focus:border-sky-400"
                          />
                        </div>
                      </div>

                      {admError && (
                        <p
                          role="alert"
                          className="flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-950/60 px-3.5 py-2.5 text-xs font-semibold text-rose-200"
                        >
                          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{admError}</span>
                        </p>
                      )}

                      <Button
                        type="submit"
                        size="lg"
                        disabled={admBusy}
                        className="w-full bg-[#2563eb] text-white hover:bg-[#1d4ed8]"
                      >
                        {admBusy ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            <span>Verifying &amp; Setting Password...</span>
                          </>
                        ) : (
                          <>
                            <span>Verify OTP &amp; Enter Admin Console</span>
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </>
                        )}
                      </Button>

                      <div className="flex items-center justify-between gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setSetupOtpInfo(null);
                            setAdmError(null);
                          }}
                          className="text-blue-200 hover:text-white hover:underline cursor-pointer"
                        >
                          Change email
                        </button>
                        <button
                          type="button"
                          disabled={admBusy}
                          onClick={(e) =>
                            void handleRequestSetupOtp(e as unknown as React.FormEvent)
                          }
                          className="font-semibold text-sky-300 hover:text-sky-200 hover:underline cursor-pointer disabled:opacity-50"
                        >
                          Resend OTP
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {/* Mode 3: Forgot Password via Email OTP */}
              {adminMode === "forgot" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <KeyRound className="h-4 w-4 text-sky-300" aria-hidden="true" />
                      <span>Reset Administrator Password</span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => switchAdminMode("signin")}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-sky-300 hover:text-sky-200 hover:underline cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Back to Sign In</span>
                    </button>
                  </div>

                  {!forgotOtpInfo ? (
                    <form onSubmit={handleRequestForgotOtp} noValidate className="space-y-4">
                      <p className="text-xs text-blue-200/90">
                        Enter your administrator email. We will send a 6-digit OTP so
                        you can set a new password.
                      </p>

                      <div className="space-y-1.5">
                        <Label htmlFor="adm-forgot-email" className="text-blue-100">
                          Registered Administrator Email
                        </Label>
                        <Input
                          id="adm-forgot-email"
                          name="email"
                          type="email"
                          autoComplete="username"
                          spellCheck={false}
                          enterKeyHint="done"
                          required
                          value={forgotEmail}
                          onChange={(e) => setForgotEmail(e.target.value)}
                          placeholder="officer@municipality.gov"
                          className="border-white/20 bg-white/10 text-white placeholder:text-blue-200/50 focus:border-sky-400"
                        />
                      </div>

                      {admError && (
                        <p
                          role="alert"
                          className="flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-950/60 px-3.5 py-2.5 text-xs font-semibold text-rose-200"
                        >
                          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{admError}</span>
                        </p>
                      )}

                      <Button
                        type="submit"
                        size="lg"
                        disabled={admBusy}
                        className="w-full bg-[#2563eb] text-white hover:bg-[#1d4ed8]"
                      >
                        {admBusy ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            <span>Sending Reset OTP...</span>
                          </>
                        ) : (
                          <>
                            <MailCheck className="h-4 w-4" aria-hidden="true" />
                            <span>Send Password Reset OTP</span>
                          </>
                        )}
                      </Button>
                    </form>
                  ) : (
                    <form onSubmit={handleVerifyForgotOtp} noValidate className="space-y-4">
                      {renderOtpNotice(forgotOtpInfo)}

                      <div className="space-y-1.5">
                        <Label htmlFor="adm-forgot-otp" className="text-blue-100">
                          6-Digit Reset OTP
                        </Label>
                        <Input
                          id="adm-forgot-otp"
                          name="otpCode"
                          type="text"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          pattern="\d{6}"
                          maxLength={6}
                          spellCheck={false}
                          enterKeyHint="next"
                          required
                          value={forgotOtpCode}
                          onChange={(e) =>
                            setForgotOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                          }
                          placeholder="Enter 6-digit OTP"
                          className="border-white/20 bg-white/10 font-mono tracking-widest text-white placeholder:text-blue-200/50 focus:border-sky-400"
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label
                            htmlFor="adm-forgot-password"
                            className="text-blue-100"
                          >
                            New Password
                          </Label>
                          <div className="relative">
                            <Input
                              id="adm-forgot-password"
                              name="password"
                              type={showForgotPassword ? "text" : "password"}
                              autoComplete="new-password"
                              minLength={8}
                              enterKeyHint="next"
                              required
                              value={forgotPassword}
                              onChange={(e) => setForgotPassword(e.target.value)}
                              placeholder="Min 8 characters"
                              className="border-white/20 bg-white/10 pr-11 text-white placeholder:text-blue-200/50 focus:border-sky-400"
                            />
                            <button
                              type="button"
                              onClick={() => setShowForgotPassword((p) => !p)}
                              aria-pressed={showForgotPassword}
                              aria-label={
                                showForgotPassword ? "Hide password" : "Show password"
                              }
                              className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex size-9 items-center justify-center rounded-lg text-blue-200 hover:bg-white/10 cursor-pointer"
                            >
                              {showForgotPassword ? (
                                <EyeOff className="h-4 w-4" aria-hidden="true" />
                              ) : (
                                <Eye className="h-4 w-4" aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <Label
                            htmlFor="adm-forgot-confirm-password"
                            className="text-blue-100"
                          >
                            Confirm New Password
                          </Label>
                          <Input
                            id="adm-forgot-confirm-password"
                            name="confirmPassword"
                            type={showForgotPassword ? "text" : "password"}
                            autoComplete="new-password"
                            minLength={8}
                            enterKeyHint="done"
                            required
                            value={forgotConfirmPassword}
                            onChange={(e) =>
                              setForgotConfirmPassword(e.target.value)
                            }
                            placeholder="Re-enter new password"
                            className="border-white/20 bg-white/10 text-white placeholder:text-blue-200/50 focus:border-sky-400"
                          />
                        </div>
                      </div>

                      {admError && (
                        <p
                          role="alert"
                          className="flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-950/60 px-3.5 py-2.5 text-xs font-semibold text-rose-200"
                        >
                          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{admError}</span>
                        </p>
                      )}

                      <Button
                        type="submit"
                        size="lg"
                        disabled={admBusy}
                        className="w-full bg-[#2563eb] text-white hover:bg-[#1d4ed8]"
                      >
                        {admBusy ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            <span>Updating Password...</span>
                          </>
                        ) : (
                          <>
                            <span>Verify OTP &amp; Reset Password</span>
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </>
                        )}
                      </Button>

                      <div className="flex items-center justify-between gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setForgotOtpInfo(null);
                            setAdmError(null);
                          }}
                          className="text-blue-200 hover:text-white hover:underline cursor-pointer"
                        >
                          Change email
                        </button>
                        <button
                          type="button"
                          disabled={admBusy}
                          onClick={(e) =>
                            void handleRequestForgotOtp(e as unknown as React.FormEvent)
                          }
                          className="font-semibold text-sky-300 hover:text-sky-200 hover:underline cursor-pointer disabled:opacity-50"
                        >
                          Resend OTP
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-blue-800/60 bg-[#0b1f3a]/80 p-4 text-xs text-blue-200/90">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-sky-400"
                aria-hidden="true"
              />
              <span>
                First-time administrators verify their email via a 6-digit OTP and
                set a personal password. Returning officers sign in with email and
                password, or reset access anytime via Forgot Password.
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
