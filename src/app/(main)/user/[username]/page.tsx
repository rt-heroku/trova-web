"use client";

import { useState, useEffect } from "react";
import { useParams, notFound } from "next/navigation";
import { UserPlus, UserCheck, UserX, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AvatarDisplay } from "@/components/profile/avatar-display";
import { TrustBadge } from "@/components/profile/trust-badge";
import { FeedCard } from "@/components/feed/feed-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Package } from "lucide-react";
import { toast } from "sonner";

interface PublicProfile {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  bio: string | null;
  trustScore: number;
  createdAt: string;
  _count: { products: number; friendshipsA: number; friendshipsB: number };
  isFriend: boolean;
  friendRequestStatus: "none" | "pending_sent" | "pending_received" | "friends";
  recentProducts: any[];
}

export default function UserProfilePage() {
  const params = useParams();
  const username = params.username as string;
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [friendAction, setFriendAction] = useState<string | null>(null);

  useEffect(() => {
    async function fetchProfile() {
      try {
        const res = await fetch(`/api/users/${username}`);
        const data = await res.json();
        if (data.success) {
          setProfile(data.data);
        }
      } catch { /* ignore */ } finally {
        setIsLoading(false);
      }
    }
    fetchProfile();
  }, [username]);

  const sendFriendRequest = async () => {
    if (!profile) return;
    setFriendAction("sending");
    try {
      const res = await fetch("/api/friends/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receiverId: profile.id }),
      });
      const data = await res.json();
      if (data.success) {
        setProfile((p) => p ? { ...p, friendRequestStatus: "pending_sent" } : null);
        toast.success("Friend request sent!");
      } else {
        toast.error(data.error?.message ?? "Failed to send request");
      }
    } catch {
      toast.error("Something went wrong");
    } finally {
      setFriendAction(null);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-lg px-4 py-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-20 w-20 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-40 rounded" />
            <Skeleton className="h-4 w-24 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!profile) return notFound();

  const friendCount = (profile._count?.friendshipsA ?? 0) + (profile._count?.friendshipsB ?? 0);

  return (
    <div className="mx-auto max-w-lg">
      <div className="px-4 py-6">
        {/* Profile Header */}
        <div className="flex items-start gap-4">
          <AvatarDisplay
            src={profile.avatarUrl}
            name={profile.displayName ?? profile.username}
            size="xl"
          />
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h1 className="font-playfair text-xl font-bold text-trova-charcoal dark:text-trova-white">
                @{profile.username}
              </h1>
              <TrustBadge score={profile.trustScore} size="sm" />
            </div>
            {profile.isFriend && profile.displayName && (
              <p className="text-sm text-trova-warm-gray">{profile.displayName}</p>
            )}
            <p className="mt-1 text-xs text-trova-warm-gray">
              Joined {new Date(profile.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
            </p>
          </div>
        </div>

        {profile.bio && (
          <p className="mt-3 text-sm text-trova-warm-gray">{profile.bio}</p>
        )}

        {/* Stats */}
        <div className="mt-4 flex gap-6">
          <div className="text-center">
            <p className="text-lg font-semibold text-trova-charcoal dark:text-trova-white">
              {profile._count?.products ?? 0}
            </p>
            <p className="text-xs text-trova-warm-gray">Listings</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-semibold text-trova-charcoal dark:text-trova-white">
              {friendCount}
            </p>
            <p className="text-xs text-trova-warm-gray">Friends</p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="mt-4 flex gap-2">
          {profile.friendRequestStatus === "friends" ? (
            <Button variant="outline" className="flex-1 rounded-xl" disabled>
              <UserCheck className="mr-2 h-4 w-4 text-trova-success" />
              Friends
            </Button>
          ) : profile.friendRequestStatus === "pending_sent" ? (
            <Button variant="outline" className="flex-1 rounded-xl" disabled>
              <UserX className="mr-2 h-4 w-4" />
              Request Sent
            </Button>
          ) : (
            <Button
              onClick={sendFriendRequest}
              variant="outline"
              className="flex-1 rounded-xl"
              disabled={friendAction === "sending"}
            >
              <UserPlus className="mr-2 h-4 w-4" />
              Add Friend
            </Button>
          )}
        </div>
      </div>

      {/* User's listings */}
      <div className="border-t border-trova-sand/20 dark:border-trova-slate/20">
        <h2 className="px-4 py-3 text-sm font-semibold text-trova-charcoal dark:text-trova-cream">
          Listings
        </h2>
        {profile.recentProducts?.length > 0 ? (
          <div className="divide-y divide-trova-sand/10 dark:divide-trova-slate/10">
            {profile.recentProducts.map((product: any) => (
              <FeedCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="py-12">
            <EmptyState
              icon={Package}
              title="No listings"
              description="This user hasn't posted any listings yet."
            />
          </div>
        )}
      </div>
    </div>
  );
}
