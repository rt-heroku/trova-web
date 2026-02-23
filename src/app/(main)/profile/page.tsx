"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Settings, Edit3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AvatarDisplay } from "@/components/profile/avatar-display";
import { TrustBadge } from "@/components/profile/trust-badge";
import { FeedCard } from "@/components/feed/feed-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Package, Bookmark, ShoppingCart } from "lucide-react";

interface UserProfile {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  bio: string | null;
  trustScore: number;
  createdAt: string;
  _count: { products: number; friendshipsA: number; friendshipsB: number };
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [bookmarks, setBookmarks] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("listings");

  useEffect(() => {
    async function fetchProfile() {
      try {
        const res = await fetch("/api/auth/me");
        const data = await res.json();
        if (data.success) {
          setProfile(data.data);
        }
      } catch { /* ignore */ } finally {
        setIsLoading(false);
      }
    }
    fetchProfile();
  }, []);

  if (isLoading || !profile) {
    return <ProfileSkeleton />;
  }

  const friendCount = (profile._count?.friendshipsA ?? 0) + (profile._count?.friendshipsB ?? 0);
  const joinDate = new Date(profile.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" });

  return (
    <div className="mx-auto max-w-lg">
      {/* Profile Header */}
      <div className="px-4 py-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <AvatarDisplay
              src={profile.avatarUrl}
              name={profile.displayName ?? profile.username}
              size="xl"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-playfair text-xl font-bold text-trova-charcoal dark:text-trova-white">
                  @{profile.username}
                </h1>
                <TrustBadge score={profile.trustScore} size="sm" />
              </div>
              {profile.displayName && (
                <p className="text-sm text-trova-warm-gray">{profile.displayName}</p>
              )}
              <p className="mt-1 text-xs text-trova-warm-gray">Joined {joinDate}</p>
            </div>
          </div>

          <div className="flex gap-1.5">
            <Link href="/profile/edit">
              <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg border-trova-sand/50 dark:border-trova-slate/50">
                <Edit3 className="h-3.5 w-3.5" />
              </Button>
            </Link>
            <Link href="/profile/settings">
              <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg border-trova-sand/50 dark:border-trova-slate/50">
                <Settings className="h-3.5 w-3.5" />
              </Button>
            </Link>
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
          <div className="text-center">
            <p className="text-lg font-semibold text-trova-charcoal dark:text-trova-white">
              {Math.round(profile.trustScore)}
            </p>
            <p className="text-xs text-trova-warm-gray">Trust</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="w-full rounded-none border-b border-trova-sand/20 bg-transparent p-0 dark:border-trova-slate/20">
          <TabsTrigger
            value="listings"
            className="flex-1 rounded-none border-b-2 border-transparent py-3 text-sm data-[state=active]:border-trova-gold data-[state=active]:text-trova-gold"
          >
            Listings
          </TabsTrigger>
          <TabsTrigger
            value="saved"
            className="flex-1 rounded-none border-b-2 border-transparent py-3 text-sm data-[state=active]:border-trova-gold data-[state=active]:text-trova-gold"
          >
            Saved
          </TabsTrigger>
          <TabsTrigger
            value="transactions"
            className="flex-1 rounded-none border-b-2 border-transparent py-3 text-sm data-[state=active]:border-trova-gold data-[state=active]:text-trova-gold"
          >
            Transactions
          </TabsTrigger>
        </TabsList>

        <TabsContent value="listings" className="mt-0">
          {products.length === 0 ? (
            <div className="py-16">
              <EmptyState
                icon={Package}
                title="No listings yet"
                description="Share your first luxury item with your trusted circle."
                actionLabel="Create Listing"
                actionHref="/create"
              />
            </div>
          ) : (
            <div className="divide-y divide-trova-sand/10 dark:divide-trova-slate/10">
              {products.map((product: any) => (
                <FeedCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="saved" className="mt-0">
          {bookmarks.length === 0 ? (
            <div className="py-16">
              <EmptyState
                icon={Bookmark}
                title="No saved items"
                description="Bookmark items you're interested in to find them later."
                actionLabel="Browse Feed"
                actionHref="/"
              />
            </div>
          ) : (
            <div className="divide-y divide-trova-sand/10 dark:divide-trova-slate/10">
              {bookmarks.map((product: any) => (
                <FeedCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="transactions" className="mt-0">
          <div className="py-16">
            <EmptyState
              icon={ShoppingCart}
              title="No transactions yet"
              description="Your transaction history will appear here."
              actionLabel="Browse Feed"
              actionHref="/"
            />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="mx-auto max-w-lg px-4 py-6">
      <div className="flex items-center gap-4">
        <Skeleton className="h-24 w-24 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-6 w-40 rounded" />
          <Skeleton className="h-4 w-24 rounded" />
          <Skeleton className="h-3 w-32 rounded" />
        </div>
      </div>
      <div className="mt-6 flex gap-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="text-center">
            <Skeleton className="mx-auto h-6 w-10 rounded" />
            <Skeleton className="mx-auto mt-1 h-3 w-14 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
