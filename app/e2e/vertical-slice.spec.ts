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

  test("unauthenticated student course API fails closed (401)", async ({ request }) => {
    const res = await request.post("/api/student/shadow/start", {
      data: { courseId: "66666666-6666-4666-8666-666666666666" },
    });
    expect(res.status()).toBe(401);
  });
});
