"use client";

import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { AvatarDisplay } from "@/components/profile/avatar-display";

interface ThreadCardProps {
  threadId: string;
  productThumbnail?: string | null;
  productTitle?: string;
  otherUser: {
    name: string;
    username: string;
    avatarUrl?: string | null;
  };
  lastMessage: string;
  timestamp: string;
  isUnread?: boolean;
  className?: string;
}

function formatTimestamp(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) {
    return date.toLocaleDateString([], { weekday: "short" });
  }
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

export function ThreadCard({
  threadId,
  productThumbnail,
  productTitle,
  otherUser,
  lastMessage,
  timestamp,
  isUnread = false,
  className,
}: ThreadCardProps) {
  return (
    <Link
      href={`/messages/${threadId}`}
      className={cn(
        "flex items-center gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-muted/60",
        isUnread && "bg-trova-gold/5",
        className
      )}
    >
      {/* Product thumbnail */}
      {productThumbnail && (
        <div className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-muted">
          <Image
            src={productThumbnail}
            alt={productTitle ?? "Product"}
            fill
            className="object-cover"
            sizes="40px"
          />
        </div>
      )}

      {/* Avatar */}
      <AvatarDisplay
        src={otherUser.avatarUrl}
        name={otherUser.name}
        size="sm"
      />

      {/* Content */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p
            className={cn(
              "truncate text-sm",
              isUnread ? "font-semibold text-foreground" : "font-medium text-foreground"
            )}
          >
            {otherUser.name}
          </p>
          <span className="shrink-0 text-xs text-muted-foreground">
            {formatTimestamp(timestamp)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <p
            className={cn(
              "truncate text-sm",
              isUnread ? "font-medium text-foreground" : "text-muted-foreground"
            )}
          >
            {lastMessage}
          </p>
          {isUnread && (
            <span className="size-2 shrink-0 rounded-full bg-trova-gold" />
          )}
        </div>
      </div>
    </Link>
  );
}
