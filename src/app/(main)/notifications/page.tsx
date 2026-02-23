"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { Bell, Heart, MessageSquare, UserPlus, ShoppingBag, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatRelativeTime } from "@/lib/utils";
import Link from "next/link";

interface Notification {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

const ICON_MAP: Record<string, typeof Bell> = {
  LIKE: Heart,
  MESSAGE: MessageSquare,
  FRIEND_REQUEST: UserPlus,
  TRANSACTION: ShoppingBag,
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchNotifications() {
      try {
        const res = await fetch("/api/notifications");
        const data = await res.json();
        if (data.success) {
          setNotifications(data.data.items ?? data.data.notifications ?? []);
        }
      } catch { /* ignore */ } finally {
        setIsLoading(false);
      }
    }
    fetchNotifications();
  }, []);

  const markAllRead = async () => {
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAllRead: true }),
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch { /* ignore */ }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  if (isLoading) {
    return (
      <div className="mx-auto max-w-lg px-4 py-6">
        <div className="mb-6 flex items-center justify-between">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-8 w-24" />
        </div>
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-playfair text-2xl font-bold text-trova-charcoal dark:text-trova-white">
          Notifications
        </h1>
        {unreadCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={markAllRead}
            className="text-sm text-trova-gold"
          >
            <Check className="mr-1 h-3.5 w-3.5" />
            Mark all read
          </Button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications"
          description="You're all caught up!"
        />
      ) : (
        <div className="divide-y divide-trova-sand/10 overflow-hidden rounded-2xl border border-trova-sand/20 dark:divide-trova-slate/10 dark:border-trova-slate/20">
          {notifications.map((notif) => {
            const Icon = ICON_MAP[notif.type] ?? Bell;
            const content = (
              <div
                className={cn(
                  "flex items-start gap-3 px-4 py-3 transition-colors",
                  !notif.isRead && "bg-trova-gold/5"
                )}
              >
                <div
                  className={cn(
                    "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                    !notif.isRead
                      ? "bg-trova-gold/10 text-trova-gold"
                      : "bg-trova-sand/20 text-trova-warm-gray dark:bg-trova-slate/20"
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "text-sm",
                      !notif.isRead
                        ? "font-medium text-trova-charcoal dark:text-trova-white"
                        : "text-trova-warm-gray"
                    )}
                  >
                    {notif.title}
                  </p>
                  {notif.body && (
                    <p className="mt-0.5 text-xs text-trova-warm-gray line-clamp-2">
                      {notif.body}
                    </p>
                  )}
                  <p className="mt-1 text-[10px] text-trova-warm-gray/70">
                    {formatRelativeTime(notif.createdAt)}
                  </p>
                </div>
                {!notif.isRead && (
                  <div className="mt-2 h-2 w-2 shrink-0 rounded-full bg-trova-gold" />
                )}
              </div>
            );

            return notif.link ? (
              <Link key={notif.id} href={notif.link} className="block hover:bg-trova-sand/5 dark:hover:bg-trova-slate/5">
                {content}
              </Link>
            ) : (
              <div key={notif.id}>{content}</div>
            );
          })}
        </div>
      )}
    </div>
  );
}
