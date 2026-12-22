import { expect, test, type Page } from "@playwright/test";

const consent = (page: Page) => page.addInitScript(() => localStorage.setItem("cookie-consent", "declined"));
const only = (project: "desktop" | "mobile") => test.skip(test.info().project.name !== project, `Only on ${project}`);
const settled = (page: Page) => expect(page.locator(".g-opening")).toHaveCount(0);

for (const [width, height] of [[1512, 850], [1000, 800], [393, 727]]) {
  test(`the cookie notice leaves the main button free at ${width}px`, async ({ page }) => {
    only("desktop");
    await page.setViewportSize({ width, height });
    await page.goto("/place/le-arcate-atrani", { waitUntil: "networkidle" });
    await expect(page.getByRole("dialog", { name: "Cookie consent" })).toBeVisible();
    // Fails when anything lies over the button.
    await page.locator(".g-d-bar .g-btn-main").click({ trial: true });
    const button = (await page.locator(".g-d-bar .g-btn-main").boundingBox())!;
    const notice = (await page.getByRole("dialog", { name: "Cookie consent" }).locator("> div").boundingBox())!;
    const apart = notice.y + notice.height <= button.y || notice.x + notice.width <= button.x;
    expect(apart).toBe(true);
  });
}

test("the arrow keys leaf through the list the place was opened from, Escape returns to it", async ({ page }) => {
  only("desktop");
  await consent(page);
  await page.goto("/places", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Swim" }).click();
  const hrefs = await page.locator(".g-row-link").evaluateAll((links) => links.map((a) => a.getAttribute("href")!));
  expect(hrefs.length).toBeGreaterThan(2);
  await page.locator(".g-row-link").first().click();
  await page.waitForURL(`**${hrefs[0]}`);
  await settled(page);
  await page.keyboard.press("ArrowRight");
  await page.waitForURL(`**${hrefs[1]}`);
  // Two in a row, without waiting for the page in between.
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await page.waitForURL(`**${hrefs[0]}`);
  await settled(page);
  await page.keyboard.press("ArrowLeft");
  await page.waitForURL(`**${hrefs[hrefs.length - 1]}`);
  await settled(page);
  await expect(page.locator(".g-prose")).not.toBeEmpty();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/places$/);
  await expect(page.locator(".g-row-link")).toHaveCount(hrefs.length);
});

test("Escape right after an arrow key returns to the list, also on a slow network", async ({ page }) => {
  only("desktop");
  await consent(page);
  await page.goto("/places", { waitUntil: "networkidle" });
  await page.locator(".g-row-link").first().click();
  await page.waitForURL("**/place/**");
  await settled(page);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 1500, downloadThroughput: -1, uploadThroughput: -1 });
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(3000);
  await expect(page).toHaveURL(/\/places$/);
  await settled(page);
});

test("a place taken off the list by accident can be put back", async ({ page }) => {
  await consent(page);
  await page.goto("/places", { waitUntil: "networkidle" });
  const save = page.locator(".g-save").first();
  await save.click();
  await expect(save).toHaveAttribute("aria-pressed", "true");
  await save.click();
  await expect(save).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(save).toHaveAttribute("aria-pressed", "true");
});

