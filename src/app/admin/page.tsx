"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Package, CreditCard, AlertTriangle, TrendingUp, Shield } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface AdminStats {
  totalUsers: number;
  activeProducts: number;
  pendingTransactions: number;
  flaggedMessages: number;
  totalTransactions: number;
  totalInviteCodes: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch("/api/admin/stats");
        const data = await res.json();
        if (data.success) {
          setStats(data.data);
        }
      } catch { /* ignore */ } finally {
        setIsLoading(false);
      }
    }
    fetchStats();
  }, []);

  const statCards = [
    { label: "Total Users", value: stats?.totalUsers, icon: Users, color: "text-trova-blue" },
    { label: "Active Listings", value: stats?.activeProducts, icon: Package, color: "text-trova-success" },
    { label: "Pending Payments", value: stats?.pendingTransactions, icon: CreditCard, color: "text-trova-gold" },
    { label: "Flagged Messages", value: stats?.flaggedMessages, icon: AlertTriangle, color: "text-trova-error" },
    { label: "Total Transactions", value: stats?.totalTransactions, icon: TrendingUp, color: "text-trova-warm-gray" },
    { label: "Invite Codes", value: stats?.totalInviteCodes, icon: Shield, color: "text-trova-gold-dark" },
  ];

  return (
    <div>
      <h1 className="mb-6 font-playfair text-2xl font-bold text-trova-charcoal dark:text-trova-white">
        Dashboard
      </h1>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {statCards.map((card) => (
          <Card key={card.label} className="rounded-2xl border-trova-sand/20 dark:border-trova-slate/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-trova-warm-gray">
                {card.label}
              </CardTitle>
              <card.icon className={`h-5 w-5 ${card.color}`} />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-16 rounded" />
              ) : (
                <p className="text-2xl font-bold text-trova-charcoal dark:text-trova-white">
                  {card.value?.toLocaleString() ?? 0}
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
