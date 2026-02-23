"use client";

import { Clock, CheckCircle2, XCircle, ArrowLeftRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { AvatarDisplay } from "@/components/profile/avatar-display";
import { PriceTag } from "@/components/shared/price-tag";

type OfferStatus = "pending" | "accepted" | "declined" | "countered" | "expired";

interface OfferUser {
  name: string;
  username: string;
  avatarUrl?: string | null;
}

interface OfferCardProps {
  offeredPrice: number;
  currency?: string;
  buyer: OfferUser;
  seller: OfferUser;
  status: OfferStatus;
  createdAt: string;
  isSeller?: boolean;
  onAccept?: () => void;
  onDecline?: () => void;
  onCounter?: () => void;
  className?: string;
}

const statusConfig: Record<OfferStatus, { label: string; icon: typeof Clock; color: string }> = {
  pending: { label: "Pending", icon: Clock, color: "bg-trova-warning/10 text-trova-warning" },
  accepted: { label: "Accepted", icon: CheckCircle2, color: "bg-trova-success/10 text-trova-success" },
  declined: { label: "Declined", icon: XCircle, color: "bg-trova-error/10 text-trova-error" },
  countered: { label: "Countered", icon: ArrowLeftRight, color: "bg-trova-blue/10 text-trova-blue" },
  expired: { label: "Expired", icon: Clock, color: "bg-muted text-muted-foreground" },
};

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function OfferCard({
  offeredPrice,
  currency,
  buyer,
  seller,
  status,
  createdAt,
  isSeller = false,
  onAccept,
  onDecline,
  onCounter,
  className,
}: OfferCardProps) {
  const statusInfo = statusConfig[status];
  const StatusIcon = statusInfo.icon;
  const otherParty = isSeller ? buyer : seller;
  const role = isSeller ? "Buyer" : "Seller";

  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-card p-4 shadow-sm",
        className
      )}
    >
      {/* Price */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-muted-foreground">
            Offered Price
          </p>
          <PriceTag price={offeredPrice} currency={currency} size="lg" />
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
            statusInfo.color
          )}
        >
          <StatusIcon className="size-3" />
          {statusInfo.label}
        </span>
      </div>

      {/* Other party */}
      <div className="mt-3 flex items-center gap-2">
        <AvatarDisplay
          src={otherParty.avatarUrl}
          name={otherParty.name}
          size="xs"
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">
            {otherParty.name}
          </p>
          <p className="text-xs text-muted-foreground">{role}</p>
        </div>
      </div>

      {/* Timestamp */}
      <p className="mt-2 text-xs text-muted-foreground">
        {formatDate(createdAt)}
      </p>

      {/* Actions (for seller when pending) */}
      {isSeller && status === "pending" && (
        <div className="mt-3 flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onDecline}
            className="flex-1 rounded-xl text-trova-error hover:bg-trova-error/10"
          >
            Decline
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onCounter}
            className="flex-1 rounded-xl"
          >
            Counter
          </Button>
          <Button
            size="sm"
            onClick={onAccept}
            className="flex-1 rounded-xl bg-trova-gold text-white hover:bg-trova-gold-dark"
          >
            Accept
          </Button>
        </div>
      )}
    </div>
  );
}

export type { OfferStatus };
