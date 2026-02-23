"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Ticket, Plus, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface InviteCode {
  id: string;
  code: string;
  usedBy: { username: string } | null;
  usedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export default function InvitesPage() {
  const [invites, setInvites] = useState<InviteCode[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [generateCount, setGenerateCount] = useState("5");
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    fetchInvites();
  }, []);

  async function fetchInvites() {
    try {
      const res = await fetch("/api/admin/invites");
      const data = await res.json();
      if (data.success) {
        setInvites(data.data.invites ?? data.data ?? []);
      }
    } catch { /* ignore */ } finally {
      setIsLoading(false);
    }
  }

  async function generateCodes() {
    setIsGenerating(true);
    try {
      const res = await fetch("/api/admin/invites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ count: Number(generateCount) || 5 }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`Generated ${data.data.codes?.length ?? generateCount} invite codes`);
        fetchInvites();
      }
    } catch {
      toast.error("Failed to generate codes");
    } finally {
      setIsGenerating(false);
    }
  }

  const copyCode = async (code: string) => {
    await navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast.success("Code copied!");
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const availableCodes = invites.filter((i) => !i.usedBy && (!i.expiresAt || new Date(i.expiresAt) > new Date()));
  const usedCodes = invites.filter((i) => i.usedBy);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-playfair text-2xl font-bold text-trova-charcoal dark:text-trova-white">
          Invite Codes
        </h1>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            min="1"
            max="50"
            value={generateCount}
            onChange={(e) => setGenerateCount(e.target.value)}
            className="h-9 w-16 rounded-lg text-center"
          />
          <Button
            onClick={generateCodes}
            disabled={isGenerating}
            className="rounded-lg bg-trova-gold text-white hover:bg-trova-gold-dark"
            size="sm"
          >
            <Plus className="mr-1 h-3.5 w-3.5" />
            Generate
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Available codes */}
          {availableCodes.length > 0 && (
            <div>
              <h2 className="mb-3 text-sm font-semibold text-trova-charcoal dark:text-trova-cream">
                Available ({availableCodes.length})
              </h2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                {availableCodes.map((invite) => (
                  <button
                    key={invite.id}
                    onClick={() => copyCode(invite.code)}
                    className="flex items-center justify-between rounded-xl border border-trova-sand/30 bg-trova-cream/30 px-3 py-2.5 text-left transition-colors hover:border-trova-gold/50 dark:border-trova-slate/30 dark:bg-trova-slate/20"
                  >
                    <span className="font-mono text-sm font-medium tracking-wider text-trova-charcoal dark:text-trova-cream">
                      {invite.code}
                    </span>
                    {copiedCode === invite.code ? (
                      <Check className="h-4 w-4 text-trova-success" />
                    ) : (
                      <Copy className="h-4 w-4 text-trova-warm-gray" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Used codes */}
          {usedCodes.length > 0 && (
            <div>
              <h2 className="mb-3 text-sm font-semibold text-trova-charcoal dark:text-trova-cream">
                Used ({usedCodes.length})
              </h2>
              <div className="divide-y divide-trova-sand/10 overflow-hidden rounded-xl border border-trova-sand/20 dark:divide-trova-slate/10 dark:border-trova-slate/20">
                {usedCodes.map((invite) => (
                  <div key={invite.id} className="flex items-center justify-between px-3 py-2.5">
                    <span className="font-mono text-sm text-trova-warm-gray line-through">
                      {invite.code}
                    </span>
                    <div className="text-right">
                      <p className="text-xs text-trova-charcoal dark:text-trova-cream">
                        @{invite.usedBy?.username}
                      </p>
                      <p className="text-[10px] text-trova-warm-gray">
                        {invite.usedAt ? new Date(invite.usedAt).toLocaleDateString() : ""}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
