import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { calculateFeedScore } from "@/lib/feed-algorithm";

describe("calculateFeedScore", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2025-06-15T12:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const emptyContext = {
    friendIds: new Set<string>(),
    transactionPartnerIds: new Set<string>(),
    recentCategories: new Set<string>(),
  };

  it("gives higher score to newer products", () => {
    const recent = calculateFeedScore(
      { createdAt: new Date("2025-06-15T10:00:00Z"), userId: "a", category: "WATCHES" },
      emptyContext
    );
    const older = calculateFeedScore(
      { createdAt: new Date("2025-06-10T12:00:00Z"), userId: "a", category: "WATCHES" },
      emptyContext
    );
    expect(recent).toBeGreaterThan(older);
  });

  it("boosts friends' products by 10", () => {
    const friendContext = {
      friendIds: new Set(["friend1"]),
      transactionPartnerIds: new Set<string>(),
      recentCategories: new Set<string>(),
    };

    const withFriend = calculateFeedScore(
      { createdAt: new Date("2025-06-15T10:00:00Z"), userId: "friend1", category: "WATCHES" },
      friendContext
    );
    const withoutFriend = calculateFeedScore(
      { createdAt: new Date("2025-06-15T10:00:00Z"), userId: "stranger", category: "WATCHES" },
      friendContext
    );
    expect(withFriend - withoutFriend).toBeCloseTo(10, 0);
  });

  it("boosts transaction partners by 3", () => {
    const txContext = {
      friendIds: new Set<string>(),
      transactionPartnerIds: new Set(["partner1"]),
      recentCategories: new Set<string>(),
    };

    const withPartner = calculateFeedScore(
      { createdAt: new Date("2025-06-15T10:00:00Z"), userId: "partner1", category: "WATCHES" },
      txContext
    );
    const without = calculateFeedScore(
      { createdAt: new Date("2025-06-15T10:00:00Z"), userId: "other", category: "WATCHES" },
      txContext
    );
    expect(withPartner - without).toBeCloseTo(3, 0);
  });

  it("boosts recent categories by 2", () => {
    const catContext = {
      friendIds: new Set<string>(),
      transactionPartnerIds: new Set<string>(),
      recentCategories: new Set(["WATCHES"]),
    };

    const matching = calculateFeedScore(
      { createdAt: new Date("2025-06-15T10:00:00Z"), userId: "a", category: "WATCHES" },
      catContext
    );
    const nonMatching = calculateFeedScore(
      { createdAt: new Date("2025-06-15T10:00:00Z"), userId: "a", category: "CARS" },
      catContext
    );
    expect(matching - nonMatching).toBeCloseTo(2, 0);
  });

  it("returns 0 for products older than 7 days with no boosts", () => {
    const score = calculateFeedScore(
      { createdAt: new Date("2025-06-01T12:00:00Z"), userId: "a", category: "WATCHES" },
      emptyContext
    );
    expect(score).toBe(0);
  });
});
