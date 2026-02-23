"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";

interface AvatarDisplayProps {
  src?: string | null;
  name: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  isPremium?: boolean;
  isOnline?: boolean;
  className?: string;
}

const sizeConfig = {
  xs: { container: "size-6", text: "text-[10px]", online: "size-2 border", image: 24 },
  sm: { container: "size-8", text: "text-xs", online: "size-2.5 border", image: 32 },
  md: { container: "size-12", text: "text-sm", online: "size-3 border-2", image: 48 },
  lg: { container: "size-16", text: "text-lg", online: "size-3.5 border-2", image: 64 },
  xl: { container: "size-24", text: "text-2xl", online: "size-4 border-2", image: 96 },
} as const;

function getInitials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

export function AvatarDisplay({
  src,
  name,
  size = "md",
  isPremium = false,
  isOnline,
  className,
}: AvatarDisplayProps) {
  const config = sizeConfig[size];
  const initials = getInitials(name);

  return (
    <div className={cn("relative shrink-0", className)}>
      <div
        className={cn(
          "relative overflow-hidden rounded-full",
          config.container,
          isPremium
            ? "ring-2 ring-trova-gold"
            : "ring-1 ring-border"
        )}
      >
        {src ? (
          <Image
            src={src}
            alt={name}
            width={config.image}
            height={config.image}
            className="size-full object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center bg-muted">
            <span
              className={cn(
                "font-semibold text-muted-foreground select-none",
                config.text
              )}
            >
              {initials}
            </span>
          </div>
        )}
      </div>

      {isOnline !== undefined && (
        <span
          className={cn(
            "absolute bottom-0 right-0 rounded-full border-background",
            config.online,
            isOnline ? "bg-trova-success" : "bg-muted-foreground/40"
          )}
          aria-label={isOnline ? "Online" : "Offline"}
        />
      )}
    </div>
  );
}
