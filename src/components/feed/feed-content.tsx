"use client";

import { useState, useCallback, useEffect } from "react";
import { FeedCard } from "./feed-card";
import { FeedCardSkeleton } from "./feed-card-skeleton";
import { InfiniteScroll } from "@/components/shared/infinite-scroll";
import { EmptyState } from "@/components/shared/empty-state";
import { Package } from "lucide-react";

interface FeedProduct {
  id: string;
  title: string;
  description: string | null;
  price: string;
  currency: string;
  category: string;
  postType: string;
  condition: string | null;
  brand: string | null;
  createdAt: string;
  user: {
    id: string;
    username: string;
    avatarUrl: string | null;
    trustScore: number;
  };
  images: { id: string; url: string; thumbnailUrl: string | null }[];
  _count: { likes: number; bookmarks: number };
  isLiked?: boolean;
  isBookmarked?: boolean;
}

export function FeedContent() {
  const [products, setProducts] = useState<FeedProduct[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const fetchProducts = useCallback(async (pageNum: number) => {
    try {
      const res = await fetch(`/api/products?page=${pageNum}&limit=10`);
      const data = await res.json();
      if (data.success) {
        const items = data.data.items ?? data.data.products ?? [];
        const pagination = data.data.pagination;
        const more = pagination
          ? pagination.page < pagination.totalPages
          : (data.data.hasMore ?? false);
        return { products: items as FeedProduct[], hasMore: more };
      }
      return { products: [], hasMore: false };
    } catch {
      return { products: [], hasMore: false };
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchProducts(1).then(({ products: p, hasMore: h }) => {
      setProducts(p);
      setHasMore(h);
      setIsLoading(false);
    });
  }, [fetchProducts]);

  const loadMore = useCallback(async () => {
    if (isLoadingMore || !hasMore) return;
    setIsLoadingMore(true);
    const nextPage = page + 1;
    const { products: newProducts, hasMore: moreAvailable } = await fetchProducts(nextPage);
    setProducts((prev) => [...prev, ...newProducts]);
    setPage(nextPage);
    setHasMore(moreAvailable);
    setIsLoadingMore(false);
  }, [page, hasMore, isLoadingMore, fetchProducts]);

  const handleLike = useCallback(async (productId: string) => {
    try {
      const res = await fetch(`/api/products/${productId}/like`, { method: "POST" });
      const data = await res.json();
      if (data.success) {
        setProducts((prev) =>
          prev.map((p) =>
            p.id === productId
              ? {
                  ...p,
                  isLiked: data.data.liked,
                  _count: { ...p._count, likes: data.data.count ?? p._count.likes },
                }
              : p
          )
        );
      }
    } catch { /* ignore */ }
  }, []);

  const handleBookmark = useCallback(async (productId: string) => {
    try {
      const res = await fetch(`/api/products/${productId}/bookmark`, { method: "POST" });
      const data = await res.json();
      if (data.success) {
        setProducts((prev) =>
          prev.map((p) =>
            p.id === productId
              ? { ...p, isBookmarked: data.data.bookmarked }
              : p
          )
        );
      }
    } catch { /* ignore */ }
  }, []);

  if (isLoading) {
    return <FeedSkeleton />;
  }

  if (products.length === 0) {
    return (
      <div className="px-4 py-20">
        <EmptyState
          icon={Package}
          title="No listings yet"
          description="Be the first to share something extraordinary with your trusted circle."
          actionLabel="Create Listing"
          actionHref="/create"
        />
      </div>
    );
  }

  return (
    <InfiniteScroll onLoadMore={loadMore} hasMore={hasMore} isLoading={isLoadingMore}>
      <div className="divide-y divide-trova-sand/10 dark:divide-trova-slate/10">
        {products.map((product) => (
          <FeedCard
            key={product.id}
            product={product}
            onLike={() => handleLike(product.id)}
            onBookmark={() => handleBookmark(product.id)}
          />
        ))}
      </div>
      {isLoadingMore && (
        <div className="space-y-0">
          <FeedCardSkeleton />
          <FeedCardSkeleton />
        </div>
      )}
    </InfiniteScroll>
  );
}

function FeedSkeleton() {
  return (
    <div className="space-y-0">
      {Array.from({ length: 3 }).map((_, i) => (
        <FeedCardSkeleton key={i} />
      ))}
    </div>
  );
}
