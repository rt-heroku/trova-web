import { test, expect } from "@playwright/test";

test.describe("Feed", () => {
  test("displays feed page content", async ({ page }) => {
    await page.goto("/");
    // Should show either feed content or empty state
    await page.waitForLoadState("networkidle");
    const body = await page.textContent("body");
    expect(body).toBeTruthy();
  });

  test("explore page has search functionality", async ({ page }) => {
    await page.goto("/explore");
    const searchInput = page.locator('input[placeholder*="Search"]');
    await expect(searchInput).toBeVisible({ timeout: 5000 });
  });

  test("create listing has post type selection", async ({ page }) => {
    await page.goto("/create");
    await expect(page.locator("text=For Sale")).toBeVisible();
    await expect(page.locator("text=Looking For")).toBeVisible();
    await expect(page.locator("text=Finder Fee")).toBeVisible();
  });

  test("create listing has category selection", async ({ page }) => {
    await page.goto("/create");
    await expect(page.locator("text=Watches")).toBeVisible();
    await expect(page.locator("text=Handbags")).toBeVisible();
    await expect(page.locator("text=Cars")).toBeVisible();
    await expect(page.locator("text=Jewelry")).toBeVisible();
  });
});
