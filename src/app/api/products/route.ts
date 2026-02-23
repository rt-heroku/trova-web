import { NextRequest } from "next/server";
import { z } from "zod";
import { Prisma, ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { createProductSchema } from "@/lib/validations";
import {
  apiResponse,
  apiError,
  validateBody,
  getAuthUser,
  getOptionalAuthUser,
  getPaginationParams,
  ErrorCode,
  withErrorHandler,
} from "@/lib/api-helpers";

// ---------------------------------------------------------------------------
// GET /api/products — List products (feed)
// ---------------------------------------------------------------------------

export const GET = withErrorHandler(async (request: Request) => {
  const url = new URL(request.url);
  const params = url.searchParams;
  const { page, limit, skip } = getPaginationParams(params);

  const user = await getOptionalAuthUser(request);

  // Build filters
  const where: Prisma.ProductWhereInput = {
    status: ProductStatus.ACTIVE,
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

  const query = params.get("query") || params.get("q");
  if (query) {
    where.OR = [
      { title: { contains: query, mode: "insensitive" } },
      { description: { contains: query, mode: "insensitive" } },
      { brand: { contains: query, mode: "insensitive" } },
    ];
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
    items: data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

// ---------------------------------------------------------------------------
// POST /api/products — Create product
// ---------------------------------------------------------------------------

const createProductWithImagesSchema = createProductSchema.extend({
  images: z
    .array(
      z.object({
        url: z.string().url(),
        cloudinaryId: z.string(),
        thumbnailUrl: z.string().url().optional(),
        width: z.number().int().optional(),
        height: z.number().int().optional(),
        sortOrder: z.number().int().default(0),
      })
    )
    .max(10)
    .optional(),
});

export const POST = withErrorHandler(async (request: Request) => {
  const user = await getAuthUser(request);
  const body = await validateBody(request, createProductWithImagesSchema);

  const { images, ...productData } = body;

  const product = await prisma.product.create({
    data: {
      ...productData,
      userId: user.id,
      images: images
        ? {
            create: images.map((img, idx) => ({
              url: img.url,
              cloudinaryId: img.cloudinaryId,
              thumbnailUrl: img.thumbnailUrl,
              width: img.width,
              height: img.height,
              sortOrder: img.sortOrder ?? idx,
            })),
          }
        : undefined,
    },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          avatarUrl: true,
          trustScore: true,
        },
      },
      images: { orderBy: { sortOrder: "asc" } },
      _count: { select: { likes: true, bookmarks: true } },
    },
  });

  return apiResponse(product, 201);
});
