import { test, expect } from "@playwright/test";
test("keyboard, group approval, budget change, invite and account persistence", async ({
  page,
  browser,
  baseURL,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.route("**/api/rates", (route) =>
    route.fulfill({
      json: {
        rates: { provider: "CoinGecko", USD: 0.25, NGN: 400, at: Date.now() },
      },
    }),
  );
  await page.goto("/plan");
  await expect(page.getByText(/free plans left today/)).toBeVisible({
    timeout: 15000,
  });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Connect wallet").click();
  await expect(button("Connect Freighter")).toBeVisible();
  await page.keyboard.press("Escape");
  await button("Pricing").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await button("Dinner").click();
  await expect(button("Make a plan")).toBeEnabled();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: /Dinner in/ })).toBeVisible({
    timeout: 35000,
  });
  const visitor = await browser.newPage({ baseURL });
  await visitor.goto(page.url());
  await visitor.getByRole("button", { name: "Join plan" }).click();
  await visitor.getByLabel("Your display name").fill("Ada");
  await visitor.getByLabel("Your maximum").fill("65");
  await visitor.getByText("Save response").click();
  await expect(visitor.getByText("Ada (you)")).toBeVisible();
  await expect(visitor.getByText("Fill with demo guests")).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("Ada", { exact: true })).toBeVisible();
  await button("Fill with demo guests").click();
  await expect(page.locator(".receipt h3")).toHaveText("315 XLM");
  await page.getByLabel("Estimate currency").selectOption("USD");
  await expect(page.locator(".receipt h3")).toHaveText("$78.75");
  await page.getByLabel("Estimate currency").selectOption("NGN");
  await expect(page.locator(".receipt h3")).toHaveText("₦126,000.00");
  await page.getByText("Drop out").first().click();
  await expect(page.locator(".receipt h3")).toHaveText("₦82,000.00");
  await button("Sign in").click();
  await page.getByText("Create account").click();
  const name = "qa" + Date.now();
  await page.getByLabel("Username").fill(name);
  await page.getByLabel("Password").fill(name + "-local");
  await button("Create account").click();
  await expect(button(name)).toBeVisible();
  await page.reload();
  await expect(button(name)).toBeVisible();
  await expect(page.getByLabel("Estimate currency")).toHaveValue("NGN");
  await visitor.close();
  expect(errors).toEqual([]);
});
test("touch sizes, narrow screens, keyboard and desktop", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ baseURL, hasTouch: true });
  await page.route("**/api/rates", (route) =>
    route.fulfill({
      json: {
        rates: { provider: "CoinGecko", USD: 0.25, NGN: 400, at: Date.now() },
      },
    }),
  );
  await page.goto("/plan");
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByText(/free plans left today/)).toBeVisible();
  await page.getByRole("button", { name: "More examples" }).tap();
  await expect(
    page.locator('.examples svg[data-drawing][aria-hidden="true"]'),
  ).toHaveCount(7);
  await page
    .locator(".examples")
    .screenshot({ path: "test-results/outings.png" });
  await page.getByRole("button", { name: "Fewer examples" }).tap();
  for (const width of [320, 360, 390, 430, 600, 820, 1440]) {
    await page.setViewportSize({ width, height: width > 900 ? 920 : 810 });
    await expect(page.locator("h1")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
    expect(
      await page
        .locator("button:visible")
        .evaluateAll((bs) =>
          bs
            .filter(
              (b) =>
                b.getBoundingClientRect().height < 44 ||
                b.getBoundingClientRect().width < 44,
            )
            .map((b) => b.textContent),
        ),
    ).toEqual([]);
    if ([320, 390, 1440].includes(width))
      await page.screenshot({
        path: "test-results/view-" + width + ".png",
        fullPage: true,
      });
  }
  const theme = page.getByRole("button", {
    name: "Toggle light and dark theme",
  });
  await expect(page.locator("body")).toHaveCSS("color-scheme", "light");
  await theme.tap();
  await page.reload();
  await expect(page.locator("body")).toHaveCSS("color-scheme", "dark");
  await page.screenshot({ path: "test-results/night.png", fullPage: true });
  await page.setViewportSize({ width: 320, height: 750 });
  await page.getByText("Dinner", { exact: true }).tap();
  await page.getByText("Make a plan").tap();
  await expect(page.locator(".receipt")).toBeVisible({ timeout: 30000 });
  await expect(page.locator("body")).toHaveCSS("color-scheme", "dark");
  await page.screenshot({
    path: "test-results/night-plan.png",
    fullPage: true,
  });
  await theme.tap();
  await expect(page.locator("body")).toHaveCSS("color-scheme", "light");
  for (const width of [320, 360, 390, 430, 600, 820, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
    if (width === 1440)
      await page.screenshot({ path: "test-results/plan.png", fullPage: true });
  }
  await page.close();
});
