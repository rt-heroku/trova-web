import { prisma } from "@/lib/db";
import {
  apiResponse,
  apiError,
  getOptionalAuthUser,
  ErrorCode,
  withErrorHandler,
} from "@/lib/api-helpers";

export const GET = withErrorHandler(
  async (
    request: Request,
    { params }: { params: Promise<{ username: string }> }
  ) => {
    const { username } = await params;
    const currentUser = await getOptionalAuthUser(request);

    const user = await prisma.user.findUnique({
      where: { username: username.toLowerCase() },
      select: {
        id: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        avatarType: true,
        bio: true,
        trustScore: true,
        createdAt: true,
        _count: {
          select: {
            products: { where: { status: "ACTIVE" } },
            friendshipsA: true,
            friendshipsB: true,
          },
        },
      },
    });

    if (!user) {
      return apiError(ErrorCode.NOT_FOUND, "User not found", 404);
    }

    // Get recent products
    const recentProducts = await prisma.product.findMany({
      where: { userId: user.id, status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
      take: 6,
      include: {
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        _count: { select: { likes: true } },
      },
    });

    // Check friendship if authenticated
    let areFriends = false;
    if (currentUser && currentUser.id !== user.id) {
      const friendship = await prisma.friendship.findFirst({
        where: {
          OR: [
            { userAId: currentUser.id, userBId: user.id },
            { userAId: user.id, userBId: currentUser.id },
          ],
        },
      });
      areFriends = !!friendship;
    }

    const friendCount = user._count.friendshipsA + user._count.friendshipsB;

    return apiResponse({
      id: user.id,
      username: user.username,
      displayName: areFriends || currentUser?.id === user.id ? user.displayName : null,
      avatarUrl: user.avatarUrl,
      avatarType: user.avatarType,
      bio: user.bio,
      trustScore: user.trustScore,
      createdAt: user.createdAt,
      productCount: user._count.products,
      friendCount,
      recentProducts,
      areFriends,
    });
  }
);
