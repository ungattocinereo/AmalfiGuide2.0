import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Keyboard");
  await page.addInitScript(() => localStorage.setItem("cookie-consent", "declined"));
});

test("Escape closes a place and returns to the same spot in the list", async ({ page }) => {
  await page.goto("/places", { waitUntil: "networkidle" });
  const card = page.locator(".g-row-link").nth(10);
  await card.scrollIntoViewIfNeeded();
  const from = await page.evaluate(() => Math.round(window.scrollY));
  expect(from).toBeGreaterThan(0);
  await card.click();
  await page.waitForURL("**/place/**");
  await expect(page.locator(".g-opening")).toHaveCount(0);

  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/places$/);
  await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(from);
});

test("Escape closes a place that is still loading", async ({ page }) => {
  await page.goto("/places", { waitUntil: "networkidle" });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 1500, downloadThroughput: -1, uploadThroughput: -1 });
  await page.locator(".g-row-link").first().click();
  await expect(page.locator(".g-opening h1")).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(page.locator(".g-opening")).toHaveCount(0);
  await page.waitForTimeout(2500);
  await expect(page).toHaveURL(/\/places$/);
});

test("Escape on a place opened from another site stays in the guide", async ({ page, baseURL }) => {
  await page.goto("data:text/html,<title>Another site</title>");
  await page.goto(`${baseURL}/place/church-of-saint-mary-magdalene`, { waitUntil: "networkidle" });
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/places$/);
  await expect(page.locator(".g-row-link").first()).toBeVisible();
});

test("Escape closes a dialog over the place first, then the place", async ({ page }) => {
  await page.goto("/places", { waitUntil: "networkidle" });
  await page.locator(".g-row-link").first().click();
  await page.waitForURL("**/place/**");
  await expect(page.locator(".g-opening")).toHaveCount(0);
  // Stands in for any dialog of the guide: it closes itself on the same key press.
  await page.evaluate(() => {
    const dialog = document.createElement("div");
    dialog.setAttribute("aria-modal", "true");
    document.body.append(dialog);
    document.addEventListener("keydown", () => dialog.remove(), { once: true });
  });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/\/place\//);
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/places$/);
});
