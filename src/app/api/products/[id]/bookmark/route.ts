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

    const product = await prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product) {
      return apiError(ErrorCode.NOT_FOUND, "Product not found", 404);
    }

    const existing = await prisma.bookmark.findUnique({
      where: {
        userId_productId: { userId: user.id, productId },
      },
    });

    if (existing) {
      await prisma.bookmark.delete({ where: { id: existing.id } });
    } else {
      await prisma.bookmark.create({
        data: { userId: user.id, productId },
      });
    }

    return apiResponse({
      bookmarked: !existing,
    });
  }
);
