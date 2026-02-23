"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import type { FeedFilters, FeedResponse } from "@/types";

async function fetchFeedPage(
  filters: FeedFilters,
  page: number
): Promise<FeedResponse> {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("limit", "20");

  if (filters.query) params.set("query", filters.query);
  if (filters.category) params.set("category", filters.category);
  if (filters.postType) params.set("postType", filters.postType);
  if (filters.condition) params.set("condition", filters.condition);
  if (filters.minPrice !== undefined) params.set("minPrice", String(filters.minPrice));
  if (filters.maxPrice !== undefined) params.set("maxPrice", String(filters.maxPrice));
  if (filters.sort) params.set("sort", filters.sort);

  const res = await fetch(`/api/products?${params.toString()}`);
  if (!res.ok) {
    throw new Error(`Feed fetch failed: ${res.status}`);
  }

  const json = await res.json();
  return json.data as FeedResponse;
}

/**
 * Infinite scroll feed hook.
 * @param filters - Optional feed filters (category, price range, etc.)
 */
export function useFeed(filters: FeedFilters = {}) {
  const query = useInfiniteQuery({
    queryKey: ["feed", filters],
    queryFn: ({ pageParam }) => fetchFeedPage(filters, pageParam),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const { page, totalPages } = lastPage.pagination;
      if (page < totalPages) {
        return page + 1;
      }
      return undefined;
    },
  });

  const products = query.data?.pages.flatMap((page) => page.items) ?? [];

  return {
    products,
    isLoading: query.isLoading,
    isFetchingNextPage: query.isFetchingNextPage,
    hasNextPage: query.hasNextPage,
    fetchNextPage: query.fetchNextPage,
    refetch: query.refetch,
    error: query.error,
  };
}
