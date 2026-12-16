import { test, expect } from "@playwright/test";
test("landing, rate outage and guest changes", async ({ page }) => {
  await page.route("**/api/rates", (route) =>
    route.fulfill({ json: { rates: null } }),
  );
  await page.goto("/");
  await expect(page.getByText(/Live rates unavailable/)).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.locator(".endcap img").scrollIntoViewIfNeeded();
  await page.evaluate(() =>
    Promise.all(Array.from(document.images, (image) => image.decode())),
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  for (const width of [320, 360, 390, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: width < 760 ? 840 : 940 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    if ([320, 390, 1440].includes(width))
      await page.screenshot({
        path: "test-results/start-" + width + ".png",
        fullPage: true,
      });
  }
  await page.getByRole("button", { name: "Remove guest" }).click();
  await expect(page.locator(".sum")).toHaveText("51.25 XLM");
  await page.getByText("Open this dinner").click();
  await expect(page.getByLabel("Describe your group outing")).toHaveValue(
    /70 XLM/,
  );
  await expect(
    page.locator('option[value="USD"], option:text-is("USD")').first(),
  ).toBeDisabled();
});
