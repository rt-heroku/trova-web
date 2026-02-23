"use client";

import { useState, useCallback, useEffect } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { FeedCard } from "@/components/feed/feed-card";
import { FeedCardSkeleton } from "@/components/feed/feed-card-skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { InfiniteScroll } from "@/components/shared/infinite-scroll";
import {
  Watch,
  ShoppingBag,
  Car,
  Ship,
  Key,
  Gem,
  Palette,
  Wrench,
} from "lucide-react";

const CATEGORIES = [
  { value: "WATCHES", label: "Watches", icon: Watch },
  { value: "HANDBAGS", label: "Handbags", icon: ShoppingBag },
  { value: "CARS", label: "Cars", icon: Car },
  { value: "BOATS", label: "Boats", icon: Ship },
  { value: "RENTALS", label: "Rentals", icon: Key },
  { value: "JEWELRY", label: "Jewelry", icon: Gem },
  { value: "ART", label: "Art", icon: Palette },
  { value: "SERVICES", label: "Services", icon: Wrench },
];

const POST_TYPES = [
  { value: "PRODUCT", label: "For Sale" },
  { value: "FAVOR", label: "Looking For" },
  { value: "FINDER_FEE", label: "Finder Fee" },
];

const CONDITIONS = [
  { value: "NEW", label: "New" },
  { value: "LIKE_NEW", label: "Like New" },
  { value: "EXCELLENT", label: "Excellent" },
  { value: "GOOD", label: "Good" },
  { value: "FAIR", label: "Fair" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest First" },
  { value: "oldest", label: "Oldest First" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "popular", label: "Most Popular" },
];

interface Filters {
  query: string;
  category: string | null;
  postType: string | null;
  condition: string | null;
  minPrice: string;
  maxPrice: string;
  sort: string;
}

export default function ExplorePage() {
  const [filters, setFilters] = useState<Filters>({
    query: "",
    category: null,
    postType: null,
    condition: null,
    minPrice: "",
    maxPrice: "",
    sort: "newest",
  });
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [products, setProducts] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(filters.query), 300);
    return () => clearTimeout(timer);
  }, [filters.query]);

  // Search when filters change
  useEffect(() => {
    setPage(1);
    searchProducts(1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery, filters.category, filters.postType, filters.condition, filters.minPrice, filters.maxPrice, filters.sort]);

  const searchProducts = useCallback(
    async (pageNum: number, reset = false) => {
      if (reset) setIsLoading(true);
      else setIsLoadingMore(true);

      const params = new URLSearchParams();
      params.set("page", String(pageNum));
      params.set("limit", "10");
      if (debouncedQuery) params.set("query", debouncedQuery);
      if (filters.category) params.set("category", filters.category);
      if (filters.postType) params.set("postType", filters.postType);
      if (filters.condition) params.set("condition", filters.condition);
      if (filters.minPrice) params.set("minPrice", filters.minPrice);
      if (filters.maxPrice) params.set("maxPrice", filters.maxPrice);
      if (filters.sort) params.set("sort", filters.sort);

      try {
        const res = await fetch(`/api/products?${params}`);
        const data = await res.json();
        if (data.success) {
          const items = data.data.items ?? data.data.products ?? [];
          const pagination = data.data.pagination;
          const more = pagination
            ? pagination.page < pagination.totalPages
            : false;
          if (reset) {
            setProducts(items);
          } else {
            setProducts((prev) => [...prev, ...items]);
          }
          setHasMore(more);
        }
      } catch { /* ignore */ } finally {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [debouncedQuery, filters]
  );

  const loadMore = useCallback(async () => {
    if (isLoadingMore || !hasMore) return;
    const nextPage = page + 1;
    setPage(nextPage);
    await searchProducts(nextPage, false);
  }, [page, hasMore, isLoadingMore, searchProducts]);

  const activeFilterCount = [filters.category, filters.postType, filters.condition, filters.minPrice, filters.maxPrice].filter(Boolean).length;

  const clearFilters = () => {
    setFilters({
      query: "",
      category: null,
      postType: null,
      condition: null,
      minPrice: "",
      maxPrice: "",
      sort: "newest",
    });
  };

  return (
    <div className="mx-auto max-w-lg lg:max-w-3xl">
      {/* Search Bar */}
      <div className="sticky top-14 z-10 border-b border-trova-sand/20 bg-trova-white/90 px-4 py-3 backdrop-blur-sm dark:border-trova-slate/20 dark:bg-trova-black/90 lg:top-0">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-trova-warm-gray" />
            <Input
              placeholder="Search luxury items..."
              value={filters.query}
              onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
              className="h-10 rounded-xl border-trova-sand/50 bg-trova-cream/50 pl-10 pr-8 focus-visible:ring-trova-gold dark:border-trova-slate/50 dark:bg-trova-slate/30"
            />
            {filters.query && (
              <button
                onClick={() => setFilters((f) => ({ ...f, query: "" }))}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-trova-warm-gray"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <Sheet open={filterSheetOpen} onOpenChange={setFilterSheetOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="relative h-10 w-10 rounded-xl border-trova-sand/50 dark:border-trova-slate/50">
                <SlidersHorizontal className="h-4 w-4" />
                {activeFilterCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-trova-gold text-[10px] font-bold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent className="w-80">
              <SheetHeader>
                <SheetTitle className="font-playfair">Filters</SheetTitle>
              </SheetHeader>
              <div className="mt-6 space-y-6">
                {/* Category Grid */}
                <div>
                  <h3 className="mb-3 text-sm font-semibold">Category</h3>
                  <div className="grid grid-cols-4 gap-2">
                    {CATEGORIES.map((cat) => {
                      const Icon = cat.icon;
                      const isSelected = filters.category === cat.value;
                      return (
                        <button
                          key={cat.value}
                          onClick={() => setFilters((f) => ({ ...f, category: isSelected ? null : cat.value }))}
                          className={`flex flex-col items-center gap-1 rounded-xl p-2 text-xs transition-colors ${
                            isSelected
                              ? "bg-trova-gold/10 text-trova-gold"
                              : "text-trova-warm-gray hover:bg-trova-cream dark:hover:bg-trova-slate/30"
                          }`}
                        >
                          <Icon className="h-5 w-5" />
                          <span>{cat.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Post Type */}
                <div>
                  <h3 className="mb-3 text-sm font-semibold">Post Type</h3>
                  <div className="flex flex-wrap gap-2">
                    {POST_TYPES.map((pt) => (
                      <Badge
                        key={pt.value}
                        variant={filters.postType === pt.value ? "default" : "outline"}
                        className={`cursor-pointer ${filters.postType === pt.value ? "bg-trova-gold text-white" : ""}`}
                        onClick={() => setFilters((f) => ({ ...f, postType: f.postType === pt.value ? null : pt.value }))}
                      >
                        {pt.label}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Condition */}
                <div>
                  <h3 className="mb-3 text-sm font-semibold">Condition</h3>
                  <div className="flex flex-wrap gap-2">
                    {CONDITIONS.map((c) => (
                      <Badge
                        key={c.value}
                        variant={filters.condition === c.value ? "default" : "outline"}
                        className={`cursor-pointer ${filters.condition === c.value ? "bg-trova-gold text-white" : ""}`}
                        onClick={() => setFilters((f) => ({ ...f, condition: f.condition === c.value ? null : c.value }))}
                      >
                        {c.label}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Price Range */}
                <div>
                  <h3 className="mb-3 text-sm font-semibold">Price Range</h3>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      placeholder="Min"
                      value={filters.minPrice}
                      onChange={(e) => setFilters((f) => ({ ...f, minPrice: e.target.value }))}
                      className="h-9 rounded-lg"
                    />
                    <span className="text-trova-warm-gray">—</span>
                    <Input
                      type="number"
                      placeholder="Max"
                      value={filters.maxPrice}
                      onChange={(e) => setFilters((f) => ({ ...f, maxPrice: e.target.value }))}
                      className="h-9 rounded-lg"
                    />
                  </div>
                </div>

                {/* Sort */}
                <div>
                  <h3 className="mb-3 text-sm font-semibold">Sort By</h3>
                  <Select
                    value={filters.sort}
                    onValueChange={(v) => setFilters((f) => ({ ...f, sort: v }))}
                  >
                    <SelectTrigger className="rounded-lg">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SORT_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <Button variant="outline" onClick={clearFilters} className="flex-1 rounded-xl">
                    Clear All
                  </Button>
                  <Button
                    onClick={() => setFilterSheetOpen(false)}
                    className="flex-1 rounded-xl bg-trova-gold text-white hover:bg-trova-gold-dark"
                  >
                    Apply
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>

        {/* Active filter chips */}
        {activeFilterCount > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {filters.category && (
              <Badge variant="secondary" className="gap-1 rounded-lg text-xs">
                {CATEGORIES.find((c) => c.value === filters.category)?.label}
                <X className="h-3 w-3 cursor-pointer" onClick={() => setFilters((f) => ({ ...f, category: null }))} />
              </Badge>
            )}
            {filters.postType && (
              <Badge variant="secondary" className="gap-1 rounded-lg text-xs">
                {POST_TYPES.find((p) => p.value === filters.postType)?.label}
                <X className="h-3 w-3 cursor-pointer" onClick={() => setFilters((f) => ({ ...f, postType: null }))} />
              </Badge>
            )}
            {filters.condition && (
              <Badge variant="secondary" className="gap-1 rounded-lg text-xs">
                {CONDITIONS.find((c) => c.value === filters.condition)?.label}
                <X className="h-3 w-3 cursor-pointer" onClick={() => setFilters((f) => ({ ...f, condition: null }))} />
              </Badge>
            )}
          </div>
        )}
      </div>

      {/* Results */}
      <div>
        {isLoading ? (
          <div className="space-y-0">
            {Array.from({ length: 3 }).map((_, i) => (
              <FeedCardSkeleton key={i} />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="px-4 py-20">
            <EmptyState
              icon={Search}
              title="No results found"
              description="Try adjusting your filters or search terms."
              actionLabel="Clear Filters"
              onAction={clearFilters}
            />
          </div>
        ) : (
          <InfiniteScroll onLoadMore={loadMore} hasMore={hasMore} isLoading={isLoadingMore}>
            <div className="divide-y divide-trova-sand/10 dark:divide-trova-slate/10">
              {products.map((product: any) => (
                <FeedCard key={product.id} product={product} />
              ))}
            </div>
          </InfiniteScroll>
        )}
      </div>
    </div>
  );
}
