"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ImageGallery } from "@/components/feed/image-gallery";
import { PriceTag } from "@/components/shared/price-tag";
import { CategoryBadge } from "@/components/shared/category-badge";
import { TrustBadge } from "@/components/profile/trust-badge";
import { AvatarDisplay } from "@/components/profile/avatar-display";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Heart, Share2, Bookmark, MessageCircle, Clock, MapPin, Tag, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface ProductDetailProps {
  productId: string;
}

interface ProductData {
  id: string;
  title: string;
  description: string | null;
  price: string;
  currency: string;
  category: string;
  postType: string;
  condition: string | null;
  brand: string | null;
  location: string | null;
  viewCount: number;
  createdAt: string;
  user: {
    id: string;
    username: string;
    displayName: string | null;
    avatarUrl: string | null;
    trustScore: number;
    createdAt: string;
    _count: { products: number };
  };
  images: { id: string; url: string; thumbnailUrl: string | null; width: number | null; height: number | null }[];
  _count: { likes: number; bookmarks: number };
  isLiked?: boolean;
  isBookmarked?: boolean;
  isFriend?: boolean;
}

export function ProductDetail({ productId }: ProductDetailProps) {
  const router = useRouter();
  const [product, setProduct] = useState<ProductData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLiked, setIsLiked] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);

  useEffect(() => {
    async function fetchProduct() {
      try {
        const res = await fetch(`/api/products/${productId}`);
        const data = await res.json();
        if (data.success) {
          setProduct(data.data);
          setIsLiked(data.data.isLiked ?? false);
          setIsBookmarked(data.data.isBookmarked ?? false);
          setLikeCount(data.data._count.likes);
        }
      } catch {
        toast.error("Failed to load product");
      } finally {
        setIsLoading(false);
      }
    }
    fetchProduct();
  }, [productId]);

  const toggleLike = async () => {
    try {
      const res = await fetch(`/api/products/${productId}/like`, { method: "POST" });
      const data = await res.json();
      if (data.success) {
        setIsLiked(data.data.liked);
        setLikeCount(data.data.count);
      }
    } catch { /* ignore */ }
  };

  const toggleBookmark = async () => {
    try {
      const res = await fetch(`/api/products/${productId}/bookmark`, { method: "POST" });
      const data = await res.json();
      if (data.success) {
        setIsBookmarked(data.data.bookmarked);
      }
    } catch { /* ignore */ }
  };

  const handleShare = async () => {
    try {
      await navigator.share({
        title: product?.title,
        url: window.location.href,
      });
    } catch {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied to clipboard");
    }
  };

  const handleExpressInterest = async () => {
    if (!product) return;
    try {
      const res = await fetch("/api/messages/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, sellerId: product.user.id }),
      });
      const data = await res.json();
      if (data.success) {
        router.push(`/messages/${data.data.id}`);
      } else {
        toast.error(data.error?.message ?? "Failed to start conversation");
      }
    } catch {
      toast.error("Something went wrong");
    }
  };

  if (isLoading || !product) {
    return null; // Suspense fallback handles this
  }

  const timeAgo = formatRelativeTime(product.createdAt);

  return (
    <div className="mx-auto max-w-2xl">
      {/* Image Gallery */}
      <ImageGallery
        images={product.images.map((img) => ({ url: img.url, alt: product.title }))}
      />

      <div className="space-y-4 px-4 py-4">
        {/* Action Bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={toggleLike} className="flex items-center gap-1.5 transition-colors">
              <Heart
                className={cn("h-6 w-6", isLiked ? "fill-trova-error text-trova-error" : "text-trova-warm-gray")}
              />
              <span className="text-sm font-medium text-trova-warm-gray">{likeCount}</span>
            </button>
            <button onClick={handleShare} className="text-trova-warm-gray transition-colors hover:text-trova-charcoal dark:hover:text-trova-cream">
              <Share2 className="h-6 w-6" />
            </button>
          </div>
          <button onClick={toggleBookmark} className="transition-colors">
            <Bookmark
              className={cn("h-6 w-6", isBookmarked ? "fill-trova-gold text-trova-gold" : "text-trova-warm-gray")}
            />
          </button>
        </div>

        {/* Badges */}
        <div className="flex flex-wrap gap-2">
          <CategoryBadge type="postType" value={product.postType} />
          <CategoryBadge type="category" value={product.category} />
          {product.condition && <CategoryBadge type="condition" value={product.condition} />}
        </div>

        {/* Title & Price */}
        <div>
          <h1 className="font-playfair text-2xl font-bold text-trova-charcoal dark:text-trova-white">
            {product.title}
          </h1>
          <div className="mt-2">
            <PriceTag amount={Number(product.price)} currency={product.currency} size="lg" />
          </div>
        </div>

        {/* Meta info */}
        <div className="flex flex-wrap items-center gap-4 text-sm text-trova-warm-gray">
          {product.brand && (
            <span className="flex items-center gap-1">
              <Tag className="h-3.5 w-3.5" />
              {product.brand}
            </span>
          )}
          {product.location && (
            <span className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {product.location}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {timeAgo}
          </span>
          <span className="flex items-center gap-1">
            <User className="h-3.5 w-3.5" />
            {product.viewCount} views
          </span>
        </div>

        <Separator className="bg-trova-sand/20 dark:bg-trova-slate/20" />

        {/* Description */}
        {product.description && (
          <>
            <div>
              <h2 className="mb-2 text-sm font-semibold text-trova-charcoal dark:text-trova-cream">
                Description
              </h2>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-trova-warm-gray">
                {product.description}
              </p>
            </div>
            <Separator className="bg-trova-sand/20 dark:bg-trova-slate/20" />
          </>
        )}

        {/* Seller Card */}
        <div className="rounded-2xl border border-trova-sand/20 bg-trova-cream/30 p-4 dark:border-trova-slate/20 dark:bg-trova-slate/20">
          <div className="flex items-center gap-3">
            <AvatarDisplay
              src={product.user.avatarUrl}
              name={product.user.displayName ?? product.user.username}
              size="lg"
            />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-trova-charcoal dark:text-trova-white">
                  @{product.user.username}
                </span>
                <TrustBadge score={product.user.trustScore} size="sm" />
              </div>
              <p className="text-xs text-trova-warm-gray">
                {product.user._count.products} listings
              </p>
            </div>
          </div>

          <div className="mt-3 flex gap-2">
            <Button
              onClick={handleExpressInterest}
              className="flex-1 rounded-xl bg-trova-gold text-white hover:bg-trova-gold-dark"
            >
              <MessageCircle className="mr-2 h-4 w-4" />
              Express Interest
            </Button>
            <Button
              variant="outline"
              className="rounded-xl border-trova-sand/50 dark:border-trova-slate/50"
              onClick={() => router.push(`/user/${product.user.username}`)}
            >
              View Profile
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function formatRelativeTime(dateStr: string): string {
  const now = Date.now();
  const date = new Date(dateStr).getTime();
  const diff = now - date;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}
