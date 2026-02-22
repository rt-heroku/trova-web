import { prisma } from "@/lib/db";
import type { TrustLevel } from "@/types";

// ---------------------------------------------------------------------------
// Trust Score Calculation
// ---------------------------------------------------------------------------

/**
 * Calculate trust score for a user based on:
 * - Account age (0.1 per day)
 * - Friend count (2 per friend)
 * - Completed transactions (10 per transaction)
 * - Disputes (-15 per dispute)
 *
 * Score is clamped to [0, 100].
 */
export async function calculateTrustScore(userId: string): Promise<number> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { createdAt: true },
  });

  if (!user) return 0;

  // Account age in days
  const accountAgeDays = Math.floor(
    (Date.now() - user.createdAt.getTime()) / (1000 * 60 * 60 * 24)
  );

  // Friend count
  const friendCount = await prisma.friendship.count({
    where: {
      OR: [{ userAId: userId }, { userBId: userId }],
    },
  });

  // Completed transactions
  const completedTransactions = await prisma.transaction.count({
    where: {
      OR: [{ buyerId: userId }, { sellerId: userId }],
      status: "COMPLETED",
    },
  });

  // Disputes
  const disputes = await prisma.transaction.count({
    where: {
      OR: [{ buyerId: userId }, { sellerId: userId }],
      status: "DISPUTED",
    },
  });

  const rawScore =
    accountAgeDays * 0.1 +
    friendCount * 2 +
    completedTransactions * 10 -
    disputes * 15;

  return Math.min(100, Math.max(0, Math.round(rawScore * 10) / 10));
}

// ---------------------------------------------------------------------------
// Trust Level & Color
// ---------------------------------------------------------------------------

/**
 * Map a trust score to a trust level label.
 */
export function getTrustLevel(score: number): TrustLevel {
  if (score >= 90) return "platinum";
  if (score >= 70) return "gold";
  if (score >= 50) return "silver";
  if (score >= 30) return "bronze";
  return "new";
}

/**
 * Map a trust score to a Tailwind color name for badge display.
 */
export function getTrustColor(score: number): string {
  if (score >= 90) return "emerald";
  if (score >= 70) return "gold";
  if (score >= 50) return "amber";
  return "red";
}

// ---------------------------------------------------------------------------
// Update Trust Score in DB
// ---------------------------------------------------------------------------

/**
 * Recalculate and persist the trust score for a user.
 * Returns the new score.
 */
export async function updateUserTrustScore(userId: string): Promise<number> {
  const score = await calculateTrustScore(userId);

  await prisma.user.update({
    where: { id: userId },
    data: { trustScore: score },
  });

  return score;
}
