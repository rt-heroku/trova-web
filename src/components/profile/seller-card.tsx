"use client";

import { CalendarDays, Package, MessageCircle, UserPlus, UserCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { AvatarDisplay } from "@/components/profile/avatar-display";
import { TrustBadge } from "@/components/profile/trust-badge";

interface SellerCardProps {
  seller: {
    id: string;
    name: string;
    username: string;
    avatarUrl?: string | null;
    trustScore: number;
    isPremium?: boolean;
    joinDate: string;
    listingCount: number;
  };
  isFriend?: boolean;
  onAddFriend?: () => void;
  onMessage?: () => void;
  className?: string;
}

export function SellerCard({
  seller,
  isFriend = false,
  onAddFriend,
  onMessage,
  className,
}: SellerCardProps) {
  const joinYear = new Date(seller.joinDate).getFullYear();

  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-card p-4 shadow-sm",
        className
      )}
    >
      {/* Seller Info */}
      <div className="flex items-center gap-3">
        <AvatarDisplay
          src={seller.avatarUrl}
          name={seller.name}
          size="lg"
          isPremium={seller.isPremium}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate font-semibold text-foreground">
              {seller.name}
            </p>
            <TrustBadge score={seller.trustScore} size="sm" />
          </div>
          <p className="text-sm text-muted-foreground">@{seller.username}</p>
          <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3" />
              Joined {joinYear}
            </span>
            <span className="inline-flex items-center gap-1">
              <Package className="size-3" />
              {seller.listingCount} listings
            </span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-4 flex gap-2">
        <Button
          variant="outline"
          onClick={onAddFriend}
          className="flex-1 gap-2 rounded-xl"
          disabled={isFriend}
        >
          {isFriend ? (
            <>
              <UserCheck className="size-4" />
              Friends
            </>
          ) : (
            <>
              <UserPlus className="size-4" />
              Add Friend
            </>
          )}
        </Button>
        <Button
          onClick={onMessage}
          className="flex-1 gap-2 rounded-xl bg-trova-gold text-white hover:bg-trova-gold-dark"
        >
          <MessageCircle className="size-4" />
          Message Seller
        </Button>
      </div>
    </div>
  );
}
