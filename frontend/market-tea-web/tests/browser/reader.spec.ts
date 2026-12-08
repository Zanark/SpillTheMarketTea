import { expect, test } from "@playwright/test";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
const current = new Date();
current.setUTCHours(current.getUTCHours() - 1);
const seendate = current.toISOString().replace(/[-:]|\.\d{3}/g, "");
// Transport interception is test-only. No synthetic observations enter the application bundle.
const payload = { articles: [
  { title: "Isolated test company earnings report", url: "https://example.com/test-earnings", seendate, language: "English" },
  { title: "Isolated test RBI policy rates report", url: "https://example.com/test-rates", seendate, language: "English" },
  { title: "Isolated test NSE stocks report", url: "https://example.com/test-markets", seendate, language: "English" },
] };

test.beforeEach(async ({ page }) => {
  await page.route("https://api.gdeltproject.org/**", route => route.fulfill({ json: payload }));
});

test("reads headline-only context, keyboard-switches modes and persists saved links and theme", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "One story. A little perspective." })).toBeVisible();
  await page.getByRole("heading", { name: payload.articles[0].title }).click();
  await expect(page).toHaveURL(/stories\/\?id=/);
  await expect(page.getByText("A headline is our starting point, not the full story.")).toBeVisible();
  const teaTab = page.getByRole("tab", { name: "Spill the Tea" });
  await teaTab.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Explain Like I'm Five" })).toBeFocused();
  await expect(page.getByRole("tabpanel")).toContainText("Revenue is money");
  await page.keyboard.press("End");
  await expect(page.getByRole("tab", { name: "Investor Mode" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toContainText("not a signal to buy or sell");
  await page.getByRole("button", { name: `Save ${payload.articles[0].title}`, exact: true }).click();
  await page.getByRole("link", { name: /^Saved/ }).click();
  await expect(page).toHaveURL(new RegExp(`${base}/saved/$`));
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toBeVisible();
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toBeVisible();
  await page.getByRole("button", { name: `Unsave ${payload.articles[0].title}`, exact: true }).click();
  await expect(page.getByText("A little space for your next good read.")).toBeVisible();
  expect(errors).toEqual([]);
});

test("searches and filters current results and never invents market quotes", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("searchbox", { name: "Search current headlines" }).fill("RBI");
  await expect(page.getByRole("heading", { name: payload.articles[1].title })).toBeVisible();
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toHaveCount(0);
  await page.getByRole("searchbox").fill("");
  await page.getByRole("button", { name: "Companies", exact: true }).click();
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toBeVisible();
  await expect(page.getByRole("heading", { name: payload.articles[1].title })).toHaveCount(0);
  await page.getByRole("link", { name: "Markets", exact: true }).click();
  await expect(page.getByText("No authorized real-time price feed is connected.", { exact: false })).toBeVisible();
  await expect(page.getByText("Unavailable", { exact: true })).toHaveCount(3);
});

test("provider rate-limit shows an honest empty state", async ({ page }) => {
  await page.unroute("https://api.gdeltproject.org/**");
  await page.route("https://api.gdeltproject.org/**", route => route.fulfill({ status: 429, body: "rate limited" }));
  await page.goto("./");
  await expect(page.getByRole("alert").filter({ hasText: "rate-limiting" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "No news available right now." })).toBeVisible();
  await expect(page.locator(".swipe-story,.story-card")).toHaveCount(0);
  await page.getByRole("link", { name: "Market data status", exact: true }).click();
  await expect(page.getByText("Unavailable", { exact: true })).toHaveCount(3);
  await expect(page.getByRole("button", { name: "Refresh in <1m", exact: true })).toBeDisabled();
});

test("refreshes successful visible sessions but stops automatic requests after backpressure", async ({ page }) => {
  await page.clock.install();
  await page.unroute("https://api.gdeltproject.org/**");
  let requests = 0;
  let backpressure = false;
  await page.route("https://api.gdeltproject.org/**", route => {
    requests++;
    return route.fulfill(backpressure ? { status: 429, body: "rate limited" } : { json: payload });
  });
  await page.goto("./");
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toBeVisible();
  const initialRequests = requests;
  backpressure = true;
  await page.clock.fastForward(300_001);
  await expect(page.getByRole("alert").filter({ hasText: "rate-limiting" })).toBeVisible();
  await expect(page.locator(".swipe-story,.story-card")).toHaveCount(0);
  await page.clock.fastForward(600_000);
  expect(requests).toBe(initialRequests + 1);
});

test("a full saved-link library does not disable later persistence", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("market-tea.reader.v1", JSON.stringify({
    theme: "dark", saved: Array.from({ length: 200 }, (_, index) => `https://example.com/saved-${index}`),
  })));
  await page.goto("./");
  await page.getByRole("button", { name: `Save ${payload.articles[0].title}`, exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "library is full" })).toBeVisible();
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toBeVisible();
  await page.getByRole("link", { name: /^Saved/ }).click();
  await page.getByRole("button", { name: "Remove saved link", exact: true }).first().click();
  await page.getByRole("link", { name: "The Brief", exact: true }).click();
  await page.getByRole("button", { name: `Save ${payload.articles[0].title}`, exact: true }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("market-tea.reader.v1")!).saved)).toContain(payload.articles[0].url);
});

