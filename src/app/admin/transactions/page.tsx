"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowRightLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface AdminTransaction {
  id: string;
  offeredPrice: string;
  agreedPrice: string | null;
  currency: string;
  status: string;
  paymentProofUrl: string | null;
  createdAt: string;
  product: { id: string; title: string };
  buyer: { id: string; username: string };
  seller: { id: string; username: string };
}

const STATUS_OPTIONS = [
  "ALL",
  "OFFER_MADE",
  "OFFER_ACCEPTED",
  "PAYMENT_UPLOADED",
  "PAYMENT_VERIFIED",
  "SHIPPED",
  "DELIVERED",
  "COMPLETED",
  "CANCELLED",
  "DISPUTED",
] as const;

const STATUS_COLORS: Record<string, string> = {
  OFFER_MADE: "bg-trova-blue/10 text-trova-blue",
  OFFER_ACCEPTED: "bg-trova-blue/10 text-trova-blue",
  OFFER_DECLINED: "bg-trova-warm-gray/10 text-trova-warm-gray",
  OFFER_COUNTERED: "bg-trova-gold/10 text-trova-gold",
  PAYMENT_UPLOADED: "bg-trova-warning/10 text-trova-warning",
  PAYMENT_VERIFIED: "bg-trova-success/10 text-trova-success",
  SHIPPED: "bg-trova-blue/10 text-trova-blue",
  DELIVERED: "bg-trova-success/10 text-trova-success",
  COMPLETED: "bg-trova-success/10 text-trova-success",
  CANCELLED: "bg-trova-error/10 text-trova-error",
  DISPUTED: "bg-trova-error/10 text-trova-error",
};

function formatStatus(status: string): string {
  return status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function AdminTransactionsPage() {
  const [transactions, setTransactions] = useState<AdminTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    async function fetchTransactions() {
      setIsLoading(true);
      try {
        const params = new URLSearchParams({ page: String(page), limit: "20" });
        if (statusFilter !== "ALL") params.set("status", statusFilter);
        const res = await fetch(`/api/admin/transactions?${params}`);
        const data = await res.json();
        if (data.success) {
          setTransactions(data.data.items ?? []);
          setTotalPages(data.data.pagination?.totalPages ?? 1);
        }
      } catch { /* ignore */ } finally {
        setIsLoading(false);
      }
    }
    fetchTransactions();
  }, [statusFilter, page]);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-playfair text-2xl font-bold text-trova-charcoal dark:text-trova-white">
          Transactions
        </h1>
      </div>

      {/* Status Filters */}
      <div className="mb-4 flex flex-wrap gap-2">
        {STATUS_OPTIONS.map((opt) => (
          <Button
            key={opt}
            variant="outline"
            size="sm"
            className={cn(
              "rounded-lg text-xs",
              statusFilter === opt && "border-trova-gold bg-trova-gold/10 text-trova-gold"
            )}
            onClick={() => { setStatusFilter(opt); setPage(1); }}
          >
            {opt === "ALL" ? "All" : formatStatus(opt)}
          </Button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      ) : transactions.length === 0 ? (
        <EmptyState
          icon={ArrowRightLeft}
          title="No transactions found"
          description="Try adjusting your filters."
        />
      ) : (
        <>
          <div className="divide-y divide-trova-sand/10 overflow-hidden rounded-2xl border border-trova-sand/20 dark:divide-trova-slate/10 dark:border-trova-slate/20">
            {transactions.map((tx) => {
              const price = tx.agreedPrice ?? tx.offeredPrice;
              return (
                <div key={tx.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/product/${tx.product.id}`}
                        className="truncate text-sm font-medium text-trova-charcoal hover:text-trova-gold dark:text-trova-white"
                      >
                        {tx.product.title}
                      </Link>
                      <Badge className={cn("shrink-0 text-[10px]", STATUS_COLORS[tx.status] ?? "")}>
                        {formatStatus(tx.status)}
                      </Badge>
                    </div>
                    <p className="text-xs text-trova-warm-gray">
                      @{tx.buyer.username} → @{tx.seller.username}
                    </p>
                    <p className="text-[10px] text-trova-warm-gray/70">
                      {new Date(tx.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold text-trova-gold">
                      MX${Number(price).toLocaleString()}
                    </p>
                    {tx.paymentProofUrl && (
                      <a
                        href={tx.paymentProofUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] text-trova-blue hover:underline"
                      >
                        View proof
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-center gap-2">
              <Button variant="outline" size="sm" className="rounded-lg" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <span className="text-sm text-trova-warm-gray">Page {page} of {totalPages}</span>
              <Button variant="outline" size="sm" className="rounded-lg" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
