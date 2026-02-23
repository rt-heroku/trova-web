import { z } from "zod";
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
// Contact info detection (basic moderation)
// ---------------------------------------------------------------------------

const CONTACT_PATTERNS = [
  // Phone numbers (various formats)
  /(?:\+?\d{1,3}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,4}/g,
  // Email addresses
  /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
  // URLs
  /https?:\/\/[^\s]+/g,
  // Instagram / social handles in context
  /(?:instagram|ig|insta|whatsapp|telegram|signal|wa\.me)[:\s]*@?[\w.]+/gi,
];

function detectContactInfo(text: string): {
  detected: boolean;
  redacted: string;
  reason: string | null;
} {
  let redacted = text;
  let detected = false;
  const reasons: string[] = [];

  for (const pattern of CONTACT_PATTERNS) {
    const matches = text.match(pattern);
    if (matches) {
      detected = true;
      for (const match of matches) {
        redacted = redacted.replace(match, "[contact info redacted]");
      }
      reasons.push(`Matched pattern: ${pattern.source}`);
    }
  }

  return {
    detected,
    redacted,
    reason: detected ? reasons.join("; ") : null,
  };
}

// ---------------------------------------------------------------------------
// GET /api/messages/threads/[threadId] — Get messages in thread
// ---------------------------------------------------------------------------

export const GET = withErrorHandler(
  async (
    request: Request,
    { params }: { params: Promise<{ threadId: string }> }
  ) => {
    const { threadId } = await params;
    const user = await getAuthUser(request);

    const thread = await prisma.messageThread.findUnique({
      where: { id: threadId },
    });

    if (!thread) {
      return apiError(ErrorCode.NOT_FOUND, "Thread not found", 404);
    }

    if (thread.buyerId !== user.id && thread.sellerId !== user.id) {
      return apiError(ErrorCode.FORBIDDEN, "Not a participant", 403);
    }

    const url = new URL(request.url);
    const limit = Math.min(
      100,
      parseInt(url.searchParams.get("limit") ?? "50", 10) || 50
    );
    const before = url.searchParams.get("before");
    const after = url.searchParams.get("after");

    // Cursor-based pagination for chat
    const where: Record<string, unknown> = { threadId };

    if (before) {
      const cursorMsg = await prisma.message.findUnique({
        where: { id: before },
        select: { createdAt: true },
      });
      if (cursorMsg) {
        where.createdAt = { lt: cursorMsg.createdAt };
      }
    } else if (after) {
      const cursorMsg = await prisma.message.findUnique({
        where: { id: after },
        select: { createdAt: true },
      });
      if (cursorMsg) {
        where.createdAt = { gt: cursorMsg.createdAt };
      }
    }

    const messages = await prisma.message.findMany({
      where,
      orderBy: { createdAt: before ? "desc" : "asc" },
      take: limit,
      include: {
        sender: {
          select: {
            id: true,
            username: true,
            avatarUrl: true,
            avatarType: true,
          },
        },
      },
    });

    // If paginating backwards, reverse to chronological order
    if (before) messages.reverse();

    const hasMore = messages.length === limit;

    return apiResponse({
      messages,
      thread: {
        id: thread.id,
        productId: thread.productId,
        buyerId: thread.buyerId,
        sellerId: thread.sellerId,
        isActive: thread.isActive,
      },
      hasMore,
    });
  }
);

// ---------------------------------------------------------------------------
// POST /api/messages/threads/[threadId] — Send message
// ---------------------------------------------------------------------------

const sendMessageSchema = z.object({
  content: z
    .string()
    .min(1, "Message cannot be empty")
    .max(2000, "Message too long"),
  imageUrl: z.string().url().optional(),
});

export const POST = withErrorHandler(
  async (
    request: Request,
    { params }: { params: Promise<{ threadId: string }> }
  ) => {
    const { threadId } = await params;
    const user = await getAuthUser(request);
    const body = await validateBody(request, sendMessageSchema);

    const thread = await prisma.messageThread.findUnique({
      where: { id: threadId },
    });

    if (!thread) {
      return apiError(ErrorCode.NOT_FOUND, "Thread not found", 404);
    }

    if (thread.buyerId !== user.id && thread.sellerId !== user.id) {
      return apiError(ErrorCode.FORBIDDEN, "Not a participant", 403);
    }

    // Moderation: check for contact info
    const moderation = detectContactInfo(body.content);

    const message = await prisma.message.create({
      data: {
        threadId,
        senderId: user.id,
        content: moderation.detected ? moderation.redacted : body.content,
        originalContent: moderation.detected ? body.content : null,
        imageUrl: body.imageUrl,
        messageType: "USER",
        isFlagged: moderation.detected,
        flagReason: moderation.reason,
      },
      include: {
        sender: {
          select: {
            id: true,
            username: true,
            avatarUrl: true,
            avatarType: true,
          },
        },
      },
    });

    // If flagged, also create a system message
    if (moderation.detected) {
      await prisma.message.create({
        data: {
          threadId,
          senderId: user.id,
          content:
            "A message was flagged for containing contact information. All communications should stay within the platform for your safety.",
          messageType: "SYSTEM",
        },
      });
    }

    // Update thread's updatedAt
    await prisma.messageThread.update({
      where: { id: threadId },
      data: { updatedAt: new Date() },
    });

    // Notify the other participant
    const recipientId =
      thread.buyerId === user.id ? thread.sellerId : thread.buyerId;
    await prisma.notification.create({
      data: {
        userId: recipientId,
        type: "new_message",
        title: "New Message",
        body: `${user.username}: ${body.content.slice(0, 100)}`,
        data: { threadId, messageId: message.id },
      },
    });

    return apiResponse(message, 201);
  }
);
