import { test, expect } from "@playwright/test";

test.describe("Health & static pages", () => {
  test("health endpoint returns 200", async ({ request }) => {
    const res = await request.get("/health");
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body).toHaveProperty("status", "ok");
  });

  test("login page loads", async ({ page }) => {
    await page.goto("/login-access/");
    await expect(page.locator("h1, .brand-name, [type=email]").first()).toBeVisible({ timeout: 5000 });
  });

  test("api-docs loads", async ({ page }) => {
    await page.goto("/api-docs/");
    await expect(page.locator(".api-docs-header")).toBeVisible({ timeout: 10000 });
  });
});
