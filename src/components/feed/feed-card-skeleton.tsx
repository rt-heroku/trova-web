import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface FeedCardSkeletonProps {
  className?: string;
}

export function FeedCardSkeleton({ className }: FeedCardSkeletonProps) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-border bg-card shadow-sm",
        className
      )}
    >
      {/* Header */}
      <div className="flex items-center gap-3 p-3">
        <Skeleton className="size-8 rounded-full" />
        <div className="flex-1 space-y-1.5">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>

      {/* Image */}
      <Skeleton className="aspect-[4/3] w-full rounded-none" />

      {/* Action bar */}
      <div className="flex items-center gap-4 px-3 py-2">
        <Skeleton className="size-5 rounded-full" />
        <Skeleton className="size-5 rounded-full" />
        <div className="flex-1" />
        <Skeleton className="size-5 rounded-full" />
      </div>

      {/* Content */}
      <div className="space-y-2 px-3 pb-3">
        <div className="flex gap-1.5">
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-7 w-24" />
        <div className="flex items-center gap-2 pt-1">
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-3 w-8" />
        </div>
      </div>
    </div>
  );
}
