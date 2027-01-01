import { expect, test } from "@playwright/test";

test.describe("Darsyar Core Public, RTL, Zero-SVG & Mobile Vertical Slice", () => {
  test("landing page renders Persian RTL, zero decorative SVGs, and respects reduced-motion", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");

    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: /مشاهده کاتالوگ دروس/ })).toBeVisible();

    // Under prefers-reduced-motion: reduce, hero MUST render static WebP poster, NOT <video>
    await expect(page.locator("video")).toHaveCount(0);
    await expect(page.locator('img[src="/media/hero-study.webp"]')).toBeVisible();

    // Zero decorative SVGs (only functional Lucide icons allowed)
    const decorativeSvgs = await page.locator("svg:not(.lucide)").count();
    expect(decorativeSvgs).toBe(0);

    // Primary CTA meets >= 44px touch target height
    const ctaBox = await page.getByRole("link", { name: /مشاهده کاتالوگ دروس/ }).boundingBox();
    expect(ctaBox?.height ?? 0).toBeGreaterThanOrEqual(44);

    expect(consoleErrors).toEqual([]);
  });

  test("catalog page renders cleanly with zero decorative SVGs and accessible navigation", async ({
    page,
  }) => {
    await page.goto("/catalog");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const decorativeSvgs = await page.locator("svg:not(.lucide)").count();
    expect(decorativeSvgs).toBe(0);
  });

  test("student login and professor invite registration forms expose proper labels", async ({
    page,
  }) => {
    await page.goto("/auth/login");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("button", { name: /ورود/ })).toBeVisible();

    await page.goto("/professor/register");
    await expect(page.getByLabel("کد تأیید اختصاصی استاد")).toBeVisible();
    await expect(page.getByRole("button", { name: /تأیید کد و ایجاد حساب استاد/ })).toBeVisible();
  });

  test("professor registration announces the RPC's pending-review outcome", async ({ page }) => {
    const pendingMessage = "حساب استاد ایجاد شد؛ ۱ درخواست تدریس برای بررسی مدیر ثبت شد.";
    await page.route("**/auth/v1/signup**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
          aud: "authenticated",
          role: "authenticated",
          email: "professor@example.test",
          app_metadata: { provider: "email", providers: ["email"] },
          user_metadata: {},
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }),
      });
    });
    await page.route("**/rest/v1/profiles**", async (route) => {
      await route.fulfill({ status: 201, body: "" });
    });
    await page.route("**/rest/v1/rpc/redeem_professor_invite**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, message: pendingMessage }),
      });
    });

    await page.goto("/professor/register");
    await page.getByLabel("کد تأیید اختصاصی استاد").fill("TEST-PROFESSOR-CODE");
    await page.getByLabel("نام و نام خانوادگی استاد").fill("استاد آزمایشی");
    await page.getByLabel("شماره موبایل").fill("09120000004");
    await page.getByLabel("ایمیل").fill("professor@example.test");
    await page.getByLabel("رمز عبور").fill("local-test-password");
    await page.getByRole("button", { name: /تأیید کد و ایجاد حساب استاد/ }).click();

    await expect(page.getByRole("status")).toHaveText(pendingMessage);
  });

  test("unauthenticated student course API fails closed (401)", async ({ request }) => {
    const res = await request.post("/api/student/shadow/start", {
      data: { courseId: "66666666-6666-4666-8666-666666666666" },
    });
    expect(res.status()).toBe(401);
  });
});
