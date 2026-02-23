"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2, CheckCircle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        "Must contain uppercase, lowercase, and a number"
      ),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

type ResetPasswordForm = z.infer<typeof resetPasswordSchema>;

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isReset, setIsReset] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordForm>({
    resolver: zodResolver(resetPasswordSchema),
  });

  if (!token) {
    return (
      <div className="text-center">
        <h2 className="font-playfair text-2xl font-semibold text-trova-charcoal dark:text-trova-white">
          Invalid Link
        </h2>
        <p className="mt-2 text-sm text-trova-warm-gray">
          This password reset link is invalid or has expired.
        </p>
        <Link
          href="/forgot-password"
          className="mt-4 inline-block text-sm font-medium text-trova-gold hover:text-trova-gold-dark"
        >
          Request a new reset link
        </Link>
      </div>
    );
  }

  async function onSubmit(data: ResetPasswordForm) {
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password: data.password }),
      });

      const result = await res.json();
      if (!res.ok || !result.success) {
        throw new Error(result.error?.message ?? "Failed to reset password");
      }

      setIsReset(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsLoading(false);
    }
  }

  if (isReset) {
    return (
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-trova-success/10">
          <CheckCircle className="h-6 w-6 text-trova-success" />
        </div>
        <h2 className="font-playfair text-2xl font-semibold text-trova-charcoal dark:text-trova-white">
          Password Reset
        </h2>
        <p className="mt-2 text-sm text-trova-warm-gray">
          Your password has been successfully reset.
        </p>
        <Link
          href="/login"
          className="mt-4 inline-block rounded-xl bg-trova-gold px-6 py-2.5 text-sm font-semibold text-white hover:bg-trova-gold-dark"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="mb-6 text-center">
        <h2 className="font-playfair text-2xl font-semibold text-trova-charcoal dark:text-trova-white">
          Reset Password
        </h2>
        <p className="mt-1 text-sm text-trova-warm-gray">
          Choose a new password for your account
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="password" className="text-trova-charcoal dark:text-trova-cream">
            New Password
          </Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter new password"
              disabled={isLoading}
              className="h-11 rounded-xl border-trova-sand/50 bg-trova-cream/50 pr-10 placeholder:text-trova-warm-gray/50 focus-visible:ring-trova-gold dark:border-trova-slate/50 dark:bg-trova-slate/30"
              {...register("password")}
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
          {errors.password && (
            <p className="text-xs text-trova-error">{errors.password.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmPassword" className="text-trova-charcoal dark:text-trova-cream">
            Confirm Password
          </Label>
          <Input
            id="confirmPassword"
            type={showPassword ? "text" : "password"}
            placeholder="Confirm new password"
            disabled={isLoading}
            className="h-11 rounded-xl border-trova-sand/50 bg-trova-cream/50 placeholder:text-trova-warm-gray/50 focus-visible:ring-trova-gold dark:border-trova-slate/50 dark:bg-trova-slate/30"
            {...register("confirmPassword")}
          />
          {errors.confirmPassword && (
            <p className="text-xs text-trova-error">{errors.confirmPassword.message}</p>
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
              Resetting...
            </>
          ) : (
            "Reset Password"
          )}
        </Button>
      </form>

      <div className="mt-6 text-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-1 text-sm font-medium text-trova-gold hover:text-trova-gold-dark"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to sign in
        </Link>
      </div>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-trova-gold" /></div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
