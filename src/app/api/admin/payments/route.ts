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

  const where = { status: "PAYMENT_UPLOADED" as const };

  const [transactions, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip,
      take: limit,
      include: {
        product: {
          select: {
            id: true,
            title: true,
            price: true,
            currency: true,
            images: {
              orderBy: { sortOrder: "asc" },
              take: 1,
              select: { url: true, thumbnailUrl: true },
            },
          },
        },
        buyer: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
            trustScore: true,
          },
        },
        seller: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
            trustScore: true,
          },
        },
        statusLogs: {
          orderBy: { createdAt: "desc" },
          take: 3,
        },
      },
    }),
    prisma.transaction.count({ where }),
  ]);

  return apiResponse({
    items: transactions,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});
