import { Prisma, ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  apiResponse,
  apiError,
  getOptionalAuthUser,
  getPaginationParams,
  ErrorCode,
  withErrorHandler,
} from "@/lib/api-helpers";

export const GET = withErrorHandler(async (request: Request) => {
  const url = new URL(request.url);
  const params = url.searchParams;
  const q = params.get("q")?.trim();

  if (!q || q.length === 0) {
    return apiError(
      ErrorCode.VALIDATION_ERROR,
      "Search query (q) is required",
      400
    );
  }

  const { page, limit, skip } = getPaginationParams(params);
  const user = await getOptionalAuthUser(request);

  // Build filters
  const where: Prisma.ProductWhereInput = {
    status: ProductStatus.ACTIVE,
    OR: [
      { title: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { brand: { contains: q, mode: "insensitive" } },
    ],
  };

  const category = params.get("category");
  if (category) where.category = category as Prisma.ProductWhereInput["category"];

  const postType = params.get("postType");
  if (postType) where.postType = postType as Prisma.ProductWhereInput["postType"];

  const condition = params.get("condition");
  if (condition) where.condition = condition as Prisma.ProductWhereInput["condition"];

  const minPrice = params.get("minPrice");
  const maxPrice = params.get("maxPrice");
  if (minPrice || maxPrice) {
    where.price = {};
    if (minPrice) where.price.gte = parseFloat(minPrice);
    if (maxPrice) where.price.lte = parseFloat(maxPrice);
  }

  // Sort
  const sort = params.get("sort") ?? "newest";
  let orderBy: Prisma.ProductOrderByWithRelationInput;
  switch (sort) {
    case "oldest":
      orderBy = { createdAt: "asc" };
      break;
    case "price_asc":
      orderBy = { price: "asc" };
      break;
    case "price_desc":
      orderBy = { price: "desc" };
      break;
    case "popular":
      orderBy = { viewCount: "desc" };
      break;
    default:
      orderBy = { createdAt: "desc" };
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy,
      skip,
      take: limit,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatarUrl: true,
            trustScore: true,
          },
        },
        images: {
          orderBy: { sortOrder: "asc" },
          take: 4,
        },
        _count: {
          select: { likes: true, bookmarks: true },
        },
        ...(user
          ? {
              likes: { where: { userId: user.id }, select: { id: true } },
              bookmarks: {
                where: { userId: user.id },
                select: { id: true },
              },
            }
          : {}),
      },
    }),
    prisma.product.count({ where }),
  ]);

  const data = products.map((p) => {
    const { likes, bookmarks, ...rest } = p as typeof p & {
      likes?: { id: string }[];
      bookmarks?: { id: string }[];
    };
    return {
      ...rest,
      liked: user ? (likes?.length ?? 0) > 0 : undefined,
      bookmarked: user ? (bookmarks?.length ?? 0) > 0 : undefined,
    };
  });

  return apiResponse({
    query: q,
    items: data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});
