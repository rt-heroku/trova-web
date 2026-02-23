"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Shield, Check, X, Eye, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface FlaggedItem {
  id: string;
  targetType: string;
  content: string;
  originalContent: string | null;
  flagReason: string | null;
  createdAt: string;
  user: { username: string };
}

export default function ModerationPage() {
  const [items, setItems] = useState<FlaggedItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchQueue() {
      try {
        const res = await fetch("/api/admin/moderation");
        const data = await res.json();
        if (data.success) {
          setItems(data.data.items ?? data.data ?? []);
        }
      } catch { /* ignore */ } finally {
        setIsLoading(false);
      }
    }
    fetchQueue();
  }, []);

  const handleAction = async (itemId: string, action: string) => {
    try {
      const res = await fetch("/api/admin/moderation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType: "MESSAGE",
          targetId: itemId,
          action,
          reason: `Admin ${action}`,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setItems((prev) => prev.filter((i) => i.id !== itemId));
        toast.success(`Item ${action === "approve" ? "approved" : "removed"}`);
      }
    } catch {
      toast.error("Action failed");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h1 className="font-playfair text-2xl font-bold">Moderation Queue</h1>
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-32 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-playfair text-2xl font-bold text-trova-charcoal dark:text-trova-white">
          Moderation Queue
        </h1>
        <Badge variant="secondary" className="rounded-lg">
          {items.length} items
        </Badge>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Shield}
          title="Queue is clear"
          description="No flagged content to review."
        />
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <Card key={item.id} className="rounded-2xl border-trova-warning/20">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-trova-warning" />
                    <CardTitle className="text-sm">
                      @{item.user.username} — {item.targetType}
                    </CardTitle>
                  </div>
                  <span className="text-xs text-trova-warm-gray">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {item.flagReason && (
                  <Badge variant="outline" className="text-xs text-trova-warning">
                    {item.flagReason}
                  </Badge>
                )}

                <div className="rounded-lg bg-trova-cream/50 p-3 text-sm dark:bg-trova-slate/30">
                  <p className="font-medium">Displayed content:</p>
                  <p className="text-trova-warm-gray">{item.content}</p>
                </div>

                {item.originalContent && item.originalContent !== item.content && (
                  <div className="rounded-lg bg-trova-error/5 p-3 text-sm">
                    <p className="font-medium text-trova-error">Original (redacted):</p>
                    <p className="text-trova-warm-gray">{item.originalContent}</p>
                  </div>
                )}

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-lg border-trova-success/50 text-trova-success"
                    onClick={() => handleAction(item.id, "approve")}
                  >
                    <Check className="mr-1 h-3.5 w-3.5" />
                    Approve
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-lg border-trova-error/50 text-trova-error"
                    onClick={() => handleAction(item.id, "remove")}
                  >
                    <X className="mr-1 h-3.5 w-3.5" />
                    Remove
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
