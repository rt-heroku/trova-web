"use client";

import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AvatarDisplay } from "@/components/profile/avatar-display";
import { TrustBadge } from "@/components/profile/trust-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Shield, Ban, CheckCircle, MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

interface AdminUser {
  id: string;
  email: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  role: string;
  trustScore: number;
  isActive: boolean;
  createdAt: string;
  _count: { products: number };
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchUsers();
  }, []);

  async function fetchUsers(query?: string) {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (query) params.set("query", query);
      const res = await fetch(`/api/admin/users?${params}`);
      const data = await res.json();
      if (data.success) {
        setUsers(data.data.users ?? data.data ?? []);
      }
    } catch { /* ignore */ } finally {
      setIsLoading(false);
    }
  }

  const handleAction = async (userId: string, action: string) => {
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, action }),
      });
      const data = await res.json();
      if (data.success) {
        fetchUsers(searchQuery || undefined);
        toast.success(`User ${action} successful`);
      }
    } catch {
      toast.error("Action failed");
    }
  };

  return (
    <div>
      <h1 className="mb-6 font-playfair text-2xl font-bold text-trova-charcoal dark:text-trova-white">
        User Management
      </h1>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-trova-warm-gray" />
        <Input
          placeholder="Search by username or email..."
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            fetchUsers(e.target.value || undefined);
          }}
          className="h-10 rounded-xl pl-10"
        />
      </div>

      {/* Users table */}
      <div className="overflow-hidden rounded-2xl border border-trova-sand/20 dark:border-trova-slate/20">
        <div className="divide-y divide-trova-sand/10 dark:divide-trova-slate/10">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 px-4 py-3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-1 space-y-1">
                  <Skeleton className="h-4 w-32 rounded" />
                  <Skeleton className="h-3 w-48 rounded" />
                </div>
              </div>
            ))
          ) : (
            users.map((user) => (
              <div key={user.id} className="flex items-center gap-3 px-4 py-3">
                <AvatarDisplay
                  src={user.avatarUrl}
                  name={user.displayName ?? user.username}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium text-trova-charcoal dark:text-trova-white">
                      @{user.username}
                    </span>
                    <TrustBadge score={user.trustScore} size="sm" />
                    {user.role === "ADMIN" && (
                      <Badge className="bg-trova-gold/10 text-trova-gold">Admin</Badge>
                    )}
                    {!user.isActive && (
                      <Badge variant="destructive" className="text-xs">Disabled</Badge>
                    )}
                  </div>
                  <p className="truncate text-xs text-trova-warm-gray">{user.email}</p>
                  <p className="text-xs text-trova-warm-gray">
                    {user._count.products} listings &middot; Joined {new Date(user.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {user.isActive ? (
                      <DropdownMenuItem onClick={() => handleAction(user.id, "deactivate")} className="text-trova-error">
                        <Ban className="mr-2 h-4 w-4" />
                        Deactivate
                      </DropdownMenuItem>
                    ) : (
                      <DropdownMenuItem onClick={() => handleAction(user.id, "activate")} className="text-trova-success">
                        <CheckCircle className="mr-2 h-4 w-4" />
                        Activate
                      </DropdownMenuItem>
                    )}
                    {user.role !== "ADMIN" && (
                      <DropdownMenuItem onClick={() => handleAction(user.id, "makeAdmin")}>
                        <Shield className="mr-2 h-4 w-4" />
                        Make Admin
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
