import { describe, it, expect } from "vitest";
import {
  loginSchema,
  registerSchema,
  createProductSchema,
} from "@/lib/validations";

describe("loginSchema", () => {
  it("accepts valid login data", () => {
    const result = loginSchema.safeParse({
      email: "test@example.com",
      password: "password123",
    });
    expect(result.success).toBe(true);
  });

  it("rejects invalid email", () => {
    const result = loginSchema.safeParse({
      email: "not-an-email",
      password: "password123",
    });
    expect(result.success).toBe(false);
  });

  it("rejects short password", () => {
    const result = loginSchema.safeParse({
      email: "test@example.com",
      password: "12345",
    });
    expect(result.success).toBe(false);
  });
});

describe("registerSchema", () => {
  it("accepts valid registration data", () => {
    const result = registerSchema.safeParse({
      email: "new@example.com",
      password: "Secure1pass",
      username: "testuser",
      displayName: "Test User",
      inviteCode: "ABCD1234",
    });
    expect(result.success).toBe(true);
  });

  it("rejects short username", () => {
    const result = registerSchema.safeParse({
      email: "new@example.com",
      password: "Secure1pass",
      username: "ab",
      displayName: "Test",
      inviteCode: "ABCD1234",
    });
    expect(result.success).toBe(false);
  });

  it("requires invite code", () => {
    const result = registerSchema.safeParse({
      email: "new@example.com",
      password: "Secure1pass",
      username: "testuser",
      displayName: "Test",
    });
    expect(result.success).toBe(false);
  });

  it("rejects password without uppercase", () => {
    const result = registerSchema.safeParse({
      email: "new@example.com",
      password: "nouppercase1",
      username: "testuser",
      displayName: "Test",
      inviteCode: "ABCD1234",
    });
    expect(result.success).toBe(false);
  });
});

describe("createProductSchema", () => {
  it("accepts valid product data", () => {
    const result = createProductSchema.safeParse({
      title: "Rolex Submariner 2023",
      description: "Like new condition",
      price: 285000,
      currency: "MXN",
      category: "WATCHES",
      postType: "PRODUCT",
      condition: "LIKE_NEW",
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing title", () => {
    const result = createProductSchema.safeParse({
      price: 100,
      currency: "MXN",
      category: "WATCHES",
      postType: "PRODUCT",
    });
    expect(result.success).toBe(false);
  });

  it("rejects negative price", () => {
    const result = createProductSchema.safeParse({
      title: "Test Product",
      price: -100,
      currency: "MXN",
      category: "WATCHES",
      postType: "PRODUCT",
    });
    expect(result.success).toBe(false);
  });
});
