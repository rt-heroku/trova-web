"use client";

import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollText, User, MessageSquare, Package } from "lucide-react";
import { cn } from "@/lib/utils";

interface AuditEntry {
  id: string;
  targetType: string;
  targetId: string;
  action: string;
  reason: string | null;
  createdAt: string;
  admin: { id: string; username: string };
}

const TARGET_ICONS: Record<string, typeof User> = {
  USER: User,
  MESSAGE: MessageSquare,
  PRODUCT: Package,
};

const FILTER_OPTIONS = ["ALL", "USER", "MESSAGE", "PRODUCT"] as const;

export default function AuditPage() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<string>("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    async function fetchAudit() {
      setIsLoading(true);
      try {
        const params = new URLSearchParams({ page: String(page), limit: "20" });
        if (filter !== "ALL") params.set("targetType", filter);
        const res = await fetch(`/api/admin/audit?${params}`);
        const data = await res.json();
        if (data.success) {
          setEntries(data.data.items ?? []);
          setTotalPages(data.data.pagination?.totalPages ?? 1);
        }
      } catch { /* ignore */ } finally {
        setIsLoading(false);
      }
    }
    fetchAudit();
  }, [filter, page]);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-playfair text-2xl font-bold text-trova-charcoal dark:text-trova-white">
          Audit Log
        </h1>
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap gap-2">
        {FILTER_OPTIONS.map((opt) => (
          <Button
            key={opt}
            variant="outline"
            size="sm"
            className={cn(
              "rounded-lg text-xs",
              filter === opt && "border-trova-gold bg-trova-gold/10 text-trova-gold"
            )}
            onClick={() => { setFilter(opt); setPage(1); }}
          >
            {opt === "ALL" ? "All" : opt.charAt(0) + opt.slice(1).toLowerCase()}
          </Button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl" />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title="No audit entries"
          description="No moderation actions have been recorded yet."
        />
      ) : (
        <>
          <div className="divide-y divide-trova-sand/10 overflow-hidden rounded-2xl border border-trova-sand/20 dark:divide-trova-slate/10 dark:border-trova-slate/20">
            {entries.map((entry) => {
              const Icon = TARGET_ICONS[entry.targetType] ?? ScrollText;
              return (
                <div key={entry.id} className="flex items-start gap-3 px-4 py-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-trova-sand/20 text-trova-warm-gray dark:bg-trova-slate/20">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-trova-charcoal dark:text-trova-white">
                      <span className="font-medium">@{entry.admin.username}</span>{" "}
                      performed <Badge variant="outline" className="mx-1 text-xs">{entry.action}</Badge>{" "}
                      on <span className="text-trova-warm-gray">{entry.targetType.toLowerCase()}</span>
                    </p>
                    {entry.reason && (
                      <p className="mt-0.5 text-xs text-trova-warm-gray">
                        Reason: {entry.reason}
                      </p>
                    )}
                    <p className="mt-0.5 text-[10px] text-trova-warm-gray/70">
                      {new Date(entry.createdAt).toLocaleString()} &middot; Target: {entry.targetId.slice(0, 8)}...
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="rounded-lg"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <span className="text-sm text-trova-warm-gray">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                className="rounded-lg"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
