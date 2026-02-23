import { z } from "zod";
import { ModerationTargetType } from "@prisma/client";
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
// GET /api/admin/moderation — Moderation queue
// ---------------------------------------------------------------------------

export const GET = withErrorHandler(async (request: Request) => {
  const user = await getAuthUser(request);
  requireAdmin(user);

  const url = new URL(request.url);
  const { page, limit, skip } = getPaginationParams(url.searchParams);

  // Flagged messages
  const [flaggedMessages, flaggedMessageCount] = await Promise.all([
    prisma.message.findMany({
      where: { isFlagged: true },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      include: {
        sender: {
          select: { id: true, username: true, avatarUrl: true },
        },
        thread: {
          select: {
            id: true,
            product: { select: { id: true, title: true } },
          },
        },
      },
    }),
    prisma.message.count({ where: { isFlagged: true } }),
  ]);

  // Flagged products
  const [flaggedProducts, flaggedProductCount] = await Promise.all([
    prisma.product.findMany({
      where: { status: "FLAGGED" },
      orderBy: { createdAt: "desc" },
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
      },
    }),
    prisma.product.count({ where: { status: "FLAGGED" } }),
  ]);

  return apiResponse({
    flaggedMessages: {
      items: flaggedMessages,
      total: flaggedMessageCount,
    },
    flaggedProducts: {
      items: flaggedProducts,
      total: flaggedProductCount,
    },
    pagination: {
      page,
      limit,
      totalPages: Math.ceil(
        Math.max(flaggedMessageCount, flaggedProductCount) / limit
      ),
    },
  });
});

// ---------------------------------------------------------------------------
// POST /api/admin/moderation — Take moderation action
// ---------------------------------------------------------------------------

const moderationActionSchema = z.object({
  targetType: z.nativeEnum(ModerationTargetType),
  targetId: z.string().min(1),
  action: z.string().min(1).max(50),
  reason: z.string().max(500).optional(),
});

export const POST = withErrorHandler(async (request: Request) => {
  const user = await getAuthUser(request);
  requireAdmin(user);
  const body = await validateBody(request, moderationActionSchema);

  // Verify target exists
  switch (body.targetType) {
    case "MESSAGE": {
      const msg = await prisma.message.findUnique({
        where: { id: body.targetId },
      });
      if (!msg) {
        return apiError(ErrorCode.NOT_FOUND, "Message not found", 404);
      }
      // If action is "dismiss", unflag the message
      if (body.action === "dismiss") {
        await prisma.message.update({
          where: { id: body.targetId },
          data: { isFlagged: false },
        });
      }
      break;
    }
    case "PRODUCT": {
      const product = await prisma.product.findUnique({
        where: { id: body.targetId },
      });
      if (!product) {
        return apiError(ErrorCode.NOT_FOUND, "Product not found", 404);
      }
      if (body.action === "remove") {
        await prisma.product.update({
          where: { id: body.targetId },
          data: { status: "ARCHIVED" },
        });
      } else if (body.action === "approve") {
        await prisma.product.update({
          where: { id: body.targetId },
          data: { status: "ACTIVE" },
        });
      }
      break;
    }
    case "USER": {
      const targetUser = await prisma.user.findUnique({
        where: { id: body.targetId },
      });
      if (!targetUser) {
        return apiError(ErrorCode.NOT_FOUND, "User not found", 404);
      }
      if (body.action === "deactivate") {
        await prisma.user.update({
          where: { id: body.targetId },
          data: { isActive: false },
        });
      } else if (body.action === "activate") {
        await prisma.user.update({
          where: { id: body.targetId },
          data: { isActive: true },
        });
      }
      break;
    }
  }

  const moderationAction = await prisma.moderationAction.create({
    data: {
      adminId: user.id,
      targetType: body.targetType,
      targetId: body.targetId,
      action: body.action,
      reason: body.reason,
    },
  });

  return apiResponse(moderationAction, 201);
});
