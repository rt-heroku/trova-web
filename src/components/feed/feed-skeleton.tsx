import { FeedCardSkeleton } from "./feed-card-skeleton";

export function FeedSkeleton() {
  return (
    <div className="space-y-0">
      {Array.from({ length: 3 }).map((_, i) => (
        <FeedCardSkeleton key={i} />
      ))}
    </div>
  );
}
