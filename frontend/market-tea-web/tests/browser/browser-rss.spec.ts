import { expect, test, type Page } from "@playwright/test";
import { RSS_SOURCES } from "../../lib/rss-sources";

// Synthetic input is intercepted/imported only by this isolated browser suite, never exported by the app.
const title = "Isolated India company reported earnings";
const articleUrl = "https://www.livemint.com/isolated-browser-rss";
const date = new Date(Date.now() - 3_600_000).toUTCString();
function item(options: { title?: string; url?: string; date?: string; description?: string } = {}) {
  return `<item><title>${options.title ?? title}</title><link>${options.url ?? articleUrl}</link><pubDate>${options.date ?? date}</pubDate><description><![CDATA[${options.description ?? "India company reported profit of INR 20 crore; the publisher attributes the result to sales."}]]></description></item>`;
}
const xml = (rows = item()) => `<?xml version="1.0"?><rss version="2.0"><channel>${rows}</channel></rss>`;
const controls = (page: Page) => page.locator(".brief-tools .browser-rss-controls");
async function openImport(page: Page) {
  const control = controls(page);
  if (!await control.evaluate(element => element.hasAttribute("open"))) await control.locator(":scope > summary").click();
  await expect(control.getByLabel("Import RSS XML file", { exact: false })).toBeEnabled();
  return control;
}
async function upload(page: Page, content: string, feedUrl = RSS_SOURCES[0].url) {
  const control = await openImport(page);
  await control.getByRole("combobox", { name: "Reviewed feed for XML import", exact: true }).selectOption(feedUrl);
  await control.getByLabel("Import RSS XML file", { exact: false }).setInputFiles({
    name: "isolated-test.xml", mimeType: "application/xml", buffer: Buffer.from(content),
  });
  return control;
}
async function routeFeeds(page: Page, body?: (feedUrl: string) => string) {
  const requests: string[] = [], unexpected: string[] = [];
  const appOrigin = new URL(String(test.info().project.use.baseURL)).origin;
  await page.route(/^https?:\/\//, async route => {
    const request = route.request(), url = request.url();
    if (RSS_SOURCES.some(source => source.url === url)) {
      requests.push(url);
      if (body) await route.fulfill({ contentType: "application/rss+xml", body: body(url), headers: { "Access-Control-Allow-Origin": "*" } });
      else await route.abort("failed");
    } else if (new URL(url).origin === appOrigin && !new URL(url).pathname.includes("/api/")) await route.continue();
    else { unexpected.push(url); await route.abort("failed"); }
  });
  return { requests, unexpected };
}
async function openEmpty(page: Page) {
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "No matching browser RSS stories." })).toBeVisible();
}

test("direct RSS keeps exact-feed union, India filtering and all three non-AI modes without API requests", async ({ page }) => {
  const seen = await routeFeeds(page, feedUrl => feedUrl === RSS_SOURCES[0].url || feedUrl === RSS_SOURCES[1].url
    ? xml(item() + item({ title: "Isolated US technology report", url: "https://www.livemint.com/isolated-us", description: "US technology only" }))
    : xml(""));
  await page.goto("./");
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
  await expect(page.locator(".story-count").first()).toContainText("1 / 1");
  expect(new Set(seen.requests)).toEqual(new Set(RSS_SOURCES.map(source => source.url)));
  const control = await openImport(page);
  await expect(control.getByText("Direct browser fetch succeeded", { exact: false })).toHaveCount(11);
  await control.locator(":scope > summary").click();
  await page.getByLabel("Search and filter news", { exact: true }).click();
  const picker = page.getByRole("combobox", { name: "RSS feed", exact: true });
  await picker.selectOption(RSS_SOURCES[1].url);
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
  await picker.selectOption(RSS_SOURCES[2].url);
  await expect(page.getByRole("heading", { name: "No matching browser RSS stories." })).toBeVisible();
  await picker.selectOption("all");
  await page.getByLabel("Search current headlines").fill("not-present");
  await expect(page.getByRole("heading", { name: "No matching browser RSS stories." })).toBeVisible();
  await page.getByLabel("Search current headlines").fill("");
  await page.getByLabel("Search and filter news", { exact: true }).click();
  await page.getByRole("heading", { name: title, exact: true }).click();
  await expect(page.getByRole("tabpanel")).toContainText("not a prepared AI narrative");
  await page.getByRole("tab", { name: "Explain Like I'm Five", exact: true }).click();
  await expect(page.getByRole("tabpanel")).toContainText("lemonade");
  await page.getByRole("tab", { name: "Investor Mode", exact: true }).click();
  await expect(page.getByRole("tabpanel")).toContainText("INR 20 crore");
  await expect(page.getByRole("tabpanel")).toContainText("No AI writer or market-impact service is requested");
  expect(seen.unexpected).toEqual([]);
});

