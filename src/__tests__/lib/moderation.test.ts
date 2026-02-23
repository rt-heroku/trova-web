import { describe, it, expect } from "vitest";
import { detectContactInfo, redactText } from "@/lib/moderation";

describe("detectContactInfo", () => {
  it("detects phone numbers", () => {
    const result = detectContactInfo("Call me at +52 55 1234 5678");
    expect(result.hasContactInfo).toBe(true);
    expect(result.matches.length).toBeGreaterThan(0);
  });

  it("detects email addresses", () => {
    const result = detectContactInfo("Email me at test@example.com");
    expect(result.hasContactInfo).toBe(true);
    expect(result.matches).toContain("test@example.com");
  });

  it("detects URLs", () => {
    const result = detectContactInfo("Check https://example.com for details");
    expect(result.hasContactInfo).toBe(true);
  });

  it("detects social media handles", () => {
    const result = detectContactInfo("Find me on instagram: @luxurydealer");
    expect(result.hasContactInfo).toBe(true);
  });

  it("detects domain-like patterns", () => {
    const result = detectContactInfo("Visit myshop.com");
    expect(result.hasContactInfo).toBe(true);
  });

  it("returns clean text unchanged", () => {
    const result = detectContactInfo("Beautiful Rolex Submariner in great condition");
    expect(result.hasContactInfo).toBe(false);
    expect(result.matches).toHaveLength(0);
  });

  it("detects WhatsApp references", () => {
    const result = detectContactInfo("WhatsApp: +52 55 9876 5432");
    expect(result.hasContactInfo).toBe(true);
  });

  it("detects multiple contact types in one message", () => {
    const result = detectContactInfo(
      "Email me at bob@test.com or call +52 55 1234 5678"
    );
    expect(result.hasContactInfo).toBe(true);
    expect(result.matches.length).toBeGreaterThanOrEqual(2);
  });
});

describe("redactText", () => {
  it("replaces email addresses with [redacted]", () => {
    const result = redactText("Contact bob@example.com for more info");
    expect(result).toContain("[redacted]");
    expect(result).not.toContain("bob@example.com");
  });

  it("replaces URLs with [redacted]", () => {
    const result = redactText("Visit https://mysite.com/deals");
    expect(result).toContain("[redacted]");
    expect(result).not.toContain("https://mysite.com");
  });

  it("preserves non-contact text", () => {
    const result = redactText(
      "Beautiful item, email me at bob@gmail.com for details"
    );
    expect(result).toContain("Beautiful item");
    expect(result).toContain("[redacted]");
    expect(result).toContain("for details");
  });

  it("collapses multiple consecutive redactions", () => {
    const result = redactText("Contact test@a.com or visit www.b.com");
    // Should not have too many consecutive [redacted]
    expect(result.match(/\[redacted\]/g)!.length).toBeLessThanOrEqual(3);
  });
});
