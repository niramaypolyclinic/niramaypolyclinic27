"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { z } from "zod";
import { AlertCircle, Loader2, Lock, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name."),
    email: z.string().trim().email("Enter a valid email address."),
    phone: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
    password: z.string().min(8, "Password must be at least 8 characters."),
    confirmPassword: z.string(),
    dpdpConsent: z.boolean().refine((v) => v === true, {
      message: "Please accept the Privacy Policy & Terms to register.",
    }),
    whatsappOptIn: z.boolean().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = loginSchema.safeParse({ email, password });
    if (!res.success) {
      const next: Record<string, string> = {};
      for (const issue of res.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      setAuthError(null);
      return;
    }

    setErrors({});
    setAuthError(null);
    setSubmitting(true);

    try {
      const signInResult = await signIn("credentials", {
        email: res.data.email,
        password: res.data.password,
        redirect: false,
      });

      if (!signInResult || signInResult.error) {
        const errorMessage =
          signInResult?.error === "MissingCSRF"
            ? "Security token expired. Please click Sign In again."
            : signInResult?.error === "Configuration"
            ? "Authentication server configuration error."
            : "Invalid email or password, or your account is inactive.";
        setAuthError(errorMessage);
        setSubmitting(false);
        return;
      }

      const sessionRes = await fetch("/api/auth/session", { cache: "no-store" });
      const session = sessionRes.ok ? await sessionRes.json() : null;
      const role = session?.user?.role as string | undefined;
      if (!role) {
        setAuthError("Signed in, but session cookie could not be verified. Please refresh and try again.");
        setSubmitting(false);
        return;
      }

      const rawCallback = new URLSearchParams(window.location.search).get("callbackUrl");
      const safeCallback =
        rawCallback && rawCallback.startsWith("/") && !rawCallback.startsWith("//")
          ? rawCallback
          : null;
      const roleAllowedForCallback =
        safeCallback &&
        ((safeCallback.startsWith("/admin") && (role === "ADMIN" || role === "STAFF")) ||
          (safeCallback.startsWith("/doctor") && (role === "DOCTOR" || role === "ADMIN")) ||
          (safeCallback.startsWith("/patient") && (role === "PATIENT" || role === "ADMIN")) ||
          (!safeCallback.startsWith("/admin") &&
            !safeCallback.startsWith("/doctor") &&
            !safeCallback.startsWith("/patient")));

      const target =
        roleAllowedForCallback && safeCallback
          ? safeCallback
          : role === "ADMIN" || role === "STAFF"
          ? "/admin/dashboard"
          : role === "DOCTOR"
          ? "/doctor/dashboard"
          : "/patient/dashboard";

      toast.success("Signed in successfully.");
      window.location.assign(target);
    } catch {
      setAuthError("Unable to reach authentication server.");
      setSubmitting(false);
    }
  };

  return (
    <Card className="w-full max-w-md border-border bg-white shadow-md">
      <CardHeader className="space-y-1">
        <CardTitle className="flex items-center gap-2 text-2xl font-bold text-clinic-navy">
          <Lock className="h-5 w-5 text-primary" />
          Sign in to Niramay Polyclinic
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Access your patient, doctor, or clinic staff dashboard.
        </p>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="login-email">Email Address</Label>
            <Input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="login-password">Password</Label>
            <PasswordInput
              id="login-password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
            />
            {password !== password.trim() && (
              <p className="text-xs text-amber-600">
                Note: Your password has leading or trailing spaces.
              </p>
            )}
            {errors.password && (
              <p className="text-xs text-destructive">{errors.password}</p>
            )}
          </div>

          {authError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-xs">{authError}</AlertDescription>
            </Alert>
          )}

          <Button type="submit" className="w-full" size="lg" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Signing In...
              </>
            ) : (
              "Sign In"
            )}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="flex flex-col gap-3 border-t border-border/70 pt-4 text-center text-sm text-muted-foreground">
        <div>
          New patient?{" "}
          <Link
            href="/auth/register"
            className="font-semibold text-primary hover:underline"
          >
            Create a Patient Account
          </Link>
        </div>
        <div className="w-full rounded-xl bg-clinic-bg p-3 text-xs">
          <div className="font-semibold text-clinic-navy mb-1.5">
            Portal Shortcuts (Protected by Auth.js once DB is connected):
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Link
              href="/patient/dashboard"
              className="rounded-md border bg-white px-2.5 py-1 font-medium text-primary hover:bg-secondary/50"
            >
              Patient Portal
            </Link>
            <Link
              href="/doctor/dashboard"
              className="rounded-md border bg-white px-2.5 py-1 font-medium text-primary hover:bg-secondary/50"
            >
              Doctor Portal
            </Link>
            <Link
              href="/admin/dashboard"
              className="rounded-md border bg-white px-2.5 py-1 font-medium text-primary hover:bg-secondary/50"
            >
              Admin Portal
            </Link>
          </div>
        </div>
        <Link href="/" className="text-xs hover:text-clinic-navy hover:underline">
          ← Back to Niramay Polyclinic Website
        </Link>
      </CardFooter>
    </Card>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    dpdpConsent: false,
    whatsappOptIn: true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = registerSchema.safeParse(form);
    if (!res.success) {
      const next: Record<string, string> = {};
      for (const issue of res.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      setServerError(null);
      return;
    }

    setErrors({});
    setServerError(null);
    setSubmitting(true);

    try {
      const apiRes = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: res.data.fullName,
          email: res.data.email,
          phone: res.data.phone,
          password: res.data.password,
          dpdpConsent: true,
          whatsappOptIn: res.data.whatsappOptIn ?? true,
        }),
      });
      const data = await apiRes.json();
      if (!apiRes.ok) {
        setServerError(data.error || "Unable to register account.");
        return;
      }

      toast.success("Account created! Please sign in.");
      router.push("/auth/login");
    } catch {
      setServerError("Network error while creating account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="w-full max-w-lg border-border bg-white shadow-md">
      <CardHeader className="space-y-1">
        <CardTitle className="flex items-center gap-2 text-2xl font-bold text-clinic-navy">
          <UserPlus className="h-5 w-5 text-primary" />
          Patient Registration
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Create your Niramay Polyclinic account to manage appointments,
          diagnostics, and pharmacy orders.
        </p>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="reg-name">Full Name *</Label>
            <Input
              id="reg-name"
              value={form.fullName}
              onChange={(e) =>
                setForm((p) => ({ ...p, fullName: e.target.value }))
              }
              placeholder="e.g., Rohan Chatterjee"
            />
            {errors.fullName && (
              <p className="text-xs text-destructive">{errors.fullName}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="reg-email">Email Address *</Label>
              <Input
                id="reg-email"
                type="email"
                value={form.email}
                onChange={(e) =>
                  setForm((p) => ({ ...p, email: e.target.value }))
                }
                placeholder="you@example.com"
              />
              {errors.email && (
                <p className="text-xs text-destructive">{errors.email}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="reg-phone">Mobile Number *</Label>
              <Input
                id="reg-phone"
                value={form.phone}
                onChange={(e) =>
                  setForm((p) => ({ ...p, phone: e.target.value }))
                }
                placeholder="10-digit mobile"
              />
              {errors.phone && (
                <p className="text-xs text-destructive">{errors.phone}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="reg-pass">Password *</Label>
              <PasswordInput
                id="reg-pass"
                autoComplete="new-password"
                value={form.password}
                onChange={(e) =>
                  setForm((p) => ({ ...p, password: e.target.value }))
                }
                placeholder="Min 8 characters"
              />
              {errors.password && (
                <p className="text-xs text-destructive">{errors.password}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="reg-confirm">Confirm Password *</Label>
              <PasswordInput
                id="reg-confirm"
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={(e) =>
                  setForm((p) => ({ ...p, confirmPassword: e.target.value }))
                }
                placeholder="Re-enter password"
              />
              {errors.confirmPassword && (
                <p className="text-xs text-destructive">
                  {errors.confirmPassword}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-3 rounded-xl bg-clinic-bg p-3.5 text-xs">
            <div className="flex items-start gap-2.5">
              <Checkbox
                id="reg-dpdp"
                checked={form.dpdpConsent}
                onCheckedChange={(checked) =>
                  setForm((p) => ({ ...p, dpdpConsent: checked === true }))
                }
              />
              <Label
                htmlFor="reg-dpdp"
                className="font-normal leading-relaxed text-clinic-navy"
              >
                I consent to Niramay Polyclinic processing my contact and booking
                details in accordance with the{" "}
                <Link href="/privacy-policy" className="text-primary underline">
                  Privacy Policy
                </Link>{" "}
                and{" "}
                <Link href="/terms" className="text-primary underline">
                  Terms & Conditions
                </Link>
                .
              </Label>
            </div>
            {errors.dpdpConsent && (
              <p className="text-xs text-destructive">{errors.dpdpConsent}</p>
            )}

            <div className="flex items-start gap-2.5">
              <Checkbox
                id="reg-whatsapp"
                checked={form.whatsappOptIn}
                onCheckedChange={(checked) =>
                  setForm((p) => ({ ...p, whatsappOptIn: checked === true }))
                }
              />
              <Label
                htmlFor="reg-whatsapp"
                className="font-normal leading-relaxed text-muted-foreground"
              >
                Send appointment reminders and COD order updates via WhatsApp.
              </Label>
            </div>
          </div>

          {serverError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-xs">
                {serverError}
              </AlertDescription>
            </Alert>
          )}

          <Button type="submit" className="w-full" size="lg" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating Account...
              </>
            ) : (
              "Create Patient Account"
            )}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="flex flex-col gap-2 border-t border-border/70 pt-4 text-center text-sm text-muted-foreground">
        <div>
          Already registered?{" "}
          <Link
            href="/auth/login"
            className="font-semibold text-primary hover:underline"
          >
            Sign In
          </Link>
        </div>
        <Link href="/" className="text-xs hover:text-clinic-navy hover:underline">
          ← Back to Niramay Polyclinic Website
        </Link>
      </CardFooter>
    </Card>
  );
}
