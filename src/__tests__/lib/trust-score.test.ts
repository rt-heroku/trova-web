import { describe, it, expect } from "vitest";
import { getTrustLevel, getTrustColor } from "@/lib/trust-score";

describe("getTrustLevel", () => {
  it("returns platinum for score >= 90", () => {
    expect(getTrustLevel(90)).toBe("platinum");
    expect(getTrustLevel(100)).toBe("platinum");
  });

  it("returns gold for score >= 70", () => {
    expect(getTrustLevel(70)).toBe("gold");
    expect(getTrustLevel(89)).toBe("gold");
  });

  it("returns silver for score >= 50", () => {
    expect(getTrustLevel(50)).toBe("silver");
    expect(getTrustLevel(69)).toBe("silver");
  });

  it("returns bronze for score >= 30", () => {
    expect(getTrustLevel(30)).toBe("bronze");
    expect(getTrustLevel(49)).toBe("bronze");
  });

  it("returns new for score < 30", () => {
    expect(getTrustLevel(0)).toBe("new");
    expect(getTrustLevel(29)).toBe("new");
  });
});

describe("getTrustColor", () => {
  it("returns emerald for high scores", () => {
    expect(getTrustColor(95)).toBe("emerald");
  });

  it("returns gold for good scores", () => {
    expect(getTrustColor(75)).toBe("gold");
  });

  it("returns amber for medium scores", () => {
    expect(getTrustColor(55)).toBe("amber");
  });

  it("returns red for low scores", () => {
    expect(getTrustColor(20)).toBe("red");
  });
});
