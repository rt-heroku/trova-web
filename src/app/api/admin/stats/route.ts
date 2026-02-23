import { prisma } from "@/lib/db";
import {
  apiResponse,
  getAuthUser,
  requireAdmin,
  withErrorHandler,
} from "@/lib/api-helpers";

export const GET = withErrorHandler(async (request: Request) => {
  const user = await getAuthUser(request);
  requireAdmin(user);

  const [
    totalUsers,
    activeUsers,
    activeProducts,
    pendingTransactions,
    flaggedMessages,
    recentUsers,
    recentProducts,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { isActive: true } }),
    prisma.product.count({ where: { status: "ACTIVE" } }),
    prisma.transaction.count({
      where: {
        status: {
          in: ["OFFER_MADE", "OFFER_ACCEPTED", "OFFER_COUNTERED", "PAYMENT_UPLOADED"],
        },
      },
    }),
    prisma.message.count({ where: { isFlagged: true } }),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        username: true,
        email: true,
        createdAt: true,
      },
    }),
    prisma.product.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        price: true,
        currency: true,
        category: true,
        createdAt: true,
        user: { select: { username: true } },
      },
    }),
  ]);

  return apiResponse({
    stats: {
      totalUsers,
      activeUsers,
      activeProducts,
      pendingTransactions,
      flaggedMessages,
    },
    recentActivity: {
      users: recentUsers,
      products: recentProducts,
    },
  });
});
