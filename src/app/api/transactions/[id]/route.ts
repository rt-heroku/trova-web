import { z } from "zod";
import { TransactionStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  apiResponse,
  apiError,
  validateBody,
  getAuthUser,
  ErrorCode,
  withErrorHandler,
} from "@/lib/api-helpers";

// ---------------------------------------------------------------------------
// Transaction state machine
// ---------------------------------------------------------------------------

type StatusTransition = {
  allowed: TransactionStatus[];
  role: ("buyer" | "seller" | "admin")[];
};

const STATE_MACHINE: Record<TransactionStatus, StatusTransition[]> = {
  OFFER_MADE: [
    { allowed: ["OFFER_ACCEPTED", "OFFER_DECLINED", "OFFER_COUNTERED"], role: ["seller"] },
    { allowed: ["CANCELLED"], role: ["buyer"] },
  ],
  OFFER_ACCEPTED: [
    { allowed: ["PAYMENT_UPLOADED"], role: ["buyer"] },
    { allowed: ["CANCELLED"], role: ["buyer", "seller"] },
  ],
  OFFER_DECLINED: [],
  OFFER_COUNTERED: [
    { allowed: ["OFFER_ACCEPTED"], role: ["buyer"] },
    { allowed: ["OFFER_DECLINED", "CANCELLED"], role: ["buyer"] },
  ],
  PAYMENT_UPLOADED: [
    { allowed: ["PAYMENT_VERIFIED"], role: ["admin"] },
    { allowed: ["CANCELLED"], role: ["admin"] },
    { allowed: ["DISPUTED"], role: ["buyer", "seller"] },
  ],
  PAYMENT_VERIFIED: [
    { allowed: ["SHIPPED"], role: ["seller"] },
    { allowed: ["CANCELLED"], role: ["admin"] },
    { allowed: ["DISPUTED"], role: ["buyer", "seller"] },
  ],
  SHIPPED: [
    { allowed: ["DELIVERED"], role: ["buyer"] },
    { allowed: ["DISPUTED"], role: ["buyer", "seller"] },
  ],
  DELIVERED: [
    { allowed: ["COMPLETED"], role: ["admin", "buyer"] },
    { allowed: ["DISPUTED"], role: ["buyer", "seller"] },
  ],
  COMPLETED: [],
  CANCELLED: [],
  DISPUTED: [
    { allowed: ["COMPLETED", "CANCELLED"], role: ["admin"] },
  ],
};

function canTransition(
  currentStatus: TransactionStatus,
  newStatus: TransactionStatus,
  userRole: "buyer" | "seller" | "admin"
): boolean {
  const transitions = STATE_MACHINE[currentStatus] ?? [];
  return transitions.some(
    (t) => t.allowed.includes(newStatus) && t.role.includes(userRole)
  );
}

// ---------------------------------------------------------------------------
// GET /api/transactions/[id] — Transaction detail
// ---------------------------------------------------------------------------

