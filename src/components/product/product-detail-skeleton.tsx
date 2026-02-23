import { Skeleton } from "@/components/ui/skeleton";

export function ProductDetailSkeleton() {
  return (
    <div className="mx-auto max-w-2xl">
      {/* Image placeholder */}
      <Skeleton className="aspect-[4/3] w-full" />

      <div className="space-y-4 px-4 py-4">
        {/* Action bar */}
        <div className="flex items-center justify-between">
          <div className="flex gap-4">
            <Skeleton className="h-6 w-16 rounded" />
            <Skeleton className="h-6 w-6 rounded" />
          </div>
          <Skeleton className="h-6 w-6 rounded" />
        </div>

        {/* Badges */}
        <div className="flex gap-2">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>

        {/* Title & Price */}
        <div className="space-y-2">
          <Skeleton className="h-8 w-3/4 rounded" />
          <Skeleton className="h-8 w-32 rounded" />
        </div>

        {/* Meta */}
        <div className="flex gap-4">
          <Skeleton className="h-4 w-24 rounded" />
          <Skeleton className="h-4 w-20 rounded" />
        </div>

        <Skeleton className="h-px w-full" />

        {/* Description */}
        <div className="space-y-2">
          <Skeleton className="h-4 w-full rounded" />
          <Skeleton className="h-4 w-5/6 rounded" />
          <Skeleton className="h-4 w-2/3 rounded" />
        </div>

        <Skeleton className="h-px w-full" />

        {/* Seller card */}
        <div className="rounded-2xl border border-trova-sand/20 p-4 dark:border-trova-slate/20">
          <div className="flex items-center gap-3">
            <Skeleton className="h-16 w-16 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-32 rounded" />
              <Skeleton className="h-3 w-20 rounded" />
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <Skeleton className="h-10 flex-1 rounded-xl" />
            <Skeleton className="h-10 w-28 rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
