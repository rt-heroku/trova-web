"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { LogOut, Shield, Bell, Moon, ChevronRight, Eye, EyeOff, Loader2, Lock } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        "Must contain uppercase, lowercase, and a number"
      ),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

type ChangePasswordForm = z.infer<typeof changePasswordSchema>;

export default function SettingsPage() {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPasswordForm,
    formState: { errors: passwordErrors },
  } = useForm<ChangePasswordForm>({
    resolver: zodResolver(changePasswordSchema),
  });

  const onChangePassword = async (data: ChangePasswordForm) => {
    setIsChangingPassword(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: data.currentPassword,
          newPassword: data.newPassword,
          revokeOtherSessions: true,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.message ?? "Failed to change password");
      }

      toast.success("Password changed successfully");
      resetPasswordForm();
      setShowPasswordForm(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to change password");
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/sign-out", { method: "POST" });
      router.push("/login");
    } catch {
      toast.error("Failed to sign out");
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-6">
      <h1 className="mb-6 font-playfair text-2xl font-bold text-trova-charcoal dark:text-trova-white">
        Settings
      </h1>

      <div className="space-y-6">
        {/* Account */}
        <div>
          <h2 className="mb-3 text-sm font-semibold text-trova-warm-gray uppercase tracking-wider">
            Account
          </h2>
          <div className="divide-y divide-trova-sand/10 overflow-hidden rounded-2xl border border-trova-sand/20 dark:divide-trova-slate/10 dark:border-trova-slate/20">
            <Link
              href="/profile/edit"
              className="flex items-center justify-between px-4 py-3 transition-colors hover:bg-trova-sand/5 dark:hover:bg-trova-slate/5"
            >
              <span className="text-sm text-trova-charcoal dark:text-trova-white">Edit Profile</span>
              <ChevronRight className="h-4 w-4 text-trova-warm-gray" />
            </Link>
            <div className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-trova-warm-gray" />
                <span className="text-sm text-trova-charcoal dark:text-trova-white">Privacy</span>
              </div>
              <span className="text-xs text-trova-warm-gray">Invite-only</span>
            </div>
          </div>
        </div>

        {/* Security */}
        <div>
          <h2 className="mb-3 text-sm font-semibold text-trova-warm-gray uppercase tracking-wider">
            Security
          </h2>
          <div className="overflow-hidden rounded-2xl border border-trova-sand/20 dark:border-trova-slate/20">
            {!showPasswordForm ? (
              <button
                onClick={() => setShowPasswordForm(true)}
                className="flex w-full items-center justify-between px-4 py-3 transition-colors hover:bg-trova-sand/5 dark:hover:bg-trova-slate/5"
              >
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-trova-warm-gray" />
                  <span className="text-sm text-trova-charcoal dark:text-trova-white">Change Password</span>
                </div>
                <ChevronRight className="h-4 w-4 text-trova-warm-gray" />
              </button>
            ) : (
              <form onSubmit={handlePasswordSubmit(onChangePassword)} className="space-y-3 p-4">
                <div className="space-y-1.5">
                  <Label htmlFor="currentPassword" className="text-xs font-semibold">Current Password</Label>
                  <div className="relative">
                    <Input
                      id="currentPassword"
                      type={showPasswords ? "text" : "password"}
                      placeholder="Enter current password"
                      className="h-10 rounded-xl border-trova-sand/50 pr-10 text-sm focus-visible:ring-trova-gold dark:border-trova-slate/50"
                      {...registerPassword("currentPassword")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords(!showPasswords)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-trova-warm-gray"
                      tabIndex={-1}
                    >
                      {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  {passwordErrors.currentPassword && (
                    <p className="text-xs text-trova-error">{passwordErrors.currentPassword.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="newPassword" className="text-xs font-semibold">New Password</Label>
                  <Input
                    id="newPassword"
                    type={showPasswords ? "text" : "password"}
                    placeholder="Enter new password"
                    className="h-10 rounded-xl border-trova-sand/50 text-sm focus-visible:ring-trova-gold dark:border-trova-slate/50"
                    {...registerPassword("newPassword")}
                  />
                  {passwordErrors.newPassword && (
                    <p className="text-xs text-trova-error">{passwordErrors.newPassword.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="confirmPassword" className="text-xs font-semibold">Confirm New Password</Label>
                  <Input
                    id="confirmPassword"
                    type={showPasswords ? "text" : "password"}
                    placeholder="Confirm new password"
                    className="h-10 rounded-xl border-trova-sand/50 text-sm focus-visible:ring-trova-gold dark:border-trova-slate/50"
                    {...registerPassword("confirmPassword")}
                  />
                  {passwordErrors.confirmPassword && (
                    <p className="text-xs text-trova-error">{passwordErrors.confirmPassword.message}</p>
                  )}
                </div>

                <div className="flex gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="flex-1 rounded-xl text-xs"
                    onClick={() => { resetPasswordForm(); setShowPasswordForm(false); }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isChangingPassword}
                    className="flex-1 rounded-xl bg-trova-gold text-xs text-white hover:bg-trova-gold-dark"
                  >
                    {isChangingPassword ? (
                      <><Loader2 className="mr-1 h-3 w-3 animate-spin" />Saving...</>
                    ) : (
                      "Update Password"
                    )}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Appearance */}
        <div>
          <h2 className="mb-3 text-sm font-semibold text-trova-warm-gray uppercase tracking-wider">
            Appearance
          </h2>
          <div className="overflow-hidden rounded-2xl border border-trova-sand/20 dark:border-trova-slate/20">
            <div className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center gap-2">
                <Moon className="h-4 w-4 text-trova-warm-gray" />
                <span className="text-sm text-trova-charcoal dark:text-trova-white">Theme</span>
              </div>
              <ThemeToggle />
            </div>
          </div>
        </div>

        {/* Notifications */}
        <div>
          <h2 className="mb-3 text-sm font-semibold text-trova-warm-gray uppercase tracking-wider">
            Notifications
          </h2>
          <div className="divide-y divide-trova-sand/10 overflow-hidden rounded-2xl border border-trova-sand/20 dark:divide-trova-slate/10 dark:border-trova-slate/20">
            <div className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-trova-warm-gray" />
                <span className="text-sm text-trova-charcoal dark:text-trova-white">Push Notifications</span>
              </div>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between px-4 py-3">
              <span className="text-sm text-trova-charcoal dark:text-trova-white">Message Notifications</span>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between px-4 py-3">
              <span className="text-sm text-trova-charcoal dark:text-trova-white">Transaction Updates</span>
              <Switch defaultChecked />
            </div>
          </div>
        </div>

        {/* Sign Out */}
        <Button
          variant="outline"
          className="w-full rounded-xl border-trova-error/30 text-trova-error hover:bg-trova-error/5"
          onClick={handleLogout}
          disabled={isLoggingOut}
        >
          <LogOut className="mr-2 h-4 w-4" />
          {isLoggingOut ? "Signing out..." : "Sign Out"}
        </Button>

        <p className="text-center text-xs text-trova-warm-gray">
          Trova v0.1.0
        </p>
      </div>
    </div>
  );
}
