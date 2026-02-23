import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  apiResponse,
  apiError,
  validateBody,
  getAuthUser,
  requireAdmin,
  getPaginationParams,
  ErrorCode,
  withErrorHandler,
} from "@/lib/api-helpers";

// ---------------------------------------------------------------------------
// GET /api/admin/users — List all users
// ---------------------------------------------------------------------------

export const GET = withErrorHandler(async (request: Request) => {
  const user = await getAuthUser(request);
  requireAdmin(user);

  const url = new URL(request.url);
  const { page, limit, skip } = getPaginationParams(url.searchParams);
  const search = url.searchParams.get("search") ?? "";

  const where = search
    ? {
        OR: [
          { username: { contains: search, mode: "insensitive" as const } },
          { email: { contains: search, mode: "insensitive" as const } },
          { displayName: { contains: search, mode: "insensitive" as const } },
        ],
      }
    : {};

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      select: {
        id: true,
        email: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        role: true,
        trustScore: true,
        isActive: true,
        createdAt: true,
        _count: {
          select: {
            products: true,
            buyerTransactions: true,
            sellerTransactions: true,
            friendshipsA: true,
            friendshipsB: true,
          },
        },
      },
    }),
    prisma.user.count({ where }),
  ]);

  const enriched = users.map((u) => ({
    ...u,
    stats: {
      products: u._count.products,
      transactions: u._count.buyerTransactions + u._count.sellerTransactions,
      friends: u._count.friendshipsA + u._count.friendshipsB,
    },
    _count: undefined,
  }));

  return apiResponse({
    items: enriched,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

// ---------------------------------------------------------------------------
// PATCH /api/admin/users — Update user (admin actions)
// ---------------------------------------------------------------------------

const adminUserActionSchema = z.object({
  userId: z.string().min(1),
  action: z.enum(["activate", "deactivate", "makeAdmin"]),
});

export const PATCH = withErrorHandler(async (request: Request) => {
  const admin = await getAuthUser(request);
  requireAdmin(admin);
  const body = await validateBody(request, adminUserActionSchema);

  const targetUser = await prisma.user.findUnique({
    where: { id: body.userId },
  });

  if (!targetUser) {
    return apiError(ErrorCode.NOT_FOUND, "User not found", 404);
  }

  let updateData: Record<string, unknown>;

  switch (body.action) {
    case "activate":
      updateData = { isActive: true };
      break;
    case "deactivate":
      if (targetUser.id === admin.id) {
        return apiError(
          ErrorCode.VALIDATION_ERROR,
          "Cannot deactivate yourself",
          400
        );
      }
      updateData = { isActive: false };
      break;
    case "makeAdmin":
      updateData = { role: "ADMIN" };
      break;
  }

  const updated = await prisma.user.update({
    where: { id: body.userId },
    data: updateData,
    select: {
      id: true,
      email: true,
      username: true,
      displayName: true,
      role: true,
      isActive: true,
      updatedAt: true,
    },
  });

  // Create moderation action record
  await prisma.moderationAction.create({
    data: {
      adminId: admin.id,
      targetType: "USER",
      targetId: body.userId,
      action: body.action,
      reason: `Admin action: ${body.action}`,
    },
  });

  return apiResponse(updated);
});
