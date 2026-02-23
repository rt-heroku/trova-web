import {
  Watch,
  ShoppingBag,
  Car,
  Ship,
  Key,
  Gem,
  Palette,
  Wrench,
  Tag,
  Search,
  DollarSign,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* ── Category Badge ──────────────────────────────────────────── */

const categoryConfig: Record<string, { icon: LucideIcon; label: string; color: string }> = {
  watches: { icon: Watch, label: "Watches", color: "bg-trova-slate/10 text-trova-slate dark:bg-trova-sand/10 dark:text-trova-sand" },
  handbags: { icon: ShoppingBag, label: "Handbags", color: "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400" },
  cars: { icon: Car, label: "Cars", color: "bg-trova-blue/10 text-trova-blue" },
  boats: { icon: Ship, label: "Boats", color: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400" },
  rentals: { icon: Key, label: "Rentals", color: "bg-trova-warning/10 text-trova-warning" },
  jewelry: { icon: Gem, label: "Jewelry", color: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400" },
  art: { icon: Palette, label: "Art", color: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400" },
  services: { icon: Wrench, label: "Services", color: "bg-trova-warm-gray/10 text-trova-warm-gray" },
};

interface CategoryBadgeDirectProps {
  category: string;
  type?: never;
  value?: never;
  className?: string;
}

interface CategoryBadgeUnifiedProps {
  category?: never;
  type: "category" | "postType" | "condition";
  value: string;
  className?: string;
}

type CategoryBadgeProps = CategoryBadgeDirectProps | CategoryBadgeUnifiedProps;

export function CategoryBadge(props: CategoryBadgeProps) {
  const { className } = props;

  if ("type" in props && props.type !== undefined) {
    const { type, value } = props;
    if (type === "postType") {
      return <PostTypeBadge type={value} className={className} />;
    }
    if (type === "condition") {
      return <ConditionBadge condition={value} className={className} />;
    }
    return <CategoryBadgeDirect category={value} className={className} />;
  }

  return <CategoryBadgeDirect category={(props as CategoryBadgeDirectProps).category} className={className} />;
}

function CategoryBadgeDirect({ category, className }: { category: string; className?: string }) {
  const config = categoryConfig[category.toLowerCase()];
  if (!config) {
    return (
      <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium bg-muted text-muted-foreground", className)}>
        {category}
      </span>
    );
  }
  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
        config.color,
        className
      )}
    >
      <Icon className="size-3" />
      {config.label}
    </span>
  );
}

/* ── Post Type Badge ─────────────────────────────────────────── */

const postTypeConfig: Record<string, { icon: LucideIcon; label: string; color: string }> = {
  product: { icon: Tag, label: "For Sale", color: "bg-trova-success/10 text-trova-success" },
  favor: { icon: Search, label: "Looking For", color: "bg-trova-blue/10 text-trova-blue" },
  finder_fee: { icon: DollarSign, label: "Finder Fee", color: "bg-trova-gold/10 text-trova-gold-dark dark:text-trova-gold-light" },
};

interface PostTypeBadgeProps {
  type: string;
  className?: string;
}

export function PostTypeBadge({ type, className }: PostTypeBadgeProps) {
  const config = postTypeConfig[type.toLowerCase()];
  if (!config) {
    return (
      <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium bg-muted text-muted-foreground", className)}>
        {type}
      </span>
    );
  }
  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
        config.color,
        className
      )}
    >
      <Icon className="size-3" />
      {config.label}
    </span>
  );
}

/* ── Condition Badge ─────────────────────────────────────────── */

const conditionConfig: Record<string, { label: string; color: string }> = {
  new: { label: "New", color: "bg-trova-success/10 text-trova-success" },
  like_new: { label: "Like New", color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
  excellent: { label: "Excellent", color: "bg-trova-blue/10 text-trova-blue" },
  good: { label: "Good", color: "bg-trova-gold/10 text-trova-gold-dark dark:text-trova-gold-light" },
  fair: { label: "Fair", color: "bg-trova-warm-gray/10 text-trova-warm-gray" },
};

interface ConditionBadgeProps {
  condition: string;
  className?: string;
}

export function ConditionBadge({ condition, className }: ConditionBadgeProps) {
  const config = conditionConfig[condition.toLowerCase()];
  if (!config) {
    return (
      <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-muted text-muted-foreground", className)}>
        {condition}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        config.color,
        className
      )}
    >
      {config.label}
    </span>
  );
}
