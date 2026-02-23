"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { AvatarDisplay } from "@/components/profile/avatar-display";
import { Loader2, Camera } from "lucide-react";
import { toast } from "sonner";
import Image from "next/image";

const editProfileSchema = z.object({
  displayName: z.string().max(50).optional(),
  bio: z.string().max(500).optional(),
  location: z.string().max(100).optional(),
});

type EditProfileForm = z.infer<typeof editProfileSchema>;

interface UserProfile {
  username: string;
  displayName: string | null;
  bio: string | null;
  location: string | null;
  avatarUrl: string | null;
}

export default function EditProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditProfileForm>({
    resolver: zodResolver(editProfileSchema),
  });

  useEffect(() => {
    async function fetchProfile() {
      try {
        const res = await fetch("/api/auth/me");
        const data = await res.json();
        if (data.success) {
          const user = data.data;
          setProfile(user);
          reset({
            displayName: user.displayName ?? "",
            bio: user.bio ?? "",
            location: user.location ?? "",
          });
        }
      } catch { /* ignore */ } finally {
        setIsLoading(false);
      }
    }
    fetchProfile();
  }, [reset]);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  async function onSubmit(data: EditProfileForm) {
    setIsSaving(true);
    try {
      let avatarUrl = profile?.avatarUrl;

      if (avatarFile) {
        const formData = new FormData();
        formData.append("file", avatarFile);
        const uploadRes = await fetch("/api/upload", { method: "POST", body: formData });
        const uploadData = await uploadRes.json();
        if (uploadData.success) {
          avatarUrl = uploadData.data.url ?? uploadData.data;
        }
      }

      const res = await fetch("/api/users/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, avatarUrl }),
      });

      const result = await res.json();
      if (result.success) {
        toast.success("Profile updated!");
        router.push("/profile");
      } else {
        toast.error(result.error?.message ?? "Failed to update");
      }
    } catch {
      toast.error("Something went wrong");
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-trova-gold" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6">
      <h1 className="mb-6 font-playfair text-2xl font-bold text-trova-charcoal dark:text-trova-white">
        Edit Profile
      </h1>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Avatar */}
        <div className="flex flex-col items-center gap-3">
          <div className="relative">
            {avatarPreview ? (
              <div className="relative h-24 w-24 overflow-hidden rounded-full border-2 border-trova-gold">
                <Image src={avatarPreview} alt="Avatar preview" fill className="object-cover" />
              </div>
            ) : (
              <AvatarDisplay
                src={profile?.avatarUrl}
                name={profile?.displayName ?? profile?.username ?? ""}
                size="xl"
              />
            )}
            <label className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-trova-gold text-white shadow-md">
              <Camera className="h-4 w-4" />
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarChange}
                className="hidden"
              />
            </label>
          </div>
          <p className="text-xs text-trova-warm-gray">Tap to change photo</p>
        </div>

        {/* Display Name */}
        <div className="space-y-2">
          <Label htmlFor="displayName" className="text-sm font-semibold">Display Name</Label>
          <Input
            id="displayName"
            placeholder="Your display name"
            className="h-11 rounded-xl border-trova-sand/50 focus-visible:ring-trova-gold dark:border-trova-slate/50"
            {...register("displayName")}
          />
        </div>

        {/* Bio */}
        <div className="space-y-2">
          <Label htmlFor="bio" className="text-sm font-semibold">Bio</Label>
          <Textarea
            id="bio"
            placeholder="Tell others about yourself..."
            rows={3}
            className="rounded-xl border-trova-sand/50 focus-visible:ring-trova-gold dark:border-trova-slate/50"
            {...register("bio")}
          />
        </div>

        {/* Location */}
        <div className="space-y-2">
          <Label htmlFor="location" className="text-sm font-semibold">Location</Label>
          <Input
            id="location"
            placeholder="e.g., Mexico City"
            className="h-11 rounded-xl border-trova-sand/50 focus-visible:ring-trova-gold dark:border-trova-slate/50"
            {...register("location")}
          />
        </div>

        {/* Buttons */}
        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            className="flex-1 rounded-xl"
            onClick={() => router.back()}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSaving}
            className="flex-1 rounded-xl bg-trova-gold text-white hover:bg-trova-gold-dark"
          >
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
