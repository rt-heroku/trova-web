import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  apiResponse,
  validateBody,
  getAuthUser,
  getPaginationParams,
  withErrorHandler,
} from "@/lib/api-helpers";

// ---------------------------------------------------------------------------
// GET /api/notifications — List notifications
// ---------------------------------------------------------------------------

export const GET = withErrorHandler(async (request: Request) => {
  const user = await getAuthUser(request);
  const url = new URL(request.url);
  const { page, limit, skip } = getPaginationParams(url.searchParams);

  const where = { userId: user.id };

  const [notifications, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId: user.id, isRead: false } }),
  ]);

  return apiResponse({
    items: notifications,
    unreadCount,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

// ---------------------------------------------------------------------------
// PATCH /api/notifications — Mark as read
// ---------------------------------------------------------------------------

const markReadSchema = z.union([
  z.object({
    notificationIds: z.array(z.string().min(1)).min(1),
    all: z.undefined().optional(),
  }),
  z.object({
    all: z.literal(true),
    notificationIds: z.undefined().optional(),
  }),
]);

export const PATCH = withErrorHandler(async (request: Request) => {
  const user = await getAuthUser(request);
  const body = await validateBody(request, markReadSchema);

  if ("all" in body && body.all === true) {
    const result = await prisma.notification.updateMany({
      where: { userId: user.id, isRead: false },
      data: { isRead: true },
    });
    return apiResponse({ updated: result.count });
  }

  if ("notificationIds" in body && body.notificationIds) {
    const result = await prisma.notification.updateMany({
      where: {
        id: { in: body.notificationIds },
        userId: user.id,
      },
      data: { isRead: true },
    });
    return apiResponse({ updated: result.count });
  }

  return apiResponse({ updated: 0 });
});
