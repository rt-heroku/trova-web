"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusTracker } from "@/components/transactions/status-tracker";
import { AvatarDisplay } from "@/components/profile/avatar-display";
import {
  Loader2,
  ArrowLeft,
  Upload,
  MessageSquare,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import Link from "next/link";
import Image from "next/image";

interface TransactionDetail {
  id: string;
  status: string;
  offeredPrice: string;
  agreedPrice: string | null;
  currency: string;
  paymentProofUrl: string | null;
  paymentRef: string | null;
  cancelReason: string | null;
  product: { id: string; title: string; images: { url: string }[] };
  buyer: { username: string; displayName: string | null; avatarUrl: string | null };
  seller: { username: string; displayName: string | null; avatarUrl: string | null };
  statusLogs: { fromStatus: string; toStatus: string; note: string | null; createdAt: string }[];
  createdAt: string;
}

const STATUS_LABELS: Record<string, string> = {
  OFFER_MADE: "Offer Sent",
  OFFER_ACCEPTED: "Accepted",
  OFFER_DECLINED: "Declined",
  OFFER_COUNTERED: "Countered",
  PAYMENT_UPLOADED: "Payment Uploaded",
  PAYMENT_VERIFIED: "Payment Verified",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  DISPUTED: "Disputed",
};

export default function TransactionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [tx, setTx] = useState<TransactionDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    async function fetchTransaction() {
      try {
        const res = await fetch(`/api/transactions/${id}`);
        const data = await res.json();
        if (data.success) {
          setTx(data.data);
        }
      } catch { /* ignore */ } finally {
        setIsLoading(false);
      }
    }
    fetchTransaction();
  }, [id]);

  const updateStatus = async (status: string, extra?: Record<string, string>) => {
    setIsUpdating(true);
    try {
      const res = await fetch(`/api/transactions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, ...extra }),
      });
      const data = await res.json();
      if (data.success) {
        setTx(data.data);
        toast.success(`Status updated to ${STATUS_LABELS[status] ?? status}`);
      } else {
        toast.error(data.error?.message ?? "Update failed");
      }
    } catch {
      toast.error("Something went wrong");
    } finally {
      setIsUpdating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-lg px-4 py-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-20 w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    );
  }

  if (!tx) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-trova-warm-gray">
        <p>Transaction not found</p>
        <Button variant="link" onClick={() => router.back()}>Go back</Button>
      </div>
    );
  }

  const price = tx.agreedPrice ?? tx.offeredPrice;

  return (
    <div className="mx-auto max-w-lg px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="font-playfair text-xl font-bold text-trova-charcoal dark:text-trova-white">
            Transaction
          </h1>
          <p className="text-xs text-trova-warm-gray">
            {new Date(tx.createdAt).toLocaleDateString()}
          </p>
        </div>
        <Badge
          className={cn(
            "ml-auto",
            tx.status === "COMPLETED" && "bg-trova-success/10 text-trova-success",
            tx.status === "CANCELLED" && "bg-trova-error/10 text-trova-error",
            !["COMPLETED", "CANCELLED"].includes(tx.status) && "bg-trova-gold/10 text-trova-gold"
          )}
        >
          {STATUS_LABELS[tx.status] ?? tx.status}
        </Badge>
      </div>

      {/* Product */}
      <Link
        href={`/product/${tx.product.id}`}
        className="flex items-center gap-3 rounded-2xl border border-trova-sand/20 p-3 transition-colors hover:border-trova-gold/30 dark:border-trova-slate/20"
      >
        {tx.product.images[0] && (
          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl">
            <Image src={tx.product.images[0].url} alt={tx.product.title} fill className="object-cover" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-trova-charcoal dark:text-trova-white">
            {tx.product.title}
          </p>
          <p className="text-lg font-bold text-trova-gold">
            MX${Number(price).toLocaleString()}
          </p>
        </div>
      </Link>

      {/* Parties */}
      <div className="flex items-center justify-between rounded-2xl border border-trova-sand/20 p-4 dark:border-trova-slate/20">
        <div className="flex items-center gap-2">
          <AvatarDisplay src={tx.buyer.avatarUrl} name={tx.buyer.displayName ?? tx.buyer.username} size="sm" />
          <div>
            <p className="text-xs text-trova-warm-gray">Buyer</p>
            <p className="text-sm font-medium text-trova-charcoal dark:text-trova-white">@{tx.buyer.username}</p>
          </div>
        </div>
        <div className="text-trova-warm-gray">→</div>
        <div className="flex items-center gap-2">
          <div className="text-right">
            <p className="text-xs text-trova-warm-gray">Seller</p>
            <p className="text-sm font-medium text-trova-charcoal dark:text-trova-white">@{tx.seller.username}</p>
          </div>
          <AvatarDisplay src={tx.seller.avatarUrl} name={tx.seller.displayName ?? tx.seller.username} size="sm" />
        </div>
      </div>

      {/* Status Tracker */}
      <StatusTracker currentStep={
        tx.status === "OFFER_MADE" ? "offer" :
        tx.status === "OFFER_ACCEPTED" ? "accepted" :
        tx.status === "PAYMENT_UPLOADED" ? "payment" :
        tx.status === "PAYMENT_VERIFIED" ? "verified" :
        tx.status === "SHIPPED" ? "shipped" :
        tx.status === "DELIVERED" ? "delivered" :
        tx.status === "COMPLETED" ? "complete" : "offer"
      } />

      {/* Payment Proof */}
      {tx.paymentProofUrl && (
        <div className="rounded-2xl border border-trova-sand/20 p-4 dark:border-trova-slate/20">
          <p className="mb-2 text-sm font-semibold text-trova-charcoal dark:text-trova-white">Payment Proof</p>
          <a
            href={tx.paymentProofUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-sm text-trova-blue hover:underline"
          >
            View attachment <ExternalLink className="h-3.5 w-3.5" />
          </a>
          {tx.paymentRef && (
            <p className="mt-1 text-xs text-trova-warm-gray">Ref: {tx.paymentRef}</p>
          )}
        </div>
      )}

      {/* Cancel Reason */}
      {tx.cancelReason && (
        <div className="rounded-2xl border border-trova-error/20 bg-trova-error/5 p-4">
          <p className="text-sm font-semibold text-trova-error">Cancellation Reason</p>
          <p className="mt-1 text-sm text-trova-warm-gray">{tx.cancelReason}</p>
        </div>
      )}

      {/* Status Log */}
      {tx.statusLogs.length > 0 && (
        <div>
          <p className="mb-3 text-sm font-semibold text-trova-charcoal dark:text-trova-white">Activity</p>
          <div className="space-y-2">
            {tx.statusLogs.map((log, i) => (
              <div key={i} className="flex items-start gap-3 text-sm">
                <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-trova-gold/50" />
                <div>
                  <p className="text-trova-charcoal dark:text-trova-cream">
                    {STATUS_LABELS[log.toStatus] ?? log.toStatus}
                  </p>
                  {log.note && <p className="text-xs text-trova-warm-gray">{log.note}</p>}
                  <p className="text-[10px] text-trova-warm-gray/70">
                    {new Date(log.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      {tx.status === "OFFER_MADE" && (
        <div className="flex gap-3">
          <Button
            className="flex-1 rounded-xl bg-trova-gold text-white hover:bg-trova-gold-dark"
            disabled={isUpdating}
            onClick={() => updateStatus("OFFER_ACCEPTED")}
          >
            Accept Offer
          </Button>
          <Button
            variant="outline"
            className="flex-1 rounded-xl border-trova-error/50 text-trova-error"
            disabled={isUpdating}
            onClick={() => updateStatus("OFFER_DECLINED")}
          >
            Decline
          </Button>
        </div>
      )}

      {tx.status === "OFFER_ACCEPTED" && (
        <Button
          className="w-full rounded-xl bg-trova-gold text-white hover:bg-trova-gold-dark"
          disabled={isUpdating}
          onClick={() => updateStatus("PAYMENT_UPLOADED")}
        >
          <Upload className="mr-2 h-4 w-4" />
          Upload Payment Proof
        </Button>
      )}

      {tx.status === "PAYMENT_VERIFIED" && (
        <Button
          className="w-full rounded-xl bg-trova-success text-white hover:bg-trova-success/90"
          disabled={isUpdating}
          onClick={() => updateStatus("SHIPPED")}
        >
          Mark as Shipped
        </Button>
      )}

      {tx.status === "DELIVERED" && (
        <Button
          className="w-full rounded-xl bg-trova-success text-white hover:bg-trova-success/90"
          disabled={isUpdating}
          onClick={() => updateStatus("COMPLETED")}
        >
          Mark as Completed
        </Button>
      )}

      {!["COMPLETED", "CANCELLED", "OFFER_DECLINED", "DISPUTED"].includes(tx.status) && (
        <Button
          variant="ghost"
          className="w-full text-trova-error"
          disabled={isUpdating}
          onClick={() => updateStatus("CANCELLED", { cancelReason: "Cancelled by user" })}
        >
          Cancel Transaction
        </Button>
      )}
    </div>
  );
}
