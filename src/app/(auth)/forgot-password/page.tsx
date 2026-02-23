"use client";

import { useState } from "react";
import Link from "next/link";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, ArrowLeft, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

const forgotPasswordSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

type ForgotPasswordForm = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordForm>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  async function onSubmit(data: ForgotPasswordForm) {
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        throw new Error("Failed to send reset email");
      }

      setIsSent(true);
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  if (isSent) {
    return (
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-trova-success/10">
          <CheckCircle className="h-6 w-6 text-trova-success" />
        </div>
        <h2 className="font-playfair text-2xl font-semibold text-trova-charcoal dark:text-trova-white">
          Check Your Email
        </h2>
        <p className="mt-2 text-sm text-trova-warm-gray">
          If an account exists with that email, we&apos;ve sent a password reset link. Check your inbox and spam folder.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-trova-gold hover:text-trova-gold-dark"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="mb-6 text-center">
        <h2 className="font-playfair text-2xl font-semibold text-trova-charcoal dark:text-trova-white">
          Forgot Password
        </h2>
        <p className="mt-1 text-sm text-trova-warm-gray">
          Enter your email and we&apos;ll send you a reset link
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
            {...register("email")}
          />
          {errors.email && (
            <p className="text-xs text-trova-error">{errors.email.message}</p>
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
              Sending...
            </>
          ) : (
            "Send Reset Link"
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
