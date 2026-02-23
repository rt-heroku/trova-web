import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  apiResponse,
  getAuthUser,
  requireAdmin,
  getPaginationParams,
  validateBody,
  withErrorHandler,
} from "@/lib/api-helpers";

// ---------------------------------------------------------------------------
// GET /api/admin/invites — List invite codes
// ---------------------------------------------------------------------------

export const GET = withErrorHandler(async (request: Request) => {
  const user = await getAuthUser(request);
  requireAdmin(user);

  const url = new URL(request.url);
  const { page, limit, skip } = getPaginationParams(url.searchParams);

  const statusFilter = url.searchParams.get("status"); // available | used | expired
  const search = url.searchParams.get("search")?.toUpperCase().trim();

  // Build where clause
  const now = new Date();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = {};

  if (search) {
    where.code = { contains: search };
  }

  if (statusFilter === "used") {
    where.usedById = { not: null };
  } else if (statusFilter === "available") {
    where.usedById = null;
    where.OR = [
      { expiresAt: null },
      { expiresAt: { gte: now } },
    ];
  } else if (statusFilter === "expired") {
    where.usedById = null;
    where.expiresAt = { lt: now, not: null };
  }

  const [invites, total] = await Promise.all([
    prisma.inviteCode.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      include: {
        createdBy: {
          select: { id: true, username: true },
        },
        usedBy: {
          select: { id: true, username: true, email: true },
        },
      },
    }),
    prisma.inviteCode.count({ where }),
  ]);

  const enriched = invites.map((inv) => ({
    ...inv,
    status: inv.usedById
      ? "used"
      : inv.expiresAt && inv.expiresAt < new Date()
        ? "expired"
        : "available",
  }));

  return apiResponse({
    items: enriched,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

// ---------------------------------------------------------------------------
// POST /api/admin/invites — Generate invite codes
// ---------------------------------------------------------------------------

const generateInvitesSchema = z.object({
  count: z.number().int().min(1).max(50),
  expiresIn: z.number().int().min(1).max(365).optional(), // days
});

function generateCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export const POST = withErrorHandler(async (request: Request) => {
  const user = await getAuthUser(request);
  requireAdmin(user);
  const body = await validateBody(request, generateInvitesSchema);

  const expiresAt = body.expiresIn
    ? new Date(Date.now() + body.expiresIn * 24 * 60 * 60 * 1000)
    : null;

  const codes: string[] = [];
  const existingCodes = new Set(
    (await prisma.inviteCode.findMany({ select: { code: true } })).map(
      (i) => i.code
    )
  );

  // Generate unique codes
  while (codes.length < body.count) {
    const code = generateCode();
    if (!existingCodes.has(code) && !codes.includes(code)) {
      codes.push(code);
    }
  }

  // Bulk create
  const created = await prisma.$transaction(
    codes.map((code) =>
      prisma.inviteCode.create({
        data: {
          code,
          createdById: user.id,
          expiresAt,
        },
      })
    )
  );

  return apiResponse(
    {
      codes: created.map((c) => ({
        id: c.id,
        code: c.code,
        expiresAt: c.expiresAt,
      })),
      count: created.length,
    },
    201
  );
});
