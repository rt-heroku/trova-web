import { create } from "zustand";
import type { Category, PostType, Condition } from "@prisma/client";
import type { FeedSort } from "@/types";

interface PriceRange {
  min?: number;
  max?: number;
}

interface FeedFiltersState {
  query: string;
  category: Category | null;
  postType: PostType | null;
  condition: Condition | null;
  priceRange: PriceRange;
  sort: FeedSort;
}

interface FeedStoreState extends FeedFiltersState {
  setFilter: <K extends keyof FeedFiltersState>(
    key: K,
    value: FeedFiltersState[K]
  ) => void;
  setSort: (sort: FeedSort) => void;
  clearFilters: () => void;
}

const DEFAULT_FILTERS: FeedFiltersState = {
  query: "",
  category: null,
  postType: null,
  condition: null,
  priceRange: {},
  sort: "newest",
};

export const useFeedStore = create<FeedStoreState>((set) => ({
  ...DEFAULT_FILTERS,

  setFilter: (key, value) => set({ [key]: value }),

  setSort: (sort) => set({ sort }),

  clearFilters: () => set(DEFAULT_FILTERS),
}));

/**
 * Selector to get feed filters in the format expected by the API.
 */
export function selectFeedFilters(state: FeedStoreState) {
  return {
    query: state.query || undefined,
    category: state.category ?? undefined,
    postType: state.postType ?? undefined,
    condition: state.condition ?? undefined,
    minPrice: state.priceRange.min,
    maxPrice: state.priceRange.max,
    sort: state.sort,
  };
}
