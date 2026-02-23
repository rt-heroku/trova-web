"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2, ShieldCheck, ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

// Step 1: Invite code validation
const inviteSchema = z.object({
  inviteCode: z
    .string()
    .length(8, "Invite code must be exactly 8 characters")
    .regex(/^[A-Za-z0-9]+$/, "Invite code must be alphanumeric"),
});

// Step 2: Account details
const accountSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(20, "Username must be at most 20 characters")
    .regex(/^[a-zA-Z0-9_]+$/, "Username can only contain letters, numbers, and underscores"),
  displayName: z.string().min(2, "Display name must be at least 2 characters").max(50),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Must contain at least one uppercase letter")
    .regex(/[0-9]/, "Must contain at least one number"),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

// Step 3: Avatar selection
const DEFAULT_AVATARS = [
  { id: "default-1", url: "/avatars/avatar-1.svg", label: "Shield" },
  { id: "default-2", url: "/avatars/avatar-2.svg", label: "Diamond" },
  { id: "default-3", url: "/avatars/avatar-3.svg", label: "Crown" },
  { id: "default-4", url: "/avatars/avatar-4.svg", label: "Star" },
  { id: "default-5", url: "/avatars/avatar-5.svg", label: "Gem" },
  { id: "default-6", url: "/avatars/avatar-6.svg", label: "Heart" },
  { id: "default-7", url: "/avatars/avatar-7.svg", label: "Flame" },
  { id: "default-8", url: "/avatars/avatar-8.svg", label: "Lightning" },
];

