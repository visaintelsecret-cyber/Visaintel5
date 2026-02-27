import { test, expect } from "@playwright/test";

test.describe("Auth flows", () => {
  test("login with invalid credentials returns error", async ({ request }) => {
    const res = await request.post("/api/auth/login", {
      data: { email: "bad@example.com", password: "wrong" },
    });
    expect(res.status()).toBe(401);
    const body = await res.json();
    expect(body).toHaveProperty("error");
  });

  test("login with missing email returns 400", async ({ request }) => {
    const res = await request.post("/api/auth/login", {
      data: { password: "something" },
    });
    expect(res.status()).toBe(400);
  });

  test("login with invalid email format returns 400", async ({ request }) => {
    const res = await request.post("/api/auth/login", {
      data: { email: "not-an-email", password: "something" },
    });
    expect(res.status()).toBe(400);
  });
});
