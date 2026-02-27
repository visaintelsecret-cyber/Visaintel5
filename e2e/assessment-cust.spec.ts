import { test, expect } from "@playwright/test";

const TEST_ACCESS_TOKEN = "auth_lnk_test_sample_1234567890ab";

test.describe("Customer Assessment Form", () => {
  test("redirects to access-cust when no token in session", async ({ page }) => {
    await page.goto("/assessment-cust/");
    await expect(page).toHaveURL(/\/access-cust/);
  });

  test("loads form and shows step 1 when valid token in session", async ({
    page,
    context,
  }) => {
    // Seed must have been run: node scripts/seed-sample-assessment.js
    // Validate token first to ensure it exists
    const validateRes = await page.request.post("/api/access-links/validate", {
      data: { token: TEST_ACCESS_TOKEN },
    });
    if (!validateRes.ok) {
      test.skip(true, "Seed not run - run: node scripts/seed-sample-assessment.js");
      return;
    }

    // Set token in sessionStorage then navigate
    await page.goto("/access-cust/");
    await page.evaluate((token) => {
      sessionStorage.setItem("visaintel_access_link_token", token);
      sessionStorage.setItem("visaintel_access_link_expires", new Date(Date.now() + 7200000).toISOString());
      sessionStorage.setItem("visaintel_access_link_id", "test");
    }, TEST_ACCESS_TOKEN);
    await page.goto("/assessment-cust/");

    await expect(page).toHaveURL(/\/assessment-cust/);
    await expect(page.locator(".assessment-step[data-step='1']")).toBeVisible();
    await expect(page.locator(".assessment-step[data-step='1']")).not.toHaveClass(/hidden/);
  });

  test("step navigation works: Next and Previous", async ({ page }) => {
    const validateRes = await page.request.post("/api/access-links/validate", {
      data: { token: TEST_ACCESS_TOKEN },
    });
    if (!validateRes.ok) {
      test.skip(true, "Seed not run - run: node scripts/seed-sample-assessment.js");
      return;
    }

    await page.goto("/access-cust/");
    await page.evaluate((token) => {
      sessionStorage.setItem("visaintel_access_link_token", token);
      sessionStorage.setItem("visaintel_access_link_expires", new Date(Date.now() + 7200000).toISOString());
      sessionStorage.setItem("visaintel_access_link_id", "test");
    }, TEST_ACCESS_TOKEN);
    await page.goto("/assessment-cust/");

    // Step 1 visible
    await expect(page.locator(".assessment-step[data-step='1']")).toBeVisible();

    // Click Next Step -> should show step 2
    await page.getByRole("button", { name: /NEXT STEP/i }).first().click();
    await expect(page.locator(".assessment-step[data-step='2']")).toBeVisible();
    await expect(page.locator(".assessment-step[data-step='1']")).toHaveClass(/hidden/);

    // Click Previous Step -> should show step 1
    await page.getByRole("button", { name: /Previous Step/i }).first().click();
    await expect(page.locator(".assessment-step[data-step='1']")).toBeVisible();
    await expect(page.locator(".assessment-step[data-step='2']")).toHaveClass(/hidden/);
  });

  test("action bar has SAVE DRAFT and NEXT STEP on step 1", async ({ page }) => {
    const validateRes = await page.request.post("/api/access-links/validate", {
      data: { token: TEST_ACCESS_TOKEN },
    });
    if (!validateRes.ok) {
      test.skip(true, "Seed not run - run: node scripts/seed-sample-assessment.js");
      return;
    }

    await page.goto("/access-cust/");
    await page.evaluate((token) => {
      sessionStorage.setItem("visaintel_access_link_token", token);
      sessionStorage.setItem("visaintel_access_link_expires", new Date(Date.now() + 7200000).toISOString());
      sessionStorage.setItem("visaintel_access_link_id", "test");
    }, TEST_ACCESS_TOKEN);
    await page.goto("/assessment-cust/");

    await expect(page.getByRole("button", { name: /SAVE DRAFT/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /NEXT STEP/i })).toBeVisible();
  });

  test("header step nav links switch steps", async ({ page }) => {
    const validateRes = await page.request.post("/api/access-links/validate", {
      data: { token: TEST_ACCESS_TOKEN },
    });
    if (!validateRes.ok) {
      test.skip(true, "Seed not run - run: node scripts/seed-sample-assessment.js");
      return;
    }

    await page.goto("/access-cust/");
    await page.evaluate((token) => {
      sessionStorage.setItem("visaintel_access_link_token", token);
      sessionStorage.setItem("visaintel_access_link_expires", new Date(Date.now() + 7200000).toISOString());
      sessionStorage.setItem("visaintel_access_link_id", "test");
    }, TEST_ACCESS_TOKEN);
    await page.goto("/assessment-cust/");

    // Click "04 Travel" in header
    await page.getByRole("link", { name: /04 Travel/i }).click();
    await expect(page.locator(".assessment-step[data-step='4']")).toBeVisible();
    await expect(page.locator(".assessment-step[data-step='1']")).toHaveClass(/hidden/);

    // Click "01 Identity" in header
    await page.getByRole("link", { name: /01 Identity/i }).click();
    await expect(page.locator(".assessment-step[data-step='1']")).toBeVisible();
  });

  test("can navigate through all 6 steps and reach review", async ({ page }) => {
    const validateRes = await page.request.post("/api/access-links/validate", {
      data: { token: TEST_ACCESS_TOKEN },
    });
    if (!validateRes.ok) {
      test.skip(true, "Seed not run - run: node scripts/seed-sample-assessment.js");
      return;
    }

    await page.goto("/access-cust/");
    await page.evaluate((token) => {
      sessionStorage.setItem("visaintel_access_link_token", token);
      sessionStorage.setItem("visaintel_access_link_expires", new Date(Date.now() + 7200000).toISOString());
      sessionStorage.setItem("visaintel_access_link_id", "test");
    }, TEST_ACCESS_TOKEN);
    await page.goto("/assessment-cust/");

    for (let step = 1; step <= 5; step++) {
      await page.getByRole("button", { name: /NEXT STEP/i }).first().click();
      await expect(page.locator(`.assessment-step[data-step='${step + 1}']`)).toBeVisible();
    }

    // Step 6 (Review) should show SUBMIT APPLICATION
    await expect(page.getByRole("button", { name: /SUBMIT APPLICATION/i })).toBeVisible();
  });
});
