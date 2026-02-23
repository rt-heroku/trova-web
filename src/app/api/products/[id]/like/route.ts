import { prisma } from "@/lib/db";
import {
  apiResponse,
  apiError,
  getAuthUser,
  ErrorCode,
  withErrorHandler,
} from "@/lib/api-helpers";

export const POST = withErrorHandler(
  async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
    const { id: productId } = await params;
    const user = await getAuthUser(request);

    // Verify product exists
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product) {
      return apiError(ErrorCode.NOT_FOUND, "Product not found", 404);
    }

    // Toggle like
    const existingLike = await prisma.like.findUnique({
      where: {
        userId_productId: { userId: user.id, productId },
      },
    });

    if (existingLike) {
      await prisma.like.delete({ where: { id: existingLike.id } });
    } else {
      await prisma.like.create({
        data: { userId: user.id, productId },
      });
    }

    const count = await prisma.like.count({ where: { productId } });

    return apiResponse({
      liked: !existingLike,
      count,
    });
  }
);