test("a request keeps what was typed when it is closed", async ({ page }) => {
  await consent(page);
  await page.goto("/greg", { waitUntil: "networkidle" });
  const open = () => page.getByRole("button", { name: /Taxi and transfer/ }).first().click();
  await open();
  await page.locator(".g-note").fill("Two big suitcases");
  await page.locator('input[autocomplete="name"]').fill("Ann");
  await page.getByRole("button", { name: "4", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator(".g-note")).toHaveCount(0);
  await page.reload({ waitUntil: "networkidle" });
  await open();
  await expect(page.locator(".g-note")).toHaveValue("Two big suitcases");
  await expect(page.locator('input[autocomplete="name"]')).toHaveValue("Ann");
  await expect(page.getByRole("button", { name: "4", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("the last hour before closing is counted in minutes", async ({ page }) => {
  await consent(page);
  // Le Arcate closes at 22:30, Atrani is on UTC+2 in July.
  await page.clock.setFixedTime(new Date("2026-07-15T19:50:00Z"));
  await page.goto("/place/le-arcate-atrani");
  await expect(page.locator(".g-fact .g-soon")).toHaveText("Closes in 40 min");
});

test("the photo opens over the screen and closes back to the place", async ({ page }) => {
  await consent(page);
  await page.goto("/places", { waitUntil: "networkidle" });
  await page.locator(".g-row-link").first().click();
  await page.waitForURL("**/place/**");
  await settled(page);
  const url = page.url();
  const photo = page.locator(".g-photo");
  for (const close of [() => page.keyboard.press("Escape"), () => page.goBack(), () => photo.getByRole("button").click(), () => photo.click({ position: { x: 20, y: 300 } })]) {
    await page.locator(".g-zoom").click();
    await expect(photo).toBeVisible();
    await close();
    await expect(photo).toHaveCount(0);
    await expect(page).toHaveURL(url);
    await expect(page.locator(".g-prose")).toBeVisible();
  }
  await page.goBack();
  await expect(page).toHaveURL(/\/places$/);
});

test("a list travels by link", async ({ page, browser, baseURL }) => {
  await consent(page);
  await page.addInitScript(() => {
    localStorage.setItem("amalfi.saved", '["duomo","gods"]');
    Object.defineProperty(navigator, "share", { value: async (data: { url: string }) => Object.assign(window, { shared: data.url }) });
  });
  await page.goto("/list", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Share my list" }).click();
  const url = await page.evaluate(() => (window as unknown as { shared: string }).shared);
  expect(url).toBe(`${baseURL}/list?places=duomo,gods`);

  const friend = await browser.newPage();
  await consent(friend);
  await friend.goto(`${url},nonsense`, { waitUntil: "networkidle" });
  await expect(friend.getByRole("heading", { name: "A list shared with you" })).toBeVisible();
  await friend.getByRole("button", { name: "Language" }).click();
  await friend.getByRole("button", { name: "Italiano" }).click();
  await friend.getByRole("button", { name: "Aggiungi questi luoghi alla mia lista" }).click();
  await expect(friend.getByRole("heading", { name: "Una lista condivisa con te" })).toHaveCount(0);
  await expect(friend).toHaveURL(/\/it\/list$/);
  expect(await friend.evaluate(() => localStorage.getItem("amalfi.saved"))).toBe('["duomo","gods"]');
  await friend.close();
});

test("the language changes on the place itself", async ({ page }) => {
  await consent(page);
  await page.goto("/place/le-arcate-atrani", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Language" }).click();
  const menu = page.locator(".g-langs");
  for (const name of ["English", "Русский"]) await menu.getByRole("button", { name }).click({ trial: true });
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(page).toHaveURL(/le-arcate-atrani$/);
  await page.getByRole("button", { name: "Language" }).click();
  await menu.getByRole("button", { name: "Русский" }).click();
  await expect(page).toHaveURL(/\/ru\/place\/le-arcate-atrani$/);
  await expect(page.locator(".g-d-bar")).toContainText("Проложить маршрут");
});

test("the screen stays on only while a trail map is in view", async ({ page }) => {
  await consent(page);
  await page.addInitScript(() => {
    const log: string[] = [];
    Object.assign(window, { log });
    Object.defineProperty(navigator, "wakeLock", {
      value: {
        request: async () => {
          log.push("on");
          return { released: false, release: async () => void log.push("off") };
        },
      },
    });
  });
  const log = () => page.evaluate(() => (window as unknown as { log: string[] }).log.join());
  await page.goto("/place/path-of-the-gods-sentiero-degli-dei", { waitUntil: "networkidle" });
  await page.locator(".g-route-map").scrollIntoViewIfNeeded();
  await expect.poll(log).toBe("on");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect.poll(log).toBe("on,off");
});

test("a card photo moves under the mouse", async ({ page }) => {
  only("desktop");
  await consent(page);
  await page.goto("/places", { waitUntil: "networkidle" });
  const card = page.locator(".g-row-link").first();
  const transform = () => card.locator(".g-ph img").evaluate((img) => getComputedStyle(img).transform);
  expect(await transform()).toBe("none");
  await card.hover();
  await expect.poll(transform).toContain("matrix(1.09");
});
