import { prisma } from "@/lib/db";
import {
  apiResponse,
  getAuthUser,
  getPaginationParams,
  withErrorHandler,
} from "@/lib/api-helpers";

export const GET = withErrorHandler(async (request: Request) => {
  const user = await getAuthUser(request);
  const url = new URL(request.url);
  const { page, limit, skip } = getPaginationParams(url.searchParams);

  const [friendshipsA, friendshipsB] = await Promise.all([
    prisma.friendship.findMany({
      where: { userAId: user.id },
      include: {
        userB: {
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
    prisma.friendship.findMany({
      where: { userBId: user.id },
      include: {
        userA: {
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
  ]);

  const friends = [
    ...friendshipsA.map((f) => ({
      friendshipId: f.id,
      ...f.userB,
      since: f.createdAt,
    })),
    ...friendshipsB.map((f) => ({
      friendshipId: f.id,
      ...f.userA,
      since: f.createdAt,
    })),
  ];

  // Sort by username, paginate in-memory (friends list is typically small)
  friends.sort((a, b) => a.username.localeCompare(b.username));
  const total = friends.length;
  const paginated = friends.slice(skip, skip + limit);

  return apiResponse({
    items: paginated,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});
