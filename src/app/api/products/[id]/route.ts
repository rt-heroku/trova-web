import { Prisma, ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { updateProductSchema } from "@/lib/validations";
import {
  apiResponse,
  apiError,
  validateBody,
  getAuthUser,
  getOptionalAuthUser,
  ErrorCode,
  withErrorHandler,
} from "@/lib/api-helpers";

// ---------------------------------------------------------------------------
// GET /api/products/[id] — Product detail
// ---------------------------------------------------------------------------

export const GET = withErrorHandler(
  async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;
    const user = await getOptionalAuthUser(request);

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
            avatarType: true,
            bio: true,
            trustScore: true,
            createdAt: true,
          },
        },
        images: { orderBy: { sortOrder: "asc" } },
        _count: {
          select: { likes: true, bookmarks: true, threads: true },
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
    });

    if (!product) {
      return apiError(ErrorCode.NOT_FOUND, "Product not found", 404);
    }

    // Increment view count (fire and forget)
    prisma.product
      .update({ where: { id }, data: { viewCount: { increment: 1 } } })
      .catch(() => {});

    // Check friendship status with seller if authenticated
    let friendshipStatus: string | null = null;
    if (user && user.id !== product.userId) {
      const friendship = await prisma.friendship.findFirst({
        where: {
          OR: [
            { userAId: user.id, userBId: product.userId },
            { userAId: product.userId, userBId: user.id },
          ],
        },
      });
      if (friendship) {
        friendshipStatus = "FRIENDS";
      } else {
        const pendingRequest = await prisma.friendRequest.findFirst({
          where: {
            OR: [
              { senderId: user.id, receiverId: product.userId },
              { senderId: product.userId, receiverId: user.id },
            ],
            status: "PENDING",
          },
        });
        friendshipStatus = pendingRequest ? "PENDING" : null;
      }
    }

    const { likes, bookmarks, ...rest } = product as typeof product & {
      likes?: { id: string }[];
      bookmarks?: { id: string }[];
    };

    return apiResponse({
      ...rest,
      liked: user ? (likes?.length ?? 0) > 0 : undefined,
      bookmarked: user ? (bookmarks?.length ?? 0) > 0 : undefined,
      friendshipStatus: user ? friendshipStatus : undefined,
    });
  }
);

// ---------------------------------------------------------------------------
// PATCH /api/products/[id] — Update product
// ---------------------------------------------------------------------------

export const PATCH = withErrorHandler(
  async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;
    const user = await getAuthUser(request);
    const body = await validateBody(request, updateProductSchema);

    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) {
      return apiError(ErrorCode.NOT_FOUND, "Product not found", 404);
    }
    if (product.userId !== user.id && user.role !== "ADMIN") {
      return apiError(ErrorCode.FORBIDDEN, "Not authorized", 403);
    }

    const updated = await prisma.product.update({
      where: { id },
      data: body,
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

    return apiResponse(updated);
  }
);

// ---------------------------------------------------------------------------
// DELETE /api/products/[id] — Soft delete (ARCHIVED)
// ---------------------------------------------------------------------------

export const DELETE = withErrorHandler(
  async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;
    const user = await getAuthUser(request);

    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) {
      return apiError(ErrorCode.NOT_FOUND, "Product not found", 404);
    }
    if (product.userId !== user.id && user.role !== "ADMIN") {
      return apiError(ErrorCode.FORBIDDEN, "Not authorized", 403);
    }

    await prisma.product.update({
      where: { id },
      data: { status: ProductStatus.ARCHIVED },
    });

    return apiResponse({ deleted: true });
  }
);
