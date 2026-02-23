import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  formatPrice,
  formatRelativeTime,
  generateInviteCode,
  truncateText,
  getInitials,
  slugify,
  debounce,
  cn,
} from "@/lib/utils";

describe("cn", () => {
  it("merges class names", () => {
    expect(cn("px-4", "py-2")).toBe("px-4 py-2");
  });

  it("resolves tailwind conflicts", () => {
    expect(cn("px-4", "px-8")).toBe("px-8");
  });

  it("handles conditional classes", () => {
    expect(cn("base", false && "hidden", "visible")).toBe("base visible");
  });
});

describe("formatPrice", () => {
  it("formats MXN prices", () => {
    const result = formatPrice(12500, "MXN");
    expect(result).toContain("12,500");
  });

  it("handles string input", () => {
    const result = formatPrice("999.99", "MXN");
    expect(result).toContain("999.99");
  });

  it("handles NaN gracefully", () => {
    expect(formatPrice("abc")).toBe("MXN 0");
  });

  it("defaults to MXN", () => {
    const result = formatPrice(100);
    expect(result).toContain("100");
  });
});

describe("formatRelativeTime", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2025-06-15T12:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns "just now" for recent times', () => {
    expect(formatRelativeTime(new Date())).toBe("just now");
  });

  it("formats minutes", () => {
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
    expect(formatRelativeTime(fiveMinAgo)).toBe("5m ago");
  });

  it("formats hours", () => {
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
    expect(formatRelativeTime(twoHoursAgo)).toBe("2h ago");
  });

  it("formats days", () => {
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    expect(formatRelativeTime(threeDaysAgo)).toBe("3d ago");
  });

  it("accepts string dates", () => {
    const dateStr = new Date(Date.now() - 60 * 1000).toISOString();
    expect(formatRelativeTime(dateStr)).toBe("1m ago");
  });
});

describe("generateInviteCode", () => {
  it("generates 8-character codes", () => {
    const code = generateInviteCode();
    expect(code).toHaveLength(8);
  });

  it("only uses non-ambiguous characters", () => {
    const code = generateInviteCode();
    expect(code).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]+$/);
  });

  it("generates unique codes", () => {
    const codes = new Set(Array.from({ length: 100 }, () => generateInviteCode()));
    expect(codes.size).toBe(100);
  });
});

describe("truncateText", () => {
  it("truncates long text with ellipsis", () => {
    expect(truncateText("Hello world", 5)).toBe("Hello...");
  });

  it("returns short text unchanged", () => {
    expect(truncateText("Hi", 10)).toBe("Hi");
  });

  it("handles exact length", () => {
    expect(truncateText("Hello", 5)).toBe("Hello");
  });
});

describe("getInitials", () => {
  it("extracts initials from two-word name", () => {
    expect(getInitials("Roberto Torres")).toBe("RT");
  });

  it("handles single word name", () => {
    expect(getInitials("madonna")).toBe("MA");
  });

  it("uses first and last for multi-word names", () => {
    expect(getInitials("Ana Maria Torres")).toBe("AT");
  });
});

describe("slugify", () => {
  it("converts to lowercase slug", () => {
    expect(slugify("Hello World!")).toBe("hello-world");
  });

  it("removes diacritics", () => {
    expect(slugify("México City")).toBe("mexico-city");
  });

  it("handles multiple special chars", () => {
    expect(slugify("  Hello---World!!  ")).toBe("hello-world");
  });
});

describe("debounce", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("delays execution", () => {
    const fn = vi.fn();
    const debounced = debounce(fn, 100);

    debounced("test");
    expect(fn).not.toHaveBeenCalled();

    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledWith("test");
  });

  it("resets timer on subsequent calls", () => {
    const fn = vi.fn();
    const debounced = debounce(fn, 100);

    debounced("a");
    vi.advanceTimersByTime(50);
    debounced("b");
    vi.advanceTimersByTime(50);
    expect(fn).not.toHaveBeenCalled();

    vi.advanceTimersByTime(50);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith("b");
  });
});
