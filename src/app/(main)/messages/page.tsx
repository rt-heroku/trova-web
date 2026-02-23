"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface Thread {
  id: string;
  product: {
    id: string;
    title: string;
    images: { thumbnailUrl: string | null; url: string }[];
  };
  otherUser: {
    id: string;
    username: string;
    avatarUrl: string | null;
  };
  lastMessage: {
    content: string;
    createdAt: string;
    senderId: string;
  } | null;
  unreadCount: number;
  updatedAt: string;
}

export default function MessagesPage() {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchThreads() {
      try {
        const res = await fetch("/api/messages/threads");
        const data = await res.json();
        if (data.success) {
          setThreads(data.data.items ?? data.data.threads ?? []);
        }
      } catch { /* ignore */ } finally {
        setIsLoading(false);
      }
    }
    fetchThreads();
  }, []);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-lg divide-y divide-trova-sand/10 dark:divide-trova-slate/10">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-3">
            <Skeleton className="h-12 w-12 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-32 rounded" />
              <Skeleton className="h-3 w-48 rounded" />
            </div>
            <Skeleton className="h-3 w-12 rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (threads.length === 0) {
    return (
      <div className="px-4 py-20">
        <EmptyState
          icon={MessageCircle}
          title="No messages yet"
          description="Express interest in a listing to start a conversation with the seller."
          actionLabel="Browse Listings"
          actionHref="/"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg">
      <div className="divide-y divide-trova-sand/10 dark:divide-trova-slate/10">
        {threads.map((thread) => {
          const imageUrl = thread.product.images?.[0]?.thumbnailUrl || thread.product.images?.[0]?.url;
          const timeAgo = thread.lastMessage
            ? formatTimeAgo(thread.lastMessage.createdAt)
            : formatTimeAgo(thread.updatedAt);

          return (
            <Link
              key={thread.id}
              href={`/messages/${thread.id}`}
              className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-trova-cream/50 dark:hover:bg-trova-slate/20"
            >
              {/* Product thumbnail */}
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-trova-cream dark:bg-trova-slate">
                {imageUrl && (
                  <Image src={imageUrl} alt={thread.product.title} fill className="object-cover" />
                )}
              </div>

              {/* Thread info */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span className={cn(
                    "truncate text-sm",
                    thread.unreadCount > 0 ? "font-semibold text-trova-charcoal dark:text-trova-white" : "font-medium text-trova-charcoal dark:text-trova-cream"
                  )}>
                    @{thread.otherUser.username}
                  </span>
                  <span className="ml-2 shrink-0 text-xs text-trova-warm-gray">{timeAgo}</span>
                </div>
                <p className="truncate text-xs text-trova-warm-gray">
                  {thread.product.title}
                </p>
                {thread.lastMessage && (
                  <p className={cn(
                    "mt-0.5 truncate text-xs",
                    thread.unreadCount > 0 ? "font-medium text-trova-charcoal dark:text-trova-cream" : "text-trova-warm-gray"
                  )}>
                    {thread.lastMessage.content}
                  </p>
                )}
              </div>

              {/* Unread badge */}
              {thread.unreadCount > 0 && (
                <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-trova-gold text-[10px] font-bold text-white">
                  {thread.unreadCount > 9 ? "9+" : thread.unreadCount}
                </div>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function formatTimeAgo(dateStr: string): string {
  const now = Date.now();
  const date = new Date(dateStr).getTime();
  const diff = now - date;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return `${Math.floor(days / 7)}w`;
}
