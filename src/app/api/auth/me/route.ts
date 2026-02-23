import { prisma } from "@/lib/db";
import {
  apiResponse,
  getAuthUser,
  withErrorHandler,
} from "@/lib/api-helpers";

export const GET = withErrorHandler(async (request: Request) => {
  const user = await getAuthUser(request);

  const fullUser = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    select: {
      id: true,
      email: true,
      username: true,
      displayName: true,
      avatarUrl: true,
      avatarType: true,
      bio: true,
      role: true,
      trustScore: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
      _count: {
        select: {
          products: true,
          likes: true,
          bookmarks: true,
          notifications: { where: { isRead: false } },
        },
      },
    },
  });

  return apiResponse(fullUser);
});
