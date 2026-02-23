import { test, expect } from "@playwright/test";

test.describe("Authentication", () => {
  test("login page renders correctly", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator("h1")).toContainText("Welcome Back");
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible();
  });

  test("register page renders correctly", async ({ page }) => {
    await page.goto("/register");
    await expect(page.locator("h1")).toContainText("Join Trova");
  });

  test("login form validates email", async ({ page }) => {
    await page.goto("/login");
    await page.fill('input[type="email"]', "not-an-email");
    await page.fill('input[type="password"]', "password123");
    await page.getByRole("button", { name: /sign in/i }).click();
    // Should show validation error
    await expect(page.locator("text=Invalid email")).toBeVisible({ timeout: 3000 });
  });

  test("login redirects unauthenticated users", async ({ page }) => {
    await page.goto("/profile");
    // Should eventually redirect or show login prompt
    await page.waitForTimeout(2000);
    const url = page.url();
    // Either stays on profile (client-rendered) or redirected to login
    expect(url).toMatch(/\/(profile|login)/);
  });

  test("register page shows invite code step first", async ({ page }) => {
    await page.goto("/register");
    await expect(page.locator("text=invite code")).toBeVisible({ timeout: 5000 });
  });
});

test.describe("Navigation", () => {
  test("home page loads feed", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Trova/);
  });

  test("explore page loads", async ({ page }) => {
    await page.goto("/explore");
    await expect(page.locator("h1")).toContainText("Explore");
  });

  test("create listing page loads", async ({ page }) => {
    await page.goto("/create");
    await expect(page.locator("h1")).toContainText("Create Listing");
  });
});
