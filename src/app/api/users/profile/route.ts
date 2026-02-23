import { z } from "zod";
import { prisma } from "@/lib/db";
import { updateProfileSchema } from "@/lib/validations";
import {
  apiResponse,
  validateBody,
  getAuthUser,
  withErrorHandler,
} from "@/lib/api-helpers";

const extendedProfileSchema = updateProfileSchema.extend({
  avatarType: z.string().max(20).optional(),
});

export const PATCH = withErrorHandler(async (request: Request) => {
  const user = await getAuthUser(request);
  const body = await validateBody(request, extendedProfileSchema);

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: body,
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
      createdAt: true,
      updatedAt: true,
    },
  });

  return apiResponse(updated);
});
