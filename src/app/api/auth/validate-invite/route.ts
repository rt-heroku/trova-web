import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const rateLimited = rateLimit(req, "validate-invite", { max: 10, windowMs: 15 * 60 * 1000 });
  if (rateLimited) return rateLimited;

  try {
    const { code } = await req.json();

    if (!code || typeof code !== "string") {
      return NextResponse.json(
        { success: false, error: { message: "Invite code is required" } },
        { status: 400 }
      );
    }

    const invite = await prisma.inviteCode.findUnique({
      where: { code: code.toUpperCase().trim() },
    });

    if (!invite) {
      return NextResponse.json(
        { success: false, error: { message: "Invalid invite code" } },
        { status: 404 }
      );
    }

    if (invite.usedById) {
      return NextResponse.json(
        { success: false, error: { message: "This code has already been used" } },
        { status: 409 }
      );
    }

    if (invite.expiresAt && new Date(invite.expiresAt) < new Date()) {
      return NextResponse.json(
        { success: false, error: { message: "This code has expired" } },
        { status: 410 }
      );
    }

    return NextResponse.json({ success: true, data: { valid: true } });
  } catch {
    return NextResponse.json(
      { success: false, error: { message: "Server error" } },
      { status: 500 }
    );
  }
}
