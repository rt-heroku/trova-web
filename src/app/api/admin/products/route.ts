import { prisma } from "@/lib/db";
import {
  apiResponse,
  getAuthUser,
  requireAdmin,
  getPaginationParams,
  withErrorHandler,
} from "@/lib/api-helpers";

export const GET = withErrorHandler(async (request: Request) => {
  const user = await getAuthUser(request);
  requireAdmin(user);

  const url = new URL(request.url);
  const { page, limit, skip } = getPaginationParams(url.searchParams);
  const status = url.searchParams.get("status");
  const category = url.searchParams.get("category");
  const search = url.searchParams.get("search")?.trim();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = {};
  if (status) where.status = status;
  if (category) where.category = category;
  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { brand: { contains: search, mode: "insensitive" } },
    ];
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      include: {
        user: {
          select: { id: true, username: true },
        },
        images: {
          orderBy: { sortOrder: "asc" },
          take: 1,
          select: { url: true, thumbnailUrl: true },
        },
        _count: { select: { likes: true, transactions: true } },
      },
    }),
    prisma.product.count({ where }),
  ]);

  return apiResponse({
    items: products,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});