test("blocked storage is visible and narrow mobile destinations remain usable", async ({ page }) => {
  await page.addInitScript(() => { Storage.prototype.getItem = () => { throw new DOMException("Test blocked storage", "SecurityError"); }; });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toBeVisible();
  await expect(page.getByRole("alert").filter({ hasText: "storage is unavailable" })).toBeVisible();
  await page.locator(".section-menu summary").click();
  await page.getByRole("link", { name: "Learn", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Interest rates", exact: true })).toBeVisible();
  await page.getByText("Give me a little more context").nth(1).click();
  await expect(page.getByText("Borrowing comes with a price tag.", { exact: false })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("production project-prefix deep routes load without a rewrite server", async ({ page, request }) => {
  test.skip(!!process.env.MARKET_TEA_TEST_ORIGIN, "A running development preview does not qualify the production export.");
  for (const route of ["markets", "companies", "economy", "learn", "saved", "about", "stories"]) {
    const response = await request.get(`http://127.0.0.1:4173${base}/${route}/`);
    expect(response.status()).toBe(200);
  }
  await page.goto(`http://127.0.0.1:4173${base}/stories/?id=https%3A%2F%2Fexample.com%2Ftest-earnings`);
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toBeVisible();
  await page.screenshot({ path: "test-results/reader-desktop.png", fullPage: true });
  await page.goto("./");
  await page.screenshot({ path: "test-results/brief-desktop.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "test-results/brief-mobile.png", fullPage: true });
});

test("saves idempotently, advances one story, and undoes navigation without deleting bookmarks", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: `Save ${payload.articles[0].title}`, exact: true }).click();
  await expect(page.getByRole("heading", { name: payload.articles[1].title })).toBeVisible();
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toHaveCount(0);
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toBeFocused();
  await page.getByRole("button", { name: `Keep saved and next ${payload.articles[0].title}`, exact: true }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("market-tea.reader.v1")!).saved)).toEqual([payload.articles[0].url]);
  await page.getByRole("button", { name: "Next story", exact: true }).click();
  await expect(page.getByRole("heading", { name: payload.articles[2].title })).toBeVisible();
  await page.getByRole("button", { name: "Next story", exact: true }).click();
  await expect(page.getByRole("heading", { name: "That's this response." })).toBeVisible();
  await expect(page.locator(".swipe-story")).toHaveCount(0);
});

test("horizontal mouse drags follow swipe directions; vertical, cancelled and blurred gestures do not act", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  const card = page.locator(".swipe-story");
  await expect(card).toBeVisible();
  const drag = async (x: number, y: number, cancel?: "pointercancel" | "blur") => {
    await page.evaluate(() => window.scrollTo(0, 0));
    const box = (await card.boundingBox())!;
    const start = x < 0 ? box.x + box.width - 18 : box.x + 18;
    await page.mouse.move(start, box.y + 18);
    await page.mouse.down();
    await page.mouse.move(start + x, box.y + 18 + y, { steps: 6 });
    if (cancel === "pointercancel") await card.dispatchEvent("pointercancel", { pointerId: 1, isPrimary: true });
    if (cancel === "blur") await page.evaluate(() => window.dispatchEvent(new Event("blur")));
    await page.mouse.up();
  };
  await drag(220, 0);
  await expect(page.getByRole("heading", { name: payload.articles[1].title })).toBeVisible();
  await drag(-220, 0, "pointercancel");
  await expect(page.getByRole("heading", { name: payload.articles[1].title })).toBeVisible();
  await drag(220, 0, "blur");
  await expect(page.getByRole("heading", { name: payload.articles[1].title })).toBeVisible();
  await drag(30, 180);
  await expect(page.getByRole("heading", { name: payload.articles[1].title })).toBeVisible();
  await page.evaluate(() => window.getSelection()?.removeAllRanges());
  await drag(-220, 0);
  await expect(page.getByRole("heading", { name: payload.articles[2].title })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("market-tea.reader.v1")!).saved)).toEqual([payload.articles[1].url]);
});

test("a failed storage write does not advance or claim a saved story", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toBeVisible();
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException("Test quota failure", "QuotaExceededError"); }; });
  await page.getByRole("button", { name: `Save ${payload.articles[0].title}`, exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "could not save this story" })).toBeVisible();
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Could not save" })).toBeVisible();
});

test("keyboard navigation cancels a held drag instead of applying it to the next story", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  const card = page.locator(".swipe-story");
  await expect(card).toBeVisible();
  const box = (await card.boundingBox())!;
  await page.mouse.move(box.x + 18, box.y + 18);
  await page.mouse.down();
  await page.mouse.move(box.x + 238, box.y + 18, { steps: 6 });
  await page.getByRole("button", { name: "Next story", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: payload.articles[1].title })).toBeFocused();
  await page.mouse.up();
  await expect(page.getByRole("heading", { name: payload.articles[1].title })).toBeVisible();
  await expect(page.getByRole("heading", { name: payload.articles[2].title })).toHaveCount(0);
  await page.evaluate(() => window.scrollTo(0, 0));
  const secondBox = (await card.boundingBox())!;
  await page.mouse.move(secondBox.x + secondBox.width - 18, secondBox.y + 18);
  await page.mouse.down();
  await page.mouse.move(secondBox.x + secondBox.width - 238, secondBox.y + 18, { steps: 6 });
  await page.getByRole("button", { name: "Undo", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toBeFocused();
  await page.mouse.up();
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("market-tea.reader.v1")!).saved)).toEqual([]);
});
