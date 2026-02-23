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
  const targetType = url.searchParams.get("targetType");

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = {};
  if (targetType) {
    where.targetType = targetType;
  }

  const [actions, total] = await Promise.all([
    prisma.moderationAction.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      include: {
        admin: {
          select: { id: true, username: true },
        },
      },
    }),
    prisma.moderationAction.count({ where }),
  ]);

  return apiResponse({
    items: actions,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});
