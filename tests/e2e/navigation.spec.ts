import { expect, test, type CDPSession, type Page } from "@playwright/test";

test.beforeEach(async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "Touch navigation");
  await page.addInitScript(() => localStorage.setItem("cookie-consent", "declined"));
  await page.goto("/places", { waitUntil: "networkidle" });
});

/** A network slow enough to see what the guest sees while a page loads. */
async function slowNetwork(page: Page): Promise<CDPSession> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 1500, downloadThroughput: -1, uploadThroughput: -1 });
  return cdp;
}

test("a card opens its place at once and never scrolls the list", async ({ page }) => {
  await page.evaluate(() => window.scrollTo(0, 2000));
  await slowNetwork(page);
  await page.evaluate(() => {
    const seen: number[] = [];
    Object.assign(window, { seen });
    window.addEventListener("scroll", () => seen.push(Math.round(window.scrollY)));
  });
  const card = page.locator(".g-row-link").nth(10);
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(100);
  const from = await page.evaluate(() => {
    (window as unknown as { seen: number[] }).seen.length = 0;
    return Math.round(window.scrollY);
  });

  await card.tap();
  await expect(page.locator(".g-opening h1")).toBeVisible({ timeout: 800 });
  await page.waitForURL("**/place/**");
  await expect(page.locator(".g-opening")).toHaveCount(0);
  // At most one jump, out of sight, when the page takes over.
  expect(await page.evaluate(() => (window as unknown as { seen: number[] }).seen.filter((y) => y !== 0))).toEqual([]);

  await page.goBack();
  await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(from);
});

test("a tab answers at once, also when the finger slips", async ({ page }) => {
  const cdp = await slowNetwork(page);
  const tab = page.locator('.g-tabs a[href="/greg"]');
  const box = (await tab.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + 15;
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  for (const dy of [8, 16, 25]) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y + dy }] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });

  await expect(tab).toHaveAttribute("aria-current", "page", { timeout: 500 });
  await page.waitForURL("**/greg");
});

test("tabs change without the network, and Back returns to the same spot", async ({ page, context }) => {
  await page.evaluate(() => window.scrollTo(0, 1500));
  await context.setOffline(true);
  for (const [href, heading] of [["/info", "Getting around"], ["/list", "Checklist"], ["/", "toDAY"], ["/greg", "Greg"]]) {
    await page.locator(`.g-tabs a[href="${href}"]`).tap();
    await expect(page.locator("#guide-content h1").first()).toContainText(heading, { timeout: 500 });
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  }
  for (let i = 0; i < 4; i++) await page.goBack();
  await expect(page).toHaveURL(/\/places$/);
  await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(1500);
});