export const GET = withErrorHandler(
  async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;
    const user = await getAuthUser(request);

    const transaction = await prisma.transaction.findUnique({
      where: { id },
      include: {
        product: {
          select: {
            id: true,
            title: true,
            price: true,
            currency: true,
            images: {
              orderBy: { sortOrder: "asc" },
              take: 4,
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
          orderBy: { createdAt: "asc" },
          include: {
            changer: {
              select: { id: true, username: true },
            },
          },
        },
      },
    });

    if (!transaction) {
      return apiError(ErrorCode.NOT_FOUND, "Transaction not found", 404);
    }

    const isParticipant =
      transaction.buyerId === user.id ||
      transaction.sellerId === user.id ||
      user.role === "ADMIN";

    if (!isParticipant) {
      return apiError(ErrorCode.FORBIDDEN, "Not authorized", 403);
    }

    return apiResponse({
      ...transaction,
      role:
        transaction.buyerId === user.id
          ? "buyer"
          : transaction.sellerId === user.id
            ? "seller"
            : "admin",
    });
  }
);

// ---------------------------------------------------------------------------
// PATCH /api/transactions/[id] — Update transaction status
// ---------------------------------------------------------------------------

const updateStatusSchema = z.object({
  status: z.nativeEnum(TransactionStatus),
  note: z.string().max(500).optional(),
  paymentProofUrl: z.string().url().optional(),
  trackingNumber: z.string().max(100).optional(),
  agreedPrice: z.number().positive().optional(),
  cancelReason: z.string().max(500).optional(),
});

export const PATCH = withErrorHandler(
  async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;
    const user = await getAuthUser(request);
    const body = await validateBody(request, updateStatusSchema);

    const transaction = await prisma.transaction.findUnique({
      where: { id },
      include: {
        thread: true,
        product: { select: { title: true } },
      },
    });

    if (!transaction) {
      return apiError(ErrorCode.NOT_FOUND, "Transaction not found", 404);
    }

    // Determine user's role in this transaction
    let userRole: "buyer" | "seller" | "admin";
    if (user.role === "ADMIN") {
      userRole = "admin";
    } else if (transaction.buyerId === user.id) {
      userRole = "buyer";
    } else if (transaction.sellerId === user.id) {
      userRole = "seller";
    } else {
      return apiError(ErrorCode.FORBIDDEN, "Not authorized", 403);
    }

    // Validate state transition
    if (
      !canTransition(
        transaction.status as TransactionStatus,
        body.status,
        userRole
      )
    ) {
      return apiError(
        ErrorCode.VALIDATION_ERROR,
        `Cannot transition from ${transaction.status} to ${body.status} as ${userRole}`,
        400
      );
    }

    // Build update data
    const updateData: Record<string, unknown> = {
      status: body.status,
    };

    if (body.paymentProofUrl) updateData.paymentProofUrl = body.paymentProofUrl;
    if (body.trackingNumber) updateData.trackingNumber = body.trackingNumber;
    if (body.agreedPrice) updateData.agreedPrice = body.agreedPrice;
    if (body.cancelReason) updateData.cancelReason = body.cancelReason;

    // If offer is accepted and agreedPrice provided, set it
    if (body.status === "OFFER_ACCEPTED" && !body.agreedPrice) {
      updateData.agreedPrice = transaction.offeredPrice;
    }

    const updated = await prisma.transaction.update({
      where: { id },
      data: updateData,
      include: {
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
        transactionId: id,
        fromStatus: transaction.status,
        toStatus: body.status,
        changedBy: user.id,
        note: body.note ?? body.cancelReason,
      },
    });

    // Create system message in thread
    const statusMessages: Record<string, string> = {
      OFFER_ACCEPTED: `Offer accepted${body.agreedPrice ? ` at ${transaction.currency} ${body.agreedPrice.toLocaleString()}` : ""}`,
      OFFER_DECLINED: "Offer declined",
      OFFER_COUNTERED: `Counter offer: ${transaction.currency} ${body.agreedPrice?.toLocaleString() ?? ""}`,
      PAYMENT_UPLOADED: "Payment proof uploaded",
      PAYMENT_VERIFIED: "Payment verified by admin",
      SHIPPED: `Item shipped${body.trackingNumber ? ` (tracking: ${body.trackingNumber})` : ""}`,
      DELIVERED: "Delivery confirmed by buyer",
      COMPLETED: "Transaction completed",
      CANCELLED: `Transaction cancelled${body.cancelReason ? `: ${body.cancelReason}` : ""}`,
      DISPUTED: `Transaction disputed${body.note ? `: ${body.note}` : ""}`,
    };

    await prisma.message.create({
      data: {
        threadId: transaction.threadId,
        senderId: user.id,
        content: statusMessages[body.status] ?? `Status changed to ${body.status}`,
        messageType: "STATUS",
      },
    });

    // Update thread timestamp
    await prisma.messageThread.update({
      where: { id: transaction.threadId },
      data: { updatedAt: new Date() },
    });

    // Notify the other party
    const recipientId =
      transaction.buyerId === user.id
        ? transaction.sellerId
        : transaction.buyerId;

    await prisma.notification.create({
      data: {
        userId: recipientId,
        type: "transaction_update",
        title: "Transaction Update",
        body: `${transaction.product.title}: ${statusMessages[body.status] ?? body.status}`,
        data: {
          transactionId: id,
          threadId: transaction.threadId,
          status: body.status,
        },
      },
    });

    return apiResponse(updated);
  }
);
