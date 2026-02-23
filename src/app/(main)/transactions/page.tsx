"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ShoppingCart, ArrowRight } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface Transaction {
  id: string;
  status: string;
  offeredPrice: string;
  agreedPrice: string | null;
  currency: string;
  createdAt: string;
  product: {
    id: string;
    title: string;
    images: { thumbnailUrl: string | null; url: string }[];
  };
  buyer: { id: string; username: string };
  seller: { id: string; username: string };
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  OFFER_MADE: { label: "Offer Made", color: "bg-trova-blue/10 text-trova-blue" },
  OFFER_ACCEPTED: { label: "Accepted", color: "bg-trova-success/10 text-trova-success" },
  OFFER_DECLINED: { label: "Declined", color: "bg-trova-error/10 text-trova-error" },
  OFFER_COUNTERED: { label: "Countered", color: "bg-trova-warning/10 text-trova-warning" },
  PAYMENT_UPLOADED: { label: "Payment Uploaded", color: "bg-trova-blue/10 text-trova-blue" },
  PAYMENT_VERIFIED: { label: "Payment Verified", color: "bg-trova-success/10 text-trova-success" },
  SHIPPED: { label: "Shipped", color: "bg-trova-blue/10 text-trova-blue" },
  DELIVERED: { label: "Delivered", color: "bg-trova-success/10 text-trova-success" },
  COMPLETED: { label: "Completed", color: "bg-trova-success/10 text-trova-success" },
  CANCELLED: { label: "Cancelled", color: "bg-trova-error/10 text-trova-error" },
  DISPUTED: { label: "Disputed", color: "bg-trova-warning/10 text-trova-warning" },
};

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchTransactions() {
      try {
        const res = await fetch("/api/transactions");
        const data = await res.json();
        if (data.success) {
          setTransactions(data.data.items ?? data.data.transactions ?? []);
        }
      } catch { /* ignore */ } finally {
        setIsLoading(false);
      }
    }
    fetchTransactions();
  }, []);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-lg divide-y divide-trova-sand/10 dark:divide-trova-slate/10">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-4">
            <Skeleton className="h-14 w-14 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-40 rounded" />
              <Skeleton className="h-3 w-24 rounded" />
            </div>
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
        ))}
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="px-4 py-20">
        <EmptyState
          icon={ShoppingCart}
          title="No transactions yet"
          description="Your buy and sell history will appear here."
          actionLabel="Browse Listings"
          actionHref="/"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg">
      <div className="divide-y divide-trova-sand/10 dark:divide-trova-slate/10">
        {transactions.map((tx) => {
          const statusInfo = STATUS_LABELS[tx.status] ?? { label: tx.status, color: "" };
          const imageUrl = tx.product.images?.[0]?.thumbnailUrl || tx.product.images?.[0]?.url;
          const price = tx.agreedPrice ?? tx.offeredPrice;

          return (
            <Link
              key={tx.id}
              href={`/transactions/${tx.id}`}
              className="flex items-center gap-3 px-4 py-4 transition-colors hover:bg-trova-cream/50 dark:hover:bg-trova-slate/20"
            >
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-trova-cream dark:bg-trova-slate">
                {imageUrl && (
                  <Image src={imageUrl} alt={tx.product.title} fill className="object-cover" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-trova-charcoal dark:text-trova-white">
                  {tx.product.title}
                </p>
                <p className="text-sm font-semibold text-trova-gold">
                  MX${Number(price).toLocaleString()}
                </p>
                <p className="text-xs text-trova-warm-gray">
                  {new Date(tx.createdAt).toLocaleDateString()}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Badge className={cn("rounded-lg text-xs", statusInfo.color)} variant="secondary">
                  {statusInfo.label}
                </Badge>
                <ArrowRight className="h-4 w-4 text-trova-warm-gray" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
