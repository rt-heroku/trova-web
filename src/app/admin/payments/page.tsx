"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { CreditCard, Check, X, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import Image from "next/image";

interface PendingPayment {
  id: string;
  offeredPrice: string;
  agreedPrice: string | null;
  currency: string;
  paymentProofUrl: string | null;
  paymentRef: string | null;
  product: { id: string; title: string };
  buyer: { username: string };
  seller: { username: string };
  createdAt: string;
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PendingPayment[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchPayments() {
      try {
        const res = await fetch("/api/admin/payments");
        const data = await res.json();
        if (data.success) {
          setPayments(data.data.payments ?? data.data ?? []);
        }
      } catch { /* ignore */ } finally {
        setIsLoading(false);
      }
    }
    fetchPayments();
  }, []);

  const verifyPayment = async (txId: string) => {
    try {
      const res = await fetch(`/api/transactions/${txId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "PAYMENT_VERIFIED", note: "Admin verified payment" }),
      });
      const data = await res.json();
      if (data.success) {
        setPayments((prev) => prev.filter((p) => p.id !== txId));
        toast.success("Payment verified");
      }
    } catch {
      toast.error("Verification failed");
    }
  };

  const rejectPayment = async (txId: string) => {
    try {
      const res = await fetch(`/api/transactions/${txId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CANCELLED", cancelReason: "Payment rejected by admin" }),
      });
      const data = await res.json();
      if (data.success) {
        setPayments((prev) => prev.filter((p) => p.id !== txId));
        toast.success("Payment rejected");
      }
    } catch {
      toast.error("Action failed");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h1 className="font-playfair text-2xl font-bold">Payment Verification</h1>
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-40 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-playfair text-2xl font-bold text-trova-charcoal dark:text-trova-white">
          Payment Verification
        </h1>
        <Badge variant="secondary" className="rounded-lg">
          {payments.length} pending
        </Badge>
      </div>

      {payments.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No pending payments"
          description="All payments have been verified."
        />
      ) : (
        <div className="space-y-4">
          {payments.map((payment) => {
            const price = payment.agreedPrice ?? payment.offeredPrice;
            return (
              <Card key={payment.id} className="rounded-2xl">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">{payment.product.title}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-trova-warm-gray">
                      @{payment.buyer.username} → @{payment.seller.username}
                    </span>
                    <span className="font-semibold text-trova-gold">
                      MX${Number(price).toLocaleString()}
                    </span>
                  </div>

                  {payment.paymentRef && (
                    <p className="text-xs text-trova-warm-gray">
                      Ref: {payment.paymentRef}
                    </p>
                  )}

                  {payment.paymentProofUrl && (
                    <a
                      href={payment.paymentProofUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm text-trova-blue hover:underline"
                    >
                      View Payment Proof
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}

                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      className="rounded-lg bg-trova-success text-white hover:bg-trova-success/90"
                      onClick={() => verifyPayment(payment.id)}
                    >
                      <Check className="mr-1 h-3.5 w-3.5" />
                      Verify Payment
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-lg border-trova-error/50 text-trova-error"
                      onClick={() => rejectPayment(payment.id)}
                    >
                      <X className="mr-1 h-3.5 w-3.5" />
                      Reject
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