test("all eleven direct failures stay explicit and manual XML is not claimed as automatic success", async ({ page }) => {
  const seen = await routeFeeds(page);
  await openEmpty(page);
  const control = await openImport(page);
  await expect(control.getByText("Direct request unavailable", { exact: false })).toHaveCount(11);
  await expect(control.getByText(/CORS or network; the browser does not distinguish them/)).toHaveCount(11);
  await upload(page, xml());
  await expect(control.getByRole("status")).toContainText("not proof of a successful direct browser fetch");
  await expect(control.getByText("User XML imported", { exact: false })).toHaveCount(1);
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Spill the Tea", exact: true })).toContainText("publisher origin not authenticated");
  expect(seen.requests).toHaveLength(11);
  expect(seen.unexpected).toEqual([]);
});

test("imported union, save, full navigation and reload preserve only labelled personal copies", async ({ page }) => {
  const seen = await routeFeeds(page);
  await openEmpty(page);
  await upload(page, xml());
  await upload(page, xml(), RSS_SOURCES[1].url);
  await expect(page.locator(".story-count").first()).toContainText("1 / 1");
  await controls(page).locator(":scope > summary").click();
  await page.getByRole("button", { name: `Save ${title}`, exact: true }).click();
  await page.goto("./saved/");
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
  await page.getByRole("heading", { name: title, exact: true }).click();
  await expect(page.getByRole("tabpanel")).toContainText("Personal tab copy; not fetched again");
  await page.reload();
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
  await expect(page.getByRole("tabpanel")).toContainText("Personal tab copy; not fetched again");
  await page.getByRole("tab", { name: "Investor Mode", exact: true }).click();
  await page.getByRole("tabpanel").getByText("Show me the receipts", { exact: true }).click();
  await expect(page.getByRole("tabpanel")).toContainText("Restored personal tab copy, not a new successful fetch");
  const cached = await page.evaluate(() => JSON.parse(sessionStorage.getItem("market-tea.personal-rss.v1")!));
  expect(cached).toHaveLength(2);
  expect(cached.every((entry: Record<string, unknown>) => entry.input === "xml-import" && !("editorial" in entry))).toBe(true);
  expect(seen.unexpected).toEqual([]);
});

test("same import parser rejects unsafe XML, bounds, wrong publisher and invalid publication dates without replacing good content", async ({ page }) => {
  await routeFeeds(page);
  await openEmpty(page);
  await upload(page, xml());
  const invalid = [
    { content: '<!DOCTYPE rss [<!ENTITY x SYSTEM "https://example.com/private">]><rss><channel>&x;</channel></rss>', message: "DTD and entity" },
    { content: "<rss><channel>", message: "Invalid or unsafe" },
    { content: xml(item({ url: "javascript:alert(1)" })), message: "No records passed" },
    { content: xml(item({ url: "http://www.livemint.com/unsafe" })), message: "No records passed" },
    { content: xml(item({ url: "https://www.livemint.com.attacker.example/unsafe" })), message: "No records passed" },
    { content: xml(item({ url: "https://user:password@www.livemint.com/unsafe" })), message: "No records passed" },
    { content: xml(item({ date: "31 Feb 2026 12:00:00 GMT" })), message: "No records passed" },
    { content: xml(item({ date: new Date(Date.now() - 73 * 3_600_000).toUTCString() })), message: "No records passed" },
    { content: xml(item({ date: new Date(Date.now() + 3_600_000).toUTCString() })), message: "No records passed" },
    { content: xml(item({ date: "09 Dec 2026 12:00:00" })), message: "No records passed" },
    { content: xml(item().repeat(251)), message: "250-record limit" },
    { content: " ".repeat(1_000_001), message: "1 MB limit" },
  ];
  for (const sample of invalid) {
    const control = await upload(page, sample.content);
    await expect(control.getByRole("alert")).toContainText(sample.message);
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
  }
  const mismatch = await upload(page, xml(), RSS_SOURCES[3].url);
  await expect(mismatch.getByRole("alert")).toContainText("No records passed");
});

test("publisher HTML is text only and scope exclusions remain separate from feed failure", async ({ page }) => {
  const seen = await routeFeeds(page);
  await openEmpty(page);
  await upload(page, xml(item({ description: '<b>India profit</b> &amp; revenue <img src="https://example.com/never-load" onerror="alert(1)"> <script>window.__rssExecuted=true</script>' })));
  await controls(page).locator(":scope > summary").click();
  await page.getByRole("heading", { name: title, exact: true }).click();
  await page.getByRole("tab", { name: "Investor Mode", exact: true }).click();
  await expect(page.locator(".publisher-excerpt blockquote")).toHaveText("India profit & revenue");
  await expect(page.locator(".publisher-excerpt img,.publisher-excerpt script")).toHaveCount(0);
  expect(await page.evaluate(() => "__rssExecuted" in window)).toBe(false);
  expect(seen.unexpected).toEqual([]);
});

test("blocked personal storage reports loss risk while import and source links still work", async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new DOMException("Isolated blocked storage test", "QuotaExceededError"); };
  });
  await routeFeeds(page);
  await openEmpty(page);
  await upload(page, xml());
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
  await expect(page.getByText(/Personal RSS could not be stored in this tab/)).toBeVisible();
  await controls(page).locator(":scope > summary").click();
  await page.getByRole("button", { name: `Save ${title}`, exact: true }).click();
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
});

