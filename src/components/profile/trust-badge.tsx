"use client";

import { Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface TrustBadgeProps {
  score: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}

function getTrustLevel(score: number): { label: string; color: string; glowColor: string } {
  if (score >= 90) {
    return {
      label: "Highly Trusted",
      color: "text-emerald-600 dark:text-emerald-400",
      glowColor: "shadow-[0_0_8px_rgba(16,185,129,0.3)]",
    };
  }
  if (score >= 70) {
    return {
      label: "Trusted",
      color: "text-trova-gold dark:text-trova-gold-light",
      glowColor: "shadow-[0_0_8px_rgba(196,162,101,0.3)]",
    };
  }
  if (score >= 50) {
    return {
      label: "Building Trust",
      color: "text-amber-600 dark:text-amber-400",
      glowColor: "",
    };
  }
  return {
    label: "New Member",
    color: "text-trova-error dark:text-red-400",
    glowColor: "",
  };
}

const sizeConfig = {
  sm: { container: "gap-0.5 text-xs", icon: "size-3" },
  md: { container: "gap-1 text-sm", icon: "size-4" },
  lg: { container: "gap-1.5 text-base", icon: "size-5" },
} as const;

export function TrustBadge({ score, size = "sm", className }: TrustBadgeProps) {
  const trust = getTrustLevel(score);
  const sizes = sizeConfig[size];
  const clampedScore = Math.max(0, Math.min(100, score));

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            className={cn(
              "inline-flex items-center font-semibold rounded-full",
              sizes.container,
              trust.color,
              clampedScore >= 70 && trust.glowColor,
              className
            )}
          >
            <Shield className={cn(sizes.icon, "fill-current/20")} />
            {clampedScore}
          </span>
        </TooltipTrigger>
        <TooltipContent>
          <p>{trust.label} - Trust Score {clampedScore}/100</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
