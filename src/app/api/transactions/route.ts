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
// GET /api/transactions — List user's transactions
// ---------------------------------------------------------------------------

export const GET = withErrorHandler(async (request: Request) => {
  const user = await getAuthUser(request);
  const url = new URL(request.url);
  const { page, limit, skip } = getPaginationParams(url.searchParams);

  const where = {
    OR: [{ buyerId: user.id }, { sellerId: user.id }],
  };

  const [transactions, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      orderBy: { createdAt: "desc" },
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
          select: { id: true, username: true, avatarUrl: true },
        },
        seller: {
          select: { id: true, username: true, avatarUrl: true },
        },
      },
    }),
    prisma.transaction.count({ where }),
  ]);

  const enriched = transactions.map((t) => ({
    ...t,
    otherParty: t.buyerId === user.id ? t.seller : t.buyer,
    role: t.buyerId === user.id ? "buyer" : "seller",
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
// POST /api/transactions — Create offer
// ---------------------------------------------------------------------------

const createOfferSchema = z.object({
  threadId: z.string().min(1),
  productId: z.string().min(1),
  offeredPrice: z.number().positive().max(999_999_999),
  currency: z.string().length(3).default("MXN"),
  message: z.string().max(500).optional(),
});

export const POST = withErrorHandler(async (request: Request) => {
  const user = await getAuthUser(request);
  const body = await validateBody(request, createOfferSchema);

  // Verify product is active
  const product = await prisma.product.findUnique({
    where: { id: body.productId },
  });
  if (!product) {
    return apiError(ErrorCode.NOT_FOUND, "Product not found", 404);
  }
  if (product.status !== "ACTIVE") {
    return apiError(
      ErrorCode.VALIDATION_ERROR,
      "Product is not available",
      400
    );
  }

  // Verify thread exists and user is the buyer
  const thread = await prisma.messageThread.findUnique({
    where: { id: body.threadId },
  });
  if (!thread) {
    return apiError(ErrorCode.NOT_FOUND, "Thread not found", 404);
  }
  if (thread.buyerId !== user.id) {
    return apiError(
      ErrorCode.FORBIDDEN,
      "Only the buyer can make an offer",
      403
    );
  }
  if (thread.productId !== body.productId) {
    return apiError(
      ErrorCode.VALIDATION_ERROR,
      "Thread does not match product",
      400
    );
  }

  // Create transaction
  const transaction = await prisma.transaction.create({
    data: {
      threadId: body.threadId,
      productId: body.productId,
      buyerId: user.id,
      sellerId: thread.sellerId,
      offeredPrice: body.offeredPrice,
      currency: body.currency,
      status: "OFFER_MADE",
    },
    include: {
      product: {
        select: { id: true, title: true, price: true, currency: true },
      },
      buyer: {
        select: { id: true, username: true, avatarUrl: true },
      },
      seller: {
        select: { id: true, username: true, avatarUrl: true },
      },
    },
  });

  // Create status log
  await prisma.transactionStatusLog.create({
    data: {
      transactionId: transaction.id,
      fromStatus: "NONE",
      toStatus: "OFFER_MADE",
      changedBy: user.id,
      note: body.message,
    },
  });

  // Create system message in thread
  await prisma.message.create({
    data: {
      threadId: body.threadId,
      senderId: user.id,
      content: `Offer made: ${body.currency} ${body.offeredPrice.toLocaleString()}${body.message ? ` — "${body.message}"` : ""}`,
      messageType: "OFFER",
    },
  });

  // Update thread
  await prisma.messageThread.update({
    where: { id: body.threadId },
    data: { updatedAt: new Date() },
  });

  // Notify seller
  await prisma.notification.create({
    data: {
      userId: thread.sellerId,
      type: "new_offer",
      title: "New Offer",
      body: `${user.username} made an offer of ${body.currency} ${body.offeredPrice.toLocaleString()} on your listing`,
      data: {
        transactionId: transaction.id,
        threadId: body.threadId,
        productId: body.productId,
      },
    },
  });

  return apiResponse(transaction, 201);
});
