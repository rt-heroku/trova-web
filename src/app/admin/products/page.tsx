"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/shared/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Package, Search, Flag, Archive } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";

interface AdminProduct {
  id: string;
  title: string;
  price: string;
  currency: string;
  category: string;
  status: string;
  postType: string;
  brand: string | null;
  viewCount: number;
  createdAt: string;
  user: { id: string; username: string };
  images: { url: string; thumbnailUrl: string | null }[];
  _count: { likes: number; transactions: number };
}

const STATUS_OPTIONS = ["ALL", "ACTIVE", "SOLD", "FLAGGED", "ARCHIVED"] as const;

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "bg-trova-success/10 text-trova-success",
  SOLD: "bg-trova-blue/10 text-trova-blue",
  FLAGGED: "bg-trova-warning/10 text-trova-warning",
  ARCHIVED: "bg-trova-warm-gray/10 text-trova-warm-gray",
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    async function fetchProducts() {
      setIsLoading(true);
      try {
        const params = new URLSearchParams({ page: String(page), limit: "20" });
        if (statusFilter !== "ALL") params.set("status", statusFilter);
        if (searchQuery) params.set("search", searchQuery);
        const res = await fetch(`/api/admin/products?${params}`);
        const data = await res.json();
        if (data.success) {
          setProducts(data.data.items ?? []);
          setTotalPages(data.data.pagination?.totalPages ?? 1);
        }
      } catch { /* ignore */ } finally {
        setIsLoading(false);
      }
    }
    fetchProducts();
  }, [statusFilter, searchQuery, page]);

  const handleAction = async (productId: string, action: "flag" | "archive" | "activate") => {
    const statusMap = { flag: "FLAGGED", archive: "ARCHIVED", activate: "ACTIVE" };
    try {
      const res = await fetch(`/api/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: statusMap[action] }),
      });
      const data = await res.json();
      if (data.success) {
        setProducts((prev) =>
          prev.map((p) =>
            p.id === productId ? { ...p, status: statusMap[action] } : p
          )
        );
        toast.success(`Product ${action === "flag" ? "flagged" : action === "archive" ? "archived" : "activated"}`);
      }
    } catch {
      toast.error("Action failed");
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-playfair text-2xl font-bold text-trova-charcoal dark:text-trova-white">
          Products
        </h1>
      </div>

      {/* Search & Filters */}
      <div className="mb-4 space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-trova-warm-gray" />
          <Input
            placeholder="Search by title or brand..."
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
            className="h-10 rounded-xl border-trova-sand/50 pl-9 text-sm focus-visible:ring-trova-gold dark:border-trova-slate/50"
          />
        </div>
        <div className="flex flex-wrap gap-2">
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
              {opt === "ALL" ? "All" : opt.charAt(0) + opt.slice(1).toLowerCase()}
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No products found"
          description="Try adjusting your search or filters."
        />
      ) : (
        <>
          <div className="divide-y divide-trova-sand/10 overflow-hidden rounded-2xl border border-trova-sand/20 dark:divide-trova-slate/10 dark:border-trova-slate/20">
            {products.map((product) => (
              <div key={product.id} className="flex items-center gap-3 px-4 py-3">
                {/* Thumbnail */}
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-trova-sand/20 dark:bg-trova-slate/20">
                  {product.images[0] ? (
                    <Image
                      src={product.images[0].thumbnailUrl ?? product.images[0].url}
                      alt={product.title}
                      width={56}
                      height={56}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <Package className="h-5 w-5 text-trova-warm-gray" />
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/product/${product.id}`}
                      className="truncate text-sm font-medium text-trova-charcoal hover:text-trova-gold dark:text-trova-white"
                    >
                      {product.title}
                    </Link>
                    <Badge className={cn("shrink-0 text-[10px]", STATUS_COLORS[product.status] ?? "")}>
                      {product.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-trova-warm-gray">
                    @{product.user.username} &middot; MX${Number(product.price).toLocaleString()} &middot; {product.category.toLowerCase()} &middot; {product.viewCount} views
                  </p>
                </div>

                {/* Actions */}
                <div className="flex shrink-0 gap-1">
                  {product.status === "ACTIVE" && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-trova-warning"
                      onClick={() => handleAction(product.id, "flag")}
                      title="Flag"
                    >
                      <Flag className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  {product.status !== "ARCHIVED" && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-trova-warm-gray"
                      onClick={() => handleAction(product.id, "archive")}
                      title="Archive"
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  {(product.status === "FLAGGED" || product.status === "ARCHIVED") && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 text-xs text-trova-success"
                      onClick={() => handleAction(product.id, "activate")}
                    >
                      Activate
                    </Button>
                  )}
                </div>
              </div>
            ))}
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
