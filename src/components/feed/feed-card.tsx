"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Heart,
  Share2,
  Bookmark,
  MoreHorizontal,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { AvatarDisplay } from "@/components/profile/avatar-display";
import { TrustBadge } from "@/components/profile/trust-badge";
import { ImageGallery } from "@/components/feed/image-gallery";
import { PriceTag } from "@/components/shared/price-tag";
import {
  PostTypeBadge,
  CategoryBadge,
  ConditionBadge,
} from "@/components/shared/category-badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

interface FeedCardProduct {
  id: string;
  title: string;
  description: string | null;
  price: number | string;
  originalPrice?: number;
  currency?: string;
  images: string[] | { id?: string; url: string; thumbnailUrl?: string | null }[];
  postType: string;
  category: string;
  condition: string | null;
  createdAt: string;
  /** Direct seller prop */
  seller?: {
    id: string;
    name: string;
    username: string;
    avatarUrl?: string | null;
    trustScore: number;
    isPremium?: boolean;
  };
  /** Alternative user prop (from API) */
  user?: {
    id: string;
    username: string;
    avatarUrl?: string | null;
    trustScore: number;
  };
  _count?: { likes: number; bookmarks: number };
  isLiked?: boolean;
  isBookmarked?: boolean;
}

interface FeedCardProps {
  product: FeedCardProduct;
  isLiked?: boolean;
  isBookmarked?: boolean;
  likeCount?: number;
  onLike?: () => void;
  onBookmark?: () => void;
  onShare?: () => void;
  onReport?: () => void;
  className?: string;
}

function timeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  const weeks = Math.floor(days / 7);
  if (weeks < 4) return `${weeks}w`;
  const months = Math.floor(days / 30);
  return `${months}mo`;
}

export function FeedCard({
  product,
  isLiked: isLikedProp,
  isBookmarked: isBookmarkedProp,
  likeCount: likeCountProp,
  onLike,
  onBookmark,
  onShare,
  onReport,
  className,
}: FeedCardProps) {
  const [showHeartAnimation, setShowHeartAnimation] = useState(false);

  // Resolve seller from either `seller` or `user` shape
  const seller = product.seller ?? (product.user ? {
    id: product.user.id,
    name: product.user.username,
    username: product.user.username,
    avatarUrl: product.user.avatarUrl,
    trustScore: product.user.trustScore,
  } : { id: "", name: "Unknown", username: "unknown", avatarUrl: null, trustScore: 0 });

  // Resolve images to string URLs
  const imageUrls: string[] = product.images.map((img) =>
    typeof img === "string" ? img : img.url
  );

  // Resolve price to number
  const priceNum = typeof product.price === "string" ? Number(product.price) : product.price;

  // Allow liked/bookmarked/count from product or props
  const isLiked = isLikedProp ?? product.isLiked ?? false;
  const isBookmarked = isBookmarkedProp ?? product.isBookmarked ?? false;
  const likeCount = likeCountProp ?? product._count?.likes ?? 0;

  const handleLike = () => {
    if (!isLiked) {
      setShowHeartAnimation(true);
      setTimeout(() => setShowHeartAnimation(false), 600);
    }
    onLike?.();
  };

  return (
    <article
      className={cn(
        "overflow-hidden rounded-2xl border border-border bg-card shadow-sm",
        className
      )}
    >
      {/* Header */}
      <div className="flex items-center gap-3 p-3">
        <Link href={`/user/${seller.username}`}>
          <AvatarDisplay
            src={seller.avatarUrl}
            name={seller.name}
            size="sm"
            isPremium={seller.isPremium}
          />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <Link
              href={`/user/${seller.username}`}
              className="truncate text-sm font-semibold text-foreground hover:underline"
            >
              {seller.name}
            </Link>
            <TrustBadge score={seller.trustScore} size="sm" />
          </div>
          <p className="text-xs text-muted-foreground">
            {timeAgo(product.createdAt)}
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="rounded-xl">
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="rounded-xl">
            <DropdownMenuItem onClick={onShare}>Share</DropdownMenuItem>
            <DropdownMenuItem onClick={onReport} className="text-trova-error">
              Report
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Image section with action bar overlay */}
      <div className="relative">
        <Link href={`/product/${product.id}`}>
          <ImageGallery images={imageUrls} alt={product.title} />
        </Link>

        {/* Heart animation on double tap */}
        <AnimatePresence>
          {showHeartAnimation && (
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.5, opacity: 0 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <Heart className="size-16 fill-white text-white drop-shadow-lg" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Action bar -- overlaid on bottom of image */}
        <div className="absolute bottom-0 left-0 right-0 flex items-center justify-between px-3 py-2 glass dark:glass-dark">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleLike}
              className="flex items-center gap-1 transition-colors"
              aria-label={isLiked ? "Unlike" : "Like"}
            >
              <motion.div
                whileTap={{ scale: 1.3 }}
                transition={{ type: "spring", stiffness: 400 }}
              >
                <Heart
                  className={cn(
                    "size-5",
                    isLiked
                      ? "fill-trova-error text-trova-error"
                      : "text-foreground"
                  )}
                />
              </motion.div>
              {likeCount > 0 && (
                <span className="text-xs font-medium text-foreground">
                  {likeCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onShare}
              className="transition-colors"
              aria-label="Share"
            >
              <Share2 className="size-5 text-foreground" />
            </button>
          </div>
          <button
            type="button"
            onClick={onBookmark}
            className="transition-colors"
            aria-label={isBookmarked ? "Remove bookmark" : "Bookmark"}
          >
            <Bookmark
              className={cn(
                "size-5",
                isBookmarked
                  ? "fill-trova-gold text-trova-gold"
                  : "text-foreground"
              )}
            />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-3 space-y-2">
        {/* Badges row */}
        <div className="flex flex-wrap items-center gap-1.5">
          <PostTypeBadge type={product.postType} />
          <CategoryBadge category={product.category} />
        </div>

        {/* Title */}
        <Link href={`/product/${product.id}`}>
          <h3 className="font-playfair text-base font-semibold text-foreground line-clamp-1 hover:underline">
            {product.title}
          </h3>
        </Link>

        {/* Description */}
        {product.description && (
          <p className="text-sm text-muted-foreground line-clamp-2">
            {product.description}
          </p>
        )}

        {/* Price */}
        <PriceTag
          price={priceNum}
          originalPrice={product.originalPrice}
          currency={product.currency}
          size="lg"
        />

        {/* Footer */}
        <div className="flex items-center gap-2 pt-1">
          {product.condition && (
            <ConditionBadge condition={product.condition} />
          )}
          <span className="text-xs text-muted-foreground">
            {timeAgo(product.createdAt)}
          </span>
        </div>
      </div>
    </article>
  );
}