test("out-of-scope import is a successful feed with zero admitted stories, not a fictional replacement", async ({ page }) => {
  await routeFeeds(page);
  await openEmpty(page);
  const control = await upload(page, xml(item({ title: "Isolated US technology report", description: "US technology only" })));
  await expect(control.getByRole("status")).toContainText("Imported 0 admitted story record(s); 0 invalid/old and 1 outside");
  await expect(control.getByText("User XML imported", { exact: false })).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "No matching browser RSS stories." })).toBeVisible();
});

test("unreviewed or tampered personal storage is rejected and reported before any source content is restored", async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("market-tea.personal-rss.v1", JSON.stringify([
      { feedUrl: "https://example.com/unreviewed.xml", observedAt: new Date().toISOString(), input: "direct", xml: "<rss><channel/></rss>" },
    ]));
  });
  await routeFeeds(page);
  await openEmpty(page);
  await expect(page.getByText(/Personal RSS storage is unavailable, expired or invalid/)).toBeVisible();
  await expect(page.locator(".swipe-story")).toHaveCount(0);
});

test("direct transport is concurrency-bounded and reports oversized, unsafe and HTTP responses per feed", async ({ page }) => {
  let active = 0, maximum = 0;
  const seen = await routeFeeds(page);
  for (const [index, source] of RSS_SOURCES.entries()) await page.route(source.url, async route => {
    active++; maximum = Math.max(maximum, active);
    await new Promise(resolve => setTimeout(resolve, 40));
    try {
      await route.fulfill(index === 0 ? { body: " ".repeat(1_000_001), contentType: "application/xml" } :
        index === 1 ? { body: '<!DOCTYPE rss><rss><channel/></rss>', contentType: "application/xml" } :
          index === 2 ? { status: 503, body: "Isolated upstream failure" } :
            { body: xml(""), contentType: "application/rss+xml" });
    } finally { active--; }
  });
  await openEmpty(page);
  const control = await openImport(page);
  expect(maximum).toBeLessThanOrEqual(4);
  await expect(control.getByText("Direct request unavailable", { exact: false })).toHaveCount(3);
  await expect(control.getByText("Mint Markets: RSS exceeds the 1 MB limit.", { exact: true })).toBeVisible();
  await expect(control.getByText("Mint Companies: DTD and entity declarations are not allowed.", { exact: true })).toBeVisible();
  await expect(control.getByText("Mint Economy: HTTP 503", { exact: true })).toBeVisible();
  expect(seen.unexpected).toEqual([]);
});

test("RSS popup stays within short desktop and phone viewports, scrolls natively and keeps the burger usable", async ({ page }) => {
  const seen = await routeFeeds(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 568 });
    await openEmpty(page);
    const control = await openImport(page);
    const panel = control.locator(".browser-rss-panel");
    const bounds = (await panel.boundingBox())!;
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.y).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(568);
    expect(await panel.evaluate(element => ({
      scrollable: ["auto", "scroll"].includes(getComputedStyle(element).overflowY)
        && element.scrollHeight > element.clientHeight,
      horizontalOverflow: element.scrollWidth > element.clientWidth + 1,
    }))).toEqual({ scrollable: true, horizontalOverflow: false });
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    await page.mouse.wheel(0, 10_000);
    await expect.poll(() => panel.evaluate(element =>
      element.scrollTop > 0 && element.scrollTop + element.clientHeight >= element.scrollHeight - 1)).toBe(true);
    await expect(control.getByLabel("Import RSS XML file", { exact: false })).toBeInViewport();

    const header = page.getByRole("banner");
    await header.locator(".section-menu > summary").click();
    const menu = header.getByRole("navigation", { name: "All sections" });
    await expect(menu).toBeVisible();
    await expect(control).toHaveAttribute("open", "");
    await expect(panel).toBeVisible();
    for (const name of ["The Brief", "Markets", "Companies", "Economy", "Learn", "Saved", "Sources & how it works", "Behind the brew"])
      await expect(menu.getByRole("link", { name, exact: true })).toBeVisible();
    await expect(menu.locator("select")).toBeVisible();
    await expect(menu.getByRole("button", { name: /^(Pause|Resume) tea lettering$/ })).toBeVisible();
    const depth = menu.getByRole("button", { name: "3D view", exact: true });
    const previous = await depth.getAttribute("aria-pressed");
    await depth.click();
    await expect(depth).toHaveAttribute("aria-pressed", previous === "true" ? "false" : "true");
    await expect(control).toHaveAttribute("open", "");
    const sourceLink = menu.getByRole("link", { name: "Sources & how it works", exact: true });
    await sourceLink.scrollIntoViewIfNeeded();
    await sourceLink.click();
    await expect(page).toHaveURL(/\/about\/$/);
  }
  expect(seen.unexpected).toEqual([]);
});
