import * as React from "react";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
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
import { ApiError } from "@/services/apiClient";

export function LoginPage() {
  const { user, isAuthenticated, loginCitizen, registerCitizen, loginAdmin, logout } =
    useAuth();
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
  const [regPassword, setRegPassword] = React.useState("");
  const [regConfirmPassword, setRegConfirmPassword] = React.useState("");
  const [showRegPassword, setShowRegPassword] = React.useState(false);
  const [regError, setRegError] = React.useState<string | null>(null);
  const [regBusy, setRegBusy] = React.useState(false);

  // Admin Sign In state
  const [admEmail, setAdmEmail] = React.useState("");
  const [admPassword, setAdmPassword] = React.useState("");
  const [showAdmPassword, setShowAdmPassword] = React.useState(false);
  const [admError, setAdmError] = React.useState<string | null>(null);
  const [admBusy, setAdmBusy] = React.useState(false);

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

          <CardContent className="flex-1 pt-6">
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
                        required
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="you@example.com"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-locality">Neighborhood (Optional)</Label>
                      <Input
                        id="reg-locality"
                        name="locality"
                        list="login-localities"
                        value={regLocality}
                        onChange={(e) => setRegLocality(e.target.value)}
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

        {/* Option 2: Admin Login */}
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
                  <CardTitle className="text-white">Admin Login</CardTitle>
                  <CardDescription className="text-blue-200">
                    Authorized municipal operations &amp; analytics access
                  </CardDescription>
                </div>
              </div>
              <span className="rounded-full border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-sky-300">
                Staff Only
              </span>
            </div>
          </CardHeader>

          <CardContent className="flex flex-1 flex-col justify-between gap-6 pt-6">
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
                  required
                  value={admEmail}
                  onChange={(e) => setAdmEmail(e.target.value)}
                  placeholder="Enter municipal officer email"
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
                    required
                    value={admPassword}
                    onChange={(e) => setAdmPassword(e.target.value)}
                    placeholder="Enter officer password"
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

            <div className="flex items-start gap-2.5 rounded-xl border border-blue-800/60 bg-[#0b1f3a]/80 p-4 text-xs text-blue-200/90">
              <Building2
                className="mt-0.5 h-4 w-4 shrink-0 text-sky-400"
                aria-hidden="true"
              />
              <span>
                Administrator accounts cannot be created via public
                registration. Officers are provisioned via the secure server-side
                CLI (`python init_admin.py`) and verified by FastAPI JWT role
                dependencies.
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
