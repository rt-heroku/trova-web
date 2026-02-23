"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

type TransactionStep =
  | "offer"
  | "accepted"
  | "payment"
  | "verified"
  | "shipped"
  | "delivered"
  | "complete";

const STEPS: { key: TransactionStep; label: string }[] = [
  { key: "offer", label: "Offer" },
  { key: "accepted", label: "Accepted" },
  { key: "payment", label: "Payment" },
  { key: "verified", label: "Verified" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
  { key: "complete", label: "Complete" },
];

interface StatusTrackerProps {
  currentStep: TransactionStep;
  layout?: "horizontal" | "vertical";
  className?: string;
}

function getStepIndex(step: TransactionStep): number {
  return STEPS.findIndex((s) => s.key === step);
}

export function StatusTracker({
  currentStep,
  layout = "horizontal",
  className,
}: StatusTrackerProps) {
  const currentIndex = getStepIndex(currentStep);

  if (layout === "vertical") {
    return (
      <div className={cn("flex flex-col gap-0", className)}>
        {STEPS.map((step, i) => {
          const isCompleted = i < currentIndex;
          const isCurrent = i === currentIndex;

          return (
            <div key={step.key} className="flex gap-3">
              {/* Indicator column */}
              <div className="flex flex-col items-center">
                <div
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors",
                    isCompleted && "border-trova-success bg-trova-success text-white",
                    isCurrent && "border-trova-gold bg-trova-gold text-white",
                    !isCompleted && !isCurrent && "border-muted-foreground/30 bg-muted text-muted-foreground"
                  )}
                >
                  {isCompleted ? (
                    <Check className="size-4" />
                  ) : (
                    i + 1
                  )}
                </div>
                {/* Connector line */}
                {i < STEPS.length - 1 && (
                  <div
                    className={cn(
                      "w-0.5 flex-1 min-h-6",
                      i < currentIndex ? "bg-trova-success" : "bg-muted-foreground/20"
                    )}
                  />
                )}
              </div>

              {/* Label */}
              <div className="pb-6 pt-1">
                <p
                  className={cn(
                    "text-sm font-medium",
                    isCompleted && "text-trova-success",
                    isCurrent && "text-trova-gold",
                    !isCompleted && !isCurrent && "text-muted-foreground"
                  )}
                >
                  {step.label}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // Horizontal layout (default)
  return (
    <div className={cn("w-full", className)}>
      <div className="flex items-center">
        {STEPS.map((step, i) => {
          const isCompleted = i < currentIndex;
          const isCurrent = i === currentIndex;

          return (
            <div key={step.key} className="flex flex-1 flex-col items-center">
              <div className="flex w-full items-center">
                {/* Leading connector */}
                {i > 0 && (
                  <div
                    className={cn(
                      "h-0.5 flex-1",
                      i <= currentIndex ? "bg-trova-success" : "bg-muted-foreground/20"
                    )}
                  />
                )}

                {/* Circle */}
                <div
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-[10px] font-semibold transition-colors",
                    isCompleted && "border-trova-success bg-trova-success text-white",
                    isCurrent && "border-trova-gold bg-trova-gold text-white",
                    !isCompleted && !isCurrent && "border-muted-foreground/30 bg-muted text-muted-foreground"
                  )}
                >
                  {isCompleted ? (
                    <Check className="size-3" />
                  ) : (
                    i + 1
                  )}
                </div>

                {/* Trailing connector */}
                {i < STEPS.length - 1 && (
                  <div
                    className={cn(
                      "h-0.5 flex-1",
                      i < currentIndex ? "bg-trova-success" : "bg-muted-foreground/20"
                    )}
                  />
                )}
              </div>

              {/* Label */}
              <p
                className={cn(
                  "mt-1.5 text-[10px] font-medium text-center leading-tight",
                  isCompleted && "text-trova-success",
                  isCurrent && "text-trova-gold",
                  !isCompleted && !isCurrent && "text-muted-foreground"
                )}
              >
                {step.label}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export type { TransactionStep };
