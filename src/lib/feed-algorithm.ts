import { prisma } from "@/lib/db";
import type { FeedFilters, Pagination } from "@/types";
import type { Prisma } from "@prisma/client";

// ---------------------------------------------------------------------------
// Feed Score Constants
// ---------------------------------------------------------------------------

const DECAY_DAYS = 7;
const FRIEND_BOOST = 10;
const TRANSACTION_BOOST = 3;
const CATEGORY_BOOST = 2;

// ---------------------------------------------------------------------------
// Score Calculation
// ---------------------------------------------------------------------------

interface ScoreContext {
  createdAt: Date;
  posterId: string;
  category: string;
  friendIds: Set<string>;
  transactionPartnerIds: Set<string>;
  recentCategories: Set<string>;
}

/**
 * Calculate the feed score for a product given viewer context.
 * Higher score = higher in feed.
 */
export function calculateFeedScore(
  product: { createdAt: Date; userId: string; category: string },
  context: {
    friendIds: Set<string>;
    transactionPartnerIds: Set<string>;
    recentCategories: Set<string>;
  }
): number {
  // Base: chronological score with decay (0-10 range)
  const ageMs = Date.now() - product.createdAt.getTime();
  const ageDays = ageMs / (1000 * 60 * 60 * 24);
  const chronoScore = Math.max(0, 10 * (1 - ageDays / DECAY_DAYS));

  // Boosts
  let score = chronoScore;

  if (context.friendIds.has(product.userId)) {
    score += FRIEND_BOOST;
  }

  if (context.transactionPartnerIds.has(product.userId)) {
    score += TRANSACTION_BOOST;
  }

  if (context.recentCategories.has(product.category)) {
    score += CATEGORY_BOOST;
  }

  return Math.round(score * 100) / 100;
}

// ---------------------------------------------------------------------------
// Viewer Context Builder
// ---------------------------------------------------------------------------

async function buildViewerContext(userId: string) {
  // Get friend IDs
  const friendships = await prisma.friendship.findMany({
    where: {
      OR: [{ userAId: userId }, { userBId: userId }],
    },
    select: { userAId: true, userBId: true },
  });

  const friendIds = new Set<string>();
  for (const f of friendships) {
    friendIds.add(f.userAId === userId ? f.userBId : f.userAId);
  }

  // Get transaction partner IDs (completed transactions)
  const transactions = await prisma.transaction.findMany({
    where: {
      OR: [{ buyerId: userId }, { sellerId: userId }],
      status: "COMPLETED",
    },
    select: { buyerId: true, sellerId: true },
  });

  const transactionPartnerIds = new Set<string>();
  for (const t of transactions) {
    transactionPartnerIds.add(t.buyerId === userId ? t.sellerId : t.buyerId);
  }

  // Get recent search/view categories (approximate: user's liked/bookmarked product categories)
  const recentInteractions = await prisma.like.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { product: { select: { category: true } } },
  });

  const recentCategories = new Set<string>();
  for (const interaction of recentInteractions) {
    recentCategories.add(interaction.product.category);
  }

  return { friendIds, transactionPartnerIds, recentCategories };
}

// ---------------------------------------------------------------------------
// Feed Query Builder
// ---------------------------------------------------------------------------

export interface FeedQueryOptions {
  userId?: string;
  filters?: FeedFilters;
  pagination?: { page: number; limit: number };
}

/**
 * Build a Prisma query for the feed with proper filtering and ordering.
 * For personalized scoring, use the raw SQL variant via `getScoredFeed`.
 */
export function getFeedQuery(
  options: FeedQueryOptions = {}
): { where: Prisma.ProductWhereInput; orderBy: Prisma.ProductOrderByWithRelationInput[] } {
  const { filters = {}, userId } = options;

  const where: Prisma.ProductWhereInput = {
    status: "ACTIVE",
  };

  // Apply filters
  if (filters.category) where.category = filters.category;
  if (filters.postType) where.postType = filters.postType;
  if (filters.condition) where.condition = filters.condition;

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    where.price = {};
    if (filters.minPrice !== undefined) where.price.gte = filters.minPrice;
    if (filters.maxPrice !== undefined) where.price.lte = filters.maxPrice;
  }

  if (filters.query) {
    where.OR = [
      { title: { contains: filters.query, mode: "insensitive" } },
      { description: { contains: filters.query, mode: "insensitive" } },
      { brand: { contains: filters.query, mode: "insensitive" } },
    ];
  }

  // Exclude viewer's own products
  if (userId) {
    where.userId = { not: userId };
  }

  // Sorting
  const orderBy: Prisma.ProductOrderByWithRelationInput[] = [];

  switch (filters.sort) {
    case "oldest":
      orderBy.push({ createdAt: "asc" });
      break;
    case "price_asc":
      orderBy.push({ price: "asc" });
      break;
    case "price_desc":
      orderBy.push({ price: "desc" });
      break;
    case "popular":
      orderBy.push({ viewCount: "desc" });
      break;
    case "newest":
    default:
      orderBy.push({ createdAt: "desc" });
      break;
  }

  return { where, orderBy };
}

/**
 * Get a personalized, scored feed for a user.
 * Uses in-memory scoring after fetching candidates.
 */
export async function getScoredFeed(
  userId: string,
  filters: FeedFilters = {},
  pagination: { page: number; limit: number } = { page: 1, limit: 20 }
): Promise<{
  items: Array<{
    id: string;
    feedScore: number;
  }>;
  total: number;
}> {
  const context = await buildViewerContext(userId);
  const { where } = getFeedQuery({ userId, filters });

  // Fetch a larger window of candidates for scoring
  const candidateLimit = Math.min(pagination.limit * 5, 200);

  const [candidates, total] = await Promise.all([
    prisma.product.findMany({
      where,
      select: {
        id: true,
        userId: true,
        category: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: candidateLimit,
    }),
    prisma.product.count({ where }),
  ]);

  // Score and sort
  const scored = candidates
    .map((product) => ({
      id: product.id,
      feedScore: calculateFeedScore(
        { createdAt: product.createdAt, userId: product.userId, category: product.category },
        context
      ),
    }))
    .sort((a, b) => b.feedScore - a.feedScore);

  // Paginate
  const offset = (pagination.page - 1) * pagination.limit;
  const items = scored.slice(offset, offset + pagination.limit);

  return { items, total };
}
