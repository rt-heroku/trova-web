import { Suspense } from "react";
import { FeedContent } from "@/components/feed/feed-content";
import { FeedSkeleton } from "@/components/feed/feed-skeleton";

export default function FeedPage() {
  return (
    <div className="mx-auto max-w-lg px-0 lg:max-w-xl lg:px-4 lg:py-6">
      <Suspense fallback={<FeedSkeleton />}>
        <FeedContent />
      </Suspense>
    </div>
  );
}
