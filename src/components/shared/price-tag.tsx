import { cn } from "@/lib/utils";

interface PriceTagProps {
  /** Primary prop name */
  price?: number;
  /** Alias for price (backward compat) */
  amount?: number;
  originalPrice?: number;
  currency?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeStyles = {
  sm: "text-sm",
  md: "text-lg",
  lg: "text-2xl",
} as const;

function formatPrice(price: number, currency: string): string {
  return `${currency}${price.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

export function PriceTag({
  price: priceProp,
  amount,
  originalPrice,
  currency = "MX$",
  size = "md",
  className,
}: PriceTagProps) {
  const price = priceProp ?? amount ?? 0;

  return (
    <div className={cn("flex items-baseline gap-2", className)}>
      <span
        className={cn(
          "font-bold text-trova-gold",
          sizeStyles[size]
        )}
      >
        {formatPrice(price, currency)}
      </span>
      {originalPrice && originalPrice > price && (
        <span className="text-sm text-muted-foreground line-through">
          {formatPrice(originalPrice, currency)}
        </span>
      )}
    </div>
  );
}