type InviteForm = z.infer<typeof inviteSchema>;
type AccountForm = z.infer<typeof accountSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [inviteCode, setInviteCode] = useState("");
  const [accountData, setAccountData] = useState<AccountForm | null>(null);
  const [selectedAvatar, setSelectedAvatar] = useState(DEFAULT_AVATARS[0].url);

  // Step 1 form
  const inviteForm = useForm<InviteForm>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { inviteCode: "" },
  });

  // Step 2 form
  const accountForm = useForm<AccountForm>({
    resolver: zodResolver(accountSchema),
    defaultValues: { email: "", username: "", displayName: "", password: "", confirmPassword: "" },
  });

  async function validateInviteCode(data: InviteForm) {
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/validate-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: data.inviteCode }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? "Invalid invite code");
      }
      setInviteCode(data.inviteCode);
      setStep(2);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invalid invite code");
    } finally {
      setIsLoading(false);
    }
  }

  async function saveAccountDetails(data: AccountForm) {
    setAccountData(data);
    setStep(3);
  }

  async function completeRegistration() {
    if (!accountData) return;
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: accountData.email,
          username: accountData.username,
          displayName: accountData.displayName,
          password: accountData.password,
          inviteCode,
          avatarUrl: selectedAvatar,
          avatarType: selectedAvatar.startsWith("/avatars/") ? "default" : "custom",
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? "Registration failed");
      }

      toast.success("Welcome to Trova! Your account has been created.");
      router.push("/");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
      {/* Progress indicator */}
      <div className="mb-6 flex items-center justify-center gap-2">
        {[1, 2, 3].map((s) => (
          <div
            key={s}
            className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium transition-colors ${
              s === step
                ? "bg-trova-gold text-white"
                : s < step
                  ? "bg-trova-success text-white"
                  : "bg-trova-sand/30 text-trova-warm-gray dark:bg-trova-slate/50"
            }`}
          >
            {s < step ? <Check className="h-4 w-4" /> : s}
          </div>
        ))}
      </div>

      {/* Step 1: Invite Code */}
      {step === 1 && (
        <>
          <div className="mb-6 text-center">
            <ShieldCheck className="mx-auto mb-3 h-10 w-10 text-trova-gold" />
            <h2 className="font-playfair text-2xl font-semibold text-trova-charcoal dark:text-trova-white">
              Enter Your Invite
            </h2>
            <p className="mt-1 text-sm text-trova-warm-gray">
              Trova is invitation-only. Enter the code you received.
            </p>
          </div>

          <form onSubmit={inviteForm.handleSubmit(validateInviteCode)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="inviteCode" className="text-trova-charcoal dark:text-trova-cream">
                Invite Code
              </Label>
              <Input
                id="inviteCode"
                placeholder="ABCD1234"
                maxLength={8}
                autoComplete="off"
                disabled={isLoading}
                className="h-12 rounded-xl border-trova-sand/50 bg-trova-cream/50 text-center font-mono text-lg tracking-[0.3em] uppercase placeholder:text-trova-warm-gray/50 placeholder:tracking-[0.3em] focus-visible:ring-trova-gold dark:border-trova-slate/50 dark:bg-trova-slate/30"
                {...inviteForm.register("inviteCode")}
              />
              {inviteForm.formState.errors.inviteCode && (
                <p className="text-xs text-trova-error">
                  {inviteForm.formState.errors.inviteCode.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="h-11 w-full rounded-xl bg-trova-gold text-white hover:bg-trova-gold-dark"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Validating...
                </>
              ) : (
                <>
                  Continue
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>
          </form>
        </>
      )}

      {/* Step 2: Account Details */}
      {step === 2 && (
        <>
          <div className="mb-6 text-center">
            <h2 className="font-playfair text-2xl font-semibold text-trova-charcoal dark:text-trova-white">
              Create Your Account
            </h2>
            <p className="mt-1 text-sm text-trova-warm-gray">
              Your @username is your public identity. Display name is visible only to friends.
            </p>
          </div>

          <form onSubmit={accountForm.handleSubmit(saveAccountDetails)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-trova-charcoal dark:text-trova-cream">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                disabled={isLoading}
                className="h-11 rounded-xl border-trova-sand/50 bg-trova-cream/50 placeholder:text-trova-warm-gray/50 focus-visible:ring-trova-gold dark:border-trova-slate/50 dark:bg-trova-slate/30"
                {...accountForm.register("email")}
              />
              {accountForm.formState.errors.email && (
                <p className="text-xs text-trova-error">
                  {accountForm.formState.errors.email.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="username" className="text-trova-charcoal dark:text-trova-cream">
                  @Username
                </Label>
                <Input
                  id="username"
                  placeholder="username"
                  autoComplete="username"
                  disabled={isLoading}
                  className="h-11 rounded-xl border-trova-sand/50 bg-trova-cream/50 placeholder:text-trova-warm-gray/50 focus-visible:ring-trova-gold dark:border-trova-slate/50 dark:bg-trova-slate/30"
                  {...accountForm.register("username")}
                />
                {accountForm.formState.errors.username && (
                  <p className="text-xs text-trova-error">
                    {accountForm.formState.errors.username.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="displayName" className="text-trova-charcoal dark:text-trova-cream">
                  Display Name
                </Label>
                <Input
                  id="displayName"
                  placeholder="Your Name"
                  autoComplete="name"
                  disabled={isLoading}
                  className="h-11 rounded-xl border-trova-sand/50 bg-trova-cream/50 placeholder:text-trova-warm-gray/50 focus-visible:ring-trova-gold dark:border-trova-slate/50 dark:bg-trova-slate/30"
                  {...accountForm.register("displayName")}
                />
                {accountForm.formState.errors.displayName && (
                  <p className="text-xs text-trova-error">
                    {accountForm.formState.errors.displayName.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-trova-charcoal dark:text-trova-cream">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Min 8 chars, 1 uppercase, 1 number"
                  autoComplete="new-password"
                  disabled={isLoading}
                  className="h-11 rounded-xl border-trova-sand/50 bg-trova-cream/50 pr-10 placeholder:text-trova-warm-gray/50 focus-visible:ring-trova-gold dark:border-trova-slate/50 dark:bg-trova-slate/30"
                  {...accountForm.register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-trova-warm-gray hover:text-trova-charcoal dark:hover:text-trova-cream"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {accountForm.formState.errors.password && (
                <p className="text-xs text-trova-error">
                  {accountForm.formState.errors.password.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-trova-charcoal dark:text-trova-cream">
                Confirm Password
              </Label>
              <Input
                id="confirmPassword"
                type={showPassword ? "text" : "password"}
                placeholder="Confirm your password"
                autoComplete="new-password"
                disabled={isLoading}
                className="h-11 rounded-xl border-trova-sand/50 bg-trova-cream/50 placeholder:text-trova-warm-gray/50 focus-visible:ring-trova-gold dark:border-trova-slate/50 dark:bg-trova-slate/30"
                {...accountForm.register("confirmPassword")}
              />
              {accountForm.formState.errors.confirmPassword && (
                <p className="text-xs text-trova-error">
                  {accountForm.formState.errors.confirmPassword.message}
                </p>
              )}
            </div>

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep(1)}
                className="h-11 rounded-xl border-trova-sand/50 dark:border-trova-slate/50"
              >
                <ArrowLeft className="mr-1 h-4 w-4" />
                Back
              </Button>
              <Button
                type="submit"
                disabled={isLoading}
                className="h-11 flex-1 rounded-xl bg-trova-gold text-white hover:bg-trova-gold-dark"
              >
                Continue
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </form>
        </>
      )}

      {/* Step 3: Avatar Selection */}
      {step === 3 && (
        <>
          <div className="mb-6 text-center">
            <h2 className="font-playfair text-2xl font-semibold text-trova-charcoal dark:text-trova-white">
              Choose Your Avatar
            </h2>
            <p className="mt-1 text-sm text-trova-warm-gray">
              Pick a default avatar. You can upload a custom one later.
              <br />
              <span className="text-xs text-trova-warning">
                For your privacy, we recommend not using a personal photo.
              </span>
            </p>
          </div>

          <div className="grid grid-cols-4 gap-3">
            {DEFAULT_AVATARS.map((avatar) => (
              <button
                key={avatar.id}
                type="button"
                onClick={() => setSelectedAvatar(avatar.url)}
                className={`relative flex aspect-square items-center justify-center rounded-2xl border-2 transition-all ${
                  selectedAvatar === avatar.url
                    ? "border-trova-gold bg-trova-gold/10 shadow-md"
                    : "border-trova-sand/30 bg-trova-cream/50 hover:border-trova-gold/50 dark:border-trova-slate/30 dark:bg-trova-slate/30"
                }`}
              >
                {/* Placeholder for default avatars — show initials/icon */}
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-trova-gold/20 to-trova-gold/40 text-sm font-medium text-trova-gold-dark">
                  {avatar.label.charAt(0)}
                </div>
                {selectedAvatar === avatar.url && (
                  <div className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-trova-gold text-white">
                    <Check className="h-3 w-3" />
                  </div>
                )}
              </button>
            ))}
          </div>

          <div className="mt-6 flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStep(2)}
              className="h-11 rounded-xl border-trova-sand/50 dark:border-trova-slate/50"
            >
              <ArrowLeft className="mr-1 h-4 w-4" />
              Back
            </Button>
            <Button
              type="button"
              onClick={completeRegistration}
              disabled={isLoading}
              className="h-11 flex-1 rounded-xl bg-trova-gold text-white hover:bg-trova-gold-dark"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating account...
                </>
              ) : (
                "Complete Registration"
              )}
            </Button>
          </div>
        </>
      )}

      {/* Footer link */}
      <div className="mt-6 text-center">
        <p className="text-sm text-trova-warm-gray">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-trova-gold hover:text-trova-gold-dark"
          >
            Sign in
          </Link>
        </p>
      </div>
    </>
  );
}
