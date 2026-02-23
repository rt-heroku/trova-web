import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  apiResponse,
  apiError,
  validateBody,
  getAuthUser,
  getPaginationParams,
  ErrorCode,
  withErrorHandler,
} from "@/lib/api-helpers";

// ---------------------------------------------------------------------------
// GET /api/messages/threads — List message threads
// ---------------------------------------------------------------------------

export const GET = withErrorHandler(async (request: Request) => {
  const user = await getAuthUser(request);
  const url = new URL(request.url);
  const { page, limit, skip } = getPaginationParams(url.searchParams);

  const where = {
    OR: [{ buyerId: user.id }, { sellerId: user.id }],
  };

  const [threads, total] = await Promise.all([
    prisma.messageThread.findMany({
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
            status: true,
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
            avatarUrl: true,
            avatarType: true,
          },
        },
        seller: {
          select: {
            id: true,
            username: true,
            avatarUrl: true,
            avatarType: true,
          },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            id: true,
            content: true,
            senderId: true,
            messageType: true,
            createdAt: true,
          },
        },
      },
    }),
    prisma.messageThread.count({ where }),
  ]);

  // Add unread indicator — count messages not sent by current user
  // that are newer than the user's last message in the thread
  const enrichedThreads = await Promise.all(
    threads.map(async (thread) => {
      const unreadCount = await prisma.message.count({
        where: {
          threadId: thread.id,
          senderId: { not: user.id },
          // Simple unread: for now count all messages not by the current user
          // A proper read-receipt system would use a separate read cursor table
        },
      });

      const otherUser =
        thread.buyerId === user.id ? thread.seller : thread.buyer;
      const lastMessage = thread.messages[0] ?? null;

      return {
        id: thread.id,
        product: thread.product,
        otherUser,
        lastMessage,
        unreadCount,
        isActive: thread.isActive,
        createdAt: thread.createdAt,
        updatedAt: thread.updatedAt,
      };
    })
  );

  return apiResponse({
    items: enrichedThreads,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

// ---------------------------------------------------------------------------
// POST /api/messages/threads — Create or get thread
// ---------------------------------------------------------------------------

const createThreadSchema = z.object({
  productId: z.string().min(1, "Product ID is required"),
  sellerId: z.string().min(1, "Seller ID is required"),
});

export const POST = withErrorHandler(async (request: Request) => {
  const user = await getAuthUser(request);
  const { productId, sellerId } = await validateBody(
    request,
    createThreadSchema
  );

  if (sellerId === user.id) {
    return apiError(
      ErrorCode.VALIDATION_ERROR,
      "Cannot create a thread with yourself",
      400
    );
  }

  // Verify product exists and seller owns it
  const product = await prisma.product.findUnique({
    where: { id: productId },
  });
  if (!product) {
    return apiError(ErrorCode.NOT_FOUND, "Product not found", 404);
  }
  if (product.userId !== sellerId) {
    return apiError(
      ErrorCode.VALIDATION_ERROR,
      "Seller does not own this product",
      400
    );
  }

  // Check for existing thread
  const existing = await prisma.messageThread.findUnique({
    where: {
      productId_buyerId_sellerId: {
        productId,
        buyerId: user.id,
        sellerId,
      },
    },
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
        select: { id: true, username: true, avatarUrl: true },
      },
      seller: {
        select: { id: true, username: true, avatarUrl: true },
      },
    },
  });

  if (existing) {
    return apiResponse(existing);
  }

  const thread = await prisma.messageThread.create({
    data: {
      productId,
      buyerId: user.id,
      sellerId,
    },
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
        select: { id: true, username: true, avatarUrl: true },
      },
      seller: {
        select: { id: true, username: true, avatarUrl: true },
      },
    },
  });

  return apiResponse(thread, 201);
});
