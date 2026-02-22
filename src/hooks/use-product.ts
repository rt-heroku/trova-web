"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ApiResponse, ProductDetail, ProductCard, CreateProductInput } from "@/types";

// ---------------------------------------------------------------------------
// useProduct - Fetch a single product by ID
// ---------------------------------------------------------------------------

async function fetchProduct(id: string): Promise<ProductDetail> {
  const res = await fetch(`/api/products/${id}`);
  if (!res.ok) throw new Error(`Product fetch failed: ${res.status}`);
  const json: ApiResponse<ProductDetail> = await res.json();
  if (!json.success || !json.data) throw new Error(json.error?.message ?? "Not found");
  return json.data;
}

export function useProduct(id: string | undefined) {
  return useQuery({
    queryKey: ["product", id],
    queryFn: () => fetchProduct(id!),
    enabled: !!id,
  });
}

// ---------------------------------------------------------------------------
// useCreateProduct
// ---------------------------------------------------------------------------

async function createProduct(input: CreateProductInput): Promise<ProductDetail> {
  const formData = new FormData();
  formData.append("title", input.title);
  if (input.description) formData.append("description", input.description);
  formData.append("price", String(input.price));
  formData.append("currency", input.currency);
  formData.append("category", input.category);
  formData.append("postType", input.postType);
  if (input.condition) formData.append("condition", input.condition);
  if (input.brand) formData.append("brand", input.brand);
  if (input.location) formData.append("location", input.location);

  if (input.images) {
    for (const file of input.images) {
      formData.append("images", file);
    }
  }

  const res = await fetch("/api/products", {
    method: "POST",
    body: formData,
  });

  if (!res.ok) throw new Error(`Create product failed: ${res.status}`);
  const json: ApiResponse<ProductDetail> = await res.json();
  if (!json.success || !json.data) throw new Error(json.error?.message ?? "Failed");
  return json.data;
}

export function useCreateProduct() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: createProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["feed"] });
    },
  });

  return {
    create: mutation.mutateAsync,
    isLoading: mutation.isPending,
    error: mutation.error,
  };
}

// ---------------------------------------------------------------------------
// useToggleLike
// ---------------------------------------------------------------------------

export function useToggleLike(productId: string) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/products/${productId}/like`, {
        method: "POST",
      });
      if (!res.ok) throw new Error(`Like toggle failed: ${res.status}`);
      const json: ApiResponse<{ isLiked: boolean }> = await res.json();
      return json.data!;
    },
    onMutate: async () => {
      // Optimistic update for the product detail
      await queryClient.cancelQueries({ queryKey: ["product", productId] });
      const previous = queryClient.getQueryData<ProductDetail>(["product", productId]);

      if (previous) {
        queryClient.setQueryData<ProductDetail>(["product", productId], {
          ...previous,
          isLiked: !previous.isLiked,
          likeCount: previous.isLiked
            ? previous.likeCount - 1
            : previous.likeCount + 1,
        });
      }

      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(["product", productId], ctx.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["product", productId] });
      queryClient.invalidateQueries({ queryKey: ["feed"] });
    },
  });

  return {
    toggle: mutation.mutate,
    isLiked: queryClient.getQueryData<ProductDetail>(["product", productId])?.isLiked,
    isLoading: mutation.isPending,
  };
}

// ---------------------------------------------------------------------------
// useToggleBookmark
// ---------------------------------------------------------------------------

export function useToggleBookmark(productId: string) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/products/${productId}/bookmark`, {
        method: "POST",
      });
      if (!res.ok) throw new Error(`Bookmark toggle failed: ${res.status}`);
      const json: ApiResponse<{ isBookmarked: boolean }> = await res.json();
      return json.data!;
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["product", productId] });
      const previous = queryClient.getQueryData<ProductDetail>(["product", productId]);

      if (previous) {
        queryClient.setQueryData<ProductDetail>(["product", productId], {
          ...previous,
          isBookmarked: !previous.isBookmarked,
          bookmarkCount: previous.isBookmarked
            ? previous.bookmarkCount - 1
            : previous.bookmarkCount + 1,
        });
      }

      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(["product", productId], ctx.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["product", productId] });
    },
  });

  return {
    toggle: mutation.mutate,
    isBookmarked: queryClient.getQueryData<ProductDetail>(["product", productId])
      ?.isBookmarked,
    isLoading: mutation.isPending,
  };
}
