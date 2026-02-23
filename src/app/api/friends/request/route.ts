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

const sendRequestSchema = z.object({
  receiverId: z.string().min(1, "Receiver ID is required"),
});

// ---------------------------------------------------------------------------
// POST /api/friends/request — Send friend request
// ---------------------------------------------------------------------------

export const POST = withErrorHandler(async (request: Request) => {
  const user = await getAuthUser(request);
  const { receiverId } = await validateBody(request, sendRequestSchema);

  if (receiverId === user.id) {
    return apiError(
      ErrorCode.VALIDATION_ERROR,
      "Cannot send friend request to yourself",
      400
    );
  }

  // Check receiver exists
  const receiver = await prisma.user.findUnique({
    where: { id: receiverId },
  });
  if (!receiver) {
    return apiError(ErrorCode.NOT_FOUND, "User not found", 404);
  }

  // Check not already friends
  const existingFriendship = await prisma.friendship.findFirst({
    where: {
      OR: [
        { userAId: user.id, userBId: receiverId },
        { userAId: receiverId, userBId: user.id },
      ],
    },
  });
  if (existingFriendship) {
    return apiError(ErrorCode.CONFLICT, "Already friends", 409);
  }

  // Check no pending request in either direction
  const existingRequest = await prisma.friendRequest.findFirst({
    where: {
      OR: [
        { senderId: user.id, receiverId, status: "PENDING" },
        { senderId: receiverId, receiverId: user.id, status: "PENDING" },
      ],
    },
  });
  if (existingRequest) {
    return apiError(
      ErrorCode.CONFLICT,
      "Friend request already pending",
      409
    );
  }

  const friendRequest = await prisma.friendRequest.create({
    data: {
      senderId: user.id,
      receiverId,
    },
    include: {
      sender: {
        select: { id: true, username: true, avatarUrl: true },
      },
      receiver: {
        select: { id: true, username: true, avatarUrl: true },
      },
    },
  });

  // Create notification for receiver
  await prisma.notification.create({
    data: {
      userId: receiverId,
      type: "friend_request",
      title: "New Friend Request",
      body: `${user.username} sent you a friend request`,
      data: { requestId: friendRequest.id, senderId: user.id },
    },
  });

  return apiResponse(friendRequest, 201);
});

// ---------------------------------------------------------------------------
// GET /api/friends/request — List pending friend requests
// ---------------------------------------------------------------------------

export const GET = withErrorHandler(async (request: Request) => {
  const user = await getAuthUser(request);
  const url = new URL(request.url);
  const { page, limit, skip } = getPaginationParams(url.searchParams);

  const [requests, total] = await Promise.all([
    prisma.friendRequest.findMany({
      where: {
        receiverId: user.id,
        status: "PENDING",
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      include: {
        sender: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
            avatarType: true,
            trustScore: true,
          },
        },
      },
    }),
    prisma.friendRequest.count({
      where: { receiverId: user.id, status: "PENDING" },
    }),
  ]);

  return apiResponse({
    items: requests,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});
