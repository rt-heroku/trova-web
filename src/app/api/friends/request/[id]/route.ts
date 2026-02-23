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

const actionSchema = z.object({
  action: z.enum(["accept", "decline"]),
});

export const PATCH = withErrorHandler(
  async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;
    const user = await getAuthUser(request);
    const { action } = await validateBody(request, actionSchema);

    const friendRequest = await prisma.friendRequest.findUnique({
      where: { id },
      include: {
        sender: {
          select: { id: true, username: true },
        },
      },
    });

    if (!friendRequest) {
      return apiError(ErrorCode.NOT_FOUND, "Friend request not found", 404);
    }

    if (friendRequest.receiverId !== user.id) {
      return apiError(
        ErrorCode.FORBIDDEN,
        "Can only respond to requests sent to you",
        403
      );
    }

    if (friendRequest.status !== "PENDING") {
      return apiError(
        ErrorCode.CONFLICT,
        "Friend request already processed",
        409
      );
    }

    if (action === "accept") {
      // Create friendship and update request in a transaction
      const [updatedRequest, friendship] = await prisma.$transaction([
        prisma.friendRequest.update({
          where: { id },
          data: { status: "ACCEPTED" },
        }),
        prisma.friendship.create({
          data: {
            userAId: friendRequest.senderId,
            userBId: friendRequest.receiverId,
          },
        }),
      ]);

      // Notify the sender
      await prisma.notification.create({
        data: {
          userId: friendRequest.senderId,
          type: "friend_accepted",
          title: "Friend Request Accepted",
          body: `${user.username} accepted your friend request`,
          data: { friendshipId: friendship.id },
        },
      });

      return apiResponse({
        request: updatedRequest,
        friendship,
      });
    } else {
      const updatedRequest = await prisma.friendRequest.update({
        where: { id },
        data: { status: "DECLINED" },
      });

      return apiResponse({ request: updatedRequest });
    }
  }
);
