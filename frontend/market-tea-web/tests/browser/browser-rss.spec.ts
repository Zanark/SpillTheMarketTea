import { expect, test, type Page } from "@playwright/test";
import { RSS_SOURCES, rssRelayUrl } from "../../lib/rss-sources";

// Synthetic input is intercepted/imported only by this isolated browser suite, never exported by the app.
const title = "Isolated India company reported earnings";
const articleUrl = "https://www.livemint.com/isolated-browser-rss";
const date = new Date(Date.now() - 3_600_000).toUTCString();
function item(options: { title?: string; url?: string; date?: string; description?: string } = {}) {
  return `<item><title>${options.title ?? title}</title><link>${options.url ?? articleUrl}</link><pubDate>${options.date ?? date}</pubDate><description><![CDATA[${options.description ?? "India company reported profit of INR 20 crore; the publisher attributes the result to sales."}]]></description></item>`;
}
const xml = (rows = item()) => `<?xml version="1.0"?><rss version="2.0"><channel>${rows}</channel></rss>`;
const escape = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const atomEntry = () => `<entry><id>urn:uuid:isolated-test</id><title type="html">${title}</title><link rel="alternate" href="${articleUrl}"/><published>${new Date(date).toISOString().replace(".000Z", "+00:00")}</published><content type="html">${escape('India profit &amp; revenue <img src="https://example.com/never-load" onerror="alert(1)"><script>window.__rssExecuted=true</script>')}</content></entry>`;
const atom = (feedUrl = RSS_SOURCES[0].url, rows = atomEntry()) => `<feed xmlns="http://www.w3.org/2005/Atom"><id>${escape(rssRelayUrl(feedUrl))}</id><link rel="self" href="${escape(rssRelayUrl(feedUrl))}"/>${rows}</feed>`;
const controls = (page: Page) => page.locator(".section-menu-sources .browser-rss-controls");
async function openMenu(page: Page) {
  const nav = page.getByRole("navigation", { name: "All sections" });
  if (!await nav.isVisible()) await page.getByLabel("Open menu", { exact: true }).click();
  await expect(nav).toBeVisible();
}
async function openImport(page: Page) {
  await openMenu(page);
  const control = controls(page);
  await expect(control).toBeVisible();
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
async function routeFeeds(page: Page, body?: (feedUrl: string) => string | undefined, relayBody?: (feedUrl: string) => string | undefined) {
  const requests: string[] = [], relayRequests: string[] = [], unexpected: string[] = [];
  const appOrigin = new URL(String(test.info().project.use.baseURL)).origin;
  await page.route(/^https?:\/\//, async route => {
    const request = route.request(), url = request.url();
    if (RSS_SOURCES.some(source => source.url === url)) {
      requests.push(url);
      const content = body?.(url);
      if (content !== undefined) await route.fulfill({ contentType: "application/rss+xml", body: content, headers: { "Access-Control-Allow-Origin": "*" } });
      else await route.abort("failed");
    } else if (RSS_SOURCES.some(source => rssRelayUrl(source.url) === url)) {
      relayRequests.push(url);
      const source = RSS_SOURCES.find(source => rssRelayUrl(source.url) === url)!;
      const content = relayBody?.(source.url);
      if (content !== undefined) await route.fulfill({ contentType: "application/atom+xml", body: content, headers: { "Access-Control-Allow-Origin": "*" } });
      else await route.abort("failed");
    } else if (new URL(url).origin === appOrigin && !new URL(url).pathname.includes("/api/")) await route.continue();
    else { unexpected.push(url); await route.abort("failed"); }
  });
  return { requests, relayRequests, unexpected };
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
  await expect(page.locator(".publisher-feed-text")).toHaveText("India company reported profit of INR 20 crore; the publisher attributes the result to sales.");
  await expect(page.getByRole("tabpanel")).not.toContainText("Ordinary publisher RSS headline");
  await expect(page.getByRole("tabpanel").getByText(title, { exact: true })).toHaveCount(0);
  await expect(page.locator(".tea-hook")).toHaveCount(0);
  await expect(page.getByRole("tabpanel").getByText("Direct browser RSS observation.", { exact: true })).not.toBeVisible();
  await page.getByText("Source & freshness", { exact: true }).click();
  await expect(page.getByRole("tabpanel").getByText("Direct browser RSS observation.", { exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "Explain Like I'm Five", exact: true }).click();
  await expect(page.getByRole("tabpanel")).toContainText("lemonade");
  await page.getByRole("tab", { name: "Investor Mode", exact: true }).click();
  await expect(page.getByRole("tabpanel")).toContainText("INR 20 crore");
  await expect(page.getByRole("tabpanel")).toContainText("No AI writer or market-impact service is requested");
  expect(seen.unexpected).toEqual([]);
});

test("direct RSS renders compact sourced badges with one note below them", async ({ page }) => {
  const headline = "Titan, Kalyan Jewellers, PC Jeweller to Lalithaa: Jewellery stocks dip in India";
  const seen = await routeFeeds(page, feedUrl => feedUrl === RSS_SOURCES[0].url
    ? xml(item({ title: headline })) : xml(""));
  await page.setViewportSize({ width: 390, height: 640 });
  await page.goto("./");
  const opening = page.locator(".swipe-story .story-opening");
  await expect(opening.getByRole("heading", { name: headline })).toBeVisible();
  await expect(opening.locator(".stock-badge")).toHaveCount(4);
  const note = opening.locator(".stock-badge-note");
  await expect(note).toHaveText("Group decline; individual moves not stated");
  const geometry = await opening.evaluate(element => ({
    rows: new Set(Array.from(element.querySelectorAll<HTMLElement>(".stock-badge"), badge => badge.offsetTop)).size,
    overflow: getComputedStyle(element.querySelector(".stock-badges")!).overflowX,
    railBottom: element.querySelector(".stock-badges")!.getBoundingClientRect().bottom,
    noteTop: element.querySelector(".stock-badge-note")!.getBoundingClientRect().top,
    noteBottom: element.querySelector(".stock-badge-note")!.getBoundingClientRect().bottom,
    headlineTop: element.querySelector("h2")!.getBoundingClientRect().top,
  }));
  expect(geometry.rows).toBeGreaterThan(1);
  expect(geometry.overflow).toBe("visible");
  expect(geometry.noteTop).toBeGreaterThanOrEqual(geometry.railBottom);
  expect(geometry.noteBottom).toBeLessThan(geometry.headlineTop);
  await opening.getByRole("button", { name: /^Titan Company:/ }).click();
  await expect(opening.getByText("The group move does not establish an individual percentage.", { exact: false }).first()).toBeVisible();
  expect(seen.unexpected).toEqual([]);
});

test("Brief horizontal scroll moves one story per gesture without saving or intercepting vertical reading", async ({ page }) => {
  const headlines = ["India Tata Steel earnings", "India second company earnings", "India third company earnings"];
  await routeFeeds(page, feedUrl => feedUrl === RSS_SOURCES[0].url ? xml(headlines.map((title, index) =>
    item({ title, url: `${articleUrl}-${index}`, date: new Date(Date.now() - 3_600_000 - index * 60_000).toUTCString() })).join("")) : xml(""));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  const card = page.locator(".swipe-story");
  const heading = card.getByRole("heading", { level: 2 });
  await expect(heading).toHaveText(headlines[0]);
  const railAllowedDefault = await card.locator(".stock-badges").evaluate(rail =>
    rail.dispatchEvent(new WheelEvent("wheel", { deltaX: 120, bubbles: true, cancelable: true })));
  expect(railAllowedDefault).toBe(true);
  const readingAllowedDefault = await card.evaluate(story =>
    story.dispatchEvent(new WheelEvent("wheel", { deltaX: 12, deltaY: 120, bubbles: true, cancelable: true })));
  expect(readingAllowedDefault).toBe(true);
  await expect(heading).toHaveText(headlines[0]);
  await page.waitForTimeout(220);
  await card.hover();
  for (const distance of [25, 25, 25, 90]) await page.mouse.wheel(distance, 0);
  await expect(heading).toHaveText(headlines[1]);
  await page.waitForTimeout(220);
  await expect(heading).toHaveText(headlines[1]);
  await page.mouse.wheel(-100, 0);
  await expect(heading).toHaveText(headlines[0]);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("market-tea.reader.v1")!).saved)).toEqual([]);
});

test("direct RSS identifies IPO issuers, benchmarks and named stocks without local analysis", async ({ page }) => {
  const rows = [
    { title: "OYO parent Oravel Stays IPO opens in India", slug: "ipo", expected: [/IPO issuer, not a trading ticker/] },
    { title: "Sensex jumps; Nifty falls in India", slug: "benchmarks", expected: [/Sensex: Reported rise/, /Nifty 50: Reported fall/] },
    { title: "HAL and BEL lead India defence stocks", slug: "defence", expected: [/Hindustan Aeronautics: Not assessed/, /Bharat Electronics: Not assessed/] },
  ];
  const seen = await routeFeeds(page, feedUrl => feedUrl === RSS_SOURCES[0].url
    ? xml(rows.map(({ title, slug }) => item({ title, url: `${articleUrl}-${slug}` })).join("")) : xml(""));
  await page.goto("./");
  await expect(page.locator(".swipe-story h2")).toBeVisible();
  await openMenu(page);
  await page.getByLabel("Search and filter news", { exact: true }).click();
  for (const { title, expected } of rows) {
    await page.getByRole("searchbox", { name: "Search current headlines" }).fill(title.split(" ")[0]);
    const opening = page.locator(".swipe-story .story-opening");
    await expect(opening.getByRole("heading", { name: title })).toBeVisible();
    await expect(opening.locator(".stock-badge")).toHaveCount(expected.length);
    for (const name of expected) await expect(opening.getByRole("button", { name })).toBeVisible();
  }
  expect(seen.unexpected).toEqual([]);
});

test("all eleven direct and converter failures stay explicit and manual XML is not claimed as automatic success", async ({ page }) => {
  const seen = await routeFeeds(page);
  await openEmpty(page);
  const control = await openImport(page);
  await expect(control.getByText("Automatic request unavailable", { exact: false })).toHaveCount(11);
  await expect(control.getByText(/CORS or network; the browser does not distinguish them/)).toHaveCount(11);
  await upload(page, xml());
  await expect(control.getByRole("status")).toContainText("not proof of a successful direct browser fetch");
  await expect(control.getByText("User XML imported", { exact: false })).toHaveCount(1);
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
  await controls(page).locator(":scope > summary").click();
  await page.getByText("Source & freshness", { exact: true }).click();
  await expect(page.getByRole("region", { name: "Spill the Tea", exact: true }).getByText("User-supplied XML; publisher origin not authenticated.", { exact: true })).toBeVisible();
  expect(seen.requests).toHaveLength(11);
  expect(seen.relayRequests).toHaveLength(11);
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
  await page.getByText("Source & freshness", { exact: true }).click();
  await expect(page.getByRole("tabpanel").getByText(/Personal tab copy; not fetched again/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
  await page.getByText("Source & freshness", { exact: true }).click();
  await expect(page.getByRole("tabpanel").getByText(/Personal tab copy; not fetched again/)).toBeVisible();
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
  await expect(page.locator(".publisher-feed-text")).toHaveText("India profit & revenue");
  await expect(page.locator(".publisher-feed-text img,.publisher-feed-text script")).toHaveCount(0);
  await page.getByRole("tab", { name: "Investor Mode", exact: true }).click();
  await expect(page.locator(".publisher-excerpt blockquote")).toHaveText("India profit & revenue");
  await expect(page.locator(".publisher-excerpt img,.publisher-excerpt script")).toHaveCount(0);
  expect(await page.evaluate(() => "__rssExecuted" in window)).toBe(false);
  expect(seen.unexpected).toEqual([]);
});

test("headline-only RSS keeps the real source link without inventing a body or repeating its headline", async ({ page }) => {
  const seen = await routeFeeds(page, feedUrl => feedUrl === RSS_SOURCES[0].url
    ? xml(item({ description: "" })) : xml(""));
  await page.goto("./");
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
  const panel = page.getByRole("tabpanel");
  await expect(panel.getByRole("link", { name: "Read the original report", exact: true })).toHaveAttribute("href", articleUrl);
  await expect(page.locator(".publisher-feed-text,.tea-hook")).toHaveCount(0);
  await expect(panel.getByText(title, { exact: true })).toHaveCount(0);
  await expect(panel).not.toContainText("Ordinary publisher RSS headline");
  expect(seen.unexpected).toEqual([]);
});

test("unread library survives replacement, reload and RSS expiry; only explicit read hides a story", async ({ page }) => {
  const secondTitle = "Isolated India second company report";
  const secondUrl = "https://www.livemint.com/isolated-second-unread";
  let rows = item() + item({ title: secondTitle, url: secondUrl });
  await routeFeeds(page, feedUrl => feedUrl === RSS_SOURCES[0].url ? xml(rows) : xml(""));
  await page.goto("./");
  await expect(page.locator(".swipe-story h2")).toHaveText(title);
  await page.getByRole("button", { name: "Next story", exact: true }).click();
  await expect(page.locator(".swipe-story h2")).toHaveText(secondTitle);
  await page.reload();
  await expect(page.locator(".swipe-story h2")).toHaveText(title);
  await page.getByRole("button", { name: "Mark as read", exact: true }).focus();
  await expect(page.getByRole("tooltip", { name: "Mark as read", exact: true })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.locator(".swipe-story h2")).toHaveText(secondTitle);
  await expect(page.getByRole("button", { name: "Previous story", exact: true })).toBeDisabled();
  await page.reload();
  await expect(page.locator(".swipe-story h2")).toHaveText(secondTitle);
  const later = Date.now() + 4 * 86_400_000;
  const thirdTitle = "Isolated India newly reported company result";
  rows = item({ title: thirdTitle, url: "https://www.livemint.com/isolated-third-unread",
    date: new Date(later - 3_600_000).toUTCString() });
  await page.evaluate(() => sessionStorage.clear());
  await page.clock.setFixedTime(later);
  await page.reload();
  await expect(page.locator(".swipe-story h2")).toHaveText(thirdTitle);
  await page.getByRole("button", { name: "Next story", exact: true }).click();
  await expect(page.locator(".swipe-story h2")).toHaveText(secondTitle);
  await expect(page.locator(".retained-reading")).toContainText("Earlier personal copy");
  await expect(page.locator(".story-count")).toHaveText("2 / 2 stories");
  await page.getByRole("button", { name: "Next story", exact: true }).click();
  await expect(page.getByRole("heading", { name: "That's this response.", exact: true })).toBeVisible();
});

test("opening a Brief headline keeps a padded detail card with readable type and actions", async ({ page }) => {
  await routeFeeds(page, feedUrl => feedUrl === RSS_SOURCES[0].url ? xml(item()) : xml(""));
  await page.goto("./");
  await page.locator(".swipe-story").getByRole("link", { name: title, exact: true }).click();
  const article = page.locator(".article-main article");
  const heading = article.getByRole("heading", { name: title, exact: true });
  await expect(heading).toBeVisible();
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const geometry = await heading.evaluate(el => {
      const card = el.closest("article")!.getBoundingClientRect();
      const title = el.getBoundingClientRect();
      return { left: title.left - card.left, right: card.right - title.right,
        font: getComputedStyle(el).fontFamily, fits: document.documentElement.scrollWidth <= innerWidth };
    });
    expect(geometry.left).toBeGreaterThanOrEqual(16);
    expect(geometry.right).toBeGreaterThanOrEqual(16);
    expect(geometry.font).toContain("Georgia");
    expect(geometry.fits).toBe(true);
    await expect(article.getByRole("button", { name: "Share story" })).toBeVisible();
    await expect(article.getByRole("tab", { name: "Investor Mode" })).toBeVisible();
  }
});

test("two-week expiry deletes the retained story but preserves its saved source link", async ({ page }) => {
  const published = new Date(Date.now() - 3_600_000);
  await routeFeeds(page, feedUrl => feedUrl === RSS_SOURCES[0].url
    ? xml(item({ date: published.toUTCString() })) : xml(""));
  await page.goto("./");
  await expect(page.locator(".swipe-story h2")).toHaveText(title);
  await page.getByRole("button", { name: `Save ${title}`, exact: true }).click();
  const stored = () => page.evaluate(() => new Promise<unknown>((resolve, reject) => {
    const open = indexedDB.open("market-tea.reading-library.v1", 1);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("stories");
      const request = tx.objectStore("stories").getAll();
      tx.oncomplete = () => { db.close(); resolve(request.result); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  }));
  await expect.poll(stored).toEqual([expect.objectContaining({ story: expect.objectContaining({ id: articleUrl }) })]);
  await page.clock.setFixedTime(published.getTime() + 14 * 86_400_000 + 1000);
  await page.goto("./saved/");
  await expect(page.getByRole("link", { name: "Open original www.livemint.com" })).toHaveAttribute("href", articleUrl);
  await expect(page.getByRole("heading", { name: title })).toHaveCount(0);
  await expect.poll(stored).toEqual([]);
});

test("share copies attributed original-source content and exposes a manual copy on failure", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { configurable: true, value: undefined });
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
      writeText: async (text: string) => {
        if (Reflect.get(window, "rejectShare")) throw new DOMException("Isolated denial", "NotAllowedError");
        Object.assign(window, { copiedShare: text });
      },
    } });
  });
  await routeFeeds(page, feedUrl => feedUrl === RSS_SOURCES[0].url ? xml() : xml(""));
  await page.goto("./");
  await page.getByRole("button", { name: "Share story", exact: true }).click();
  const message = await page.evaluate(() => String(Reflect.get(window, "copiedShare")));
  expect(message).toContain(title);
  expect(message).toContain("Mint");
  expect(message).toContain(articleUrl);
  expect(message).not.toContain("profit of INR");
  await page.evaluate(() => Object.assign(window, { rejectShare: true }));
  await page.getByRole("button", { name: "Share story", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Sharing could not complete");
  await expect(dialog.getByRole("textbox", { name: "Share message", exact: true })).toHaveValue(message);
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole("button", { name: "Share story", exact: true })).toBeFocused();
});

test("card opacity defaults by theme and persists a zero override without disabling accessibility", async ({ page }) => {
  await routeFeeds(page, feedUrl => feedUrl === RSS_SOURCES[0].url ? xml() : xml(""));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await openMenu(page);
  const slider = page.getByRole("slider", { name: "Card opacity", exact: true });
  const card = page.locator(".swipe-story");
  await expect(slider).toHaveValue("60");
  await expect(card).toHaveCSS("background-color", "rgba(0, 0, 0, 0.6)");
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await openMenu(page);
  await expect(slider).toHaveValue("45");
  await expect(card).toHaveCSS("background-color", "rgba(255, 254, 249, 0.45)");
  await slider.press("End");
  await expect(slider).toHaveValue("100");
  await slider.press("Home");
  await expect(slider).toHaveValue("0");
  await expect(card).toHaveCSS("background-color", "rgba(255, 254, 249, 0)");
  await page.reload();
  await openMenu(page);
  await expect(slider).toHaveValue("0");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await openMenu(page);
  await expect(slider).toHaveValue("0");
  await expect(card.locator("h2")).toHaveText(title);
  await page.emulateMedia({ forcedColors: "active" });
  await expect(card).toHaveCSS("backdrop-filter", "none");
});

for (const [stored, expected] of [[60, 45], [72, 72]]) {
  test(`migrates legacy ${stored}% card opacity to ${expected}% in light mode`, async ({ page }) => {
    await routeFeeds(page, feedUrl => feedUrl === RSS_SOURCES[0].url ? xml() : xml(""));
    await page.addInitScript(glassOpacity => localStorage.setItem("market-tea.reader.v1",
      JSON.stringify({ saved: [], theme: "light", glassOpacity, glassOpacityVersion: 2 })), stored);
    await page.goto("./");
    await openMenu(page);
    await expect(page.getByRole("slider", { name: "Card opacity", exact: true })).toHaveValue(String(expected));
  });
}

test("viewport dock stays visible through photos, stories, modes, orientation and zoom-sized reflow", async ({ page }) => {
  const imageUrl = "https://www.livemint.com/lm-img/isolated-viewport-photo.png";
  const rows = item().replace("<item>", `<item><enclosure type="image/png" url="${imageUrl}"/>`)
    + item({ title: "Short isolated India company report", url: "https://www.livemint.com/isolated-viewport-second" });
  await routeFeeds(page, feedUrl => feedUrl === RSS_SOURCES[0].url ? xml(rows) : xml(""));
  await page.route(imageUrl, route => route.fulfill({ contentType: "image/png",
    body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=", "base64") }));
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [width, height] of [[1440, 1000], [2560, 1350], [390, 844], [844, 390], [640, 450], [320, 568]]) {
    await page.setViewportSize({ width, height });
    await page.goto("./");
    const card = page.locator(".swipe-story");
    await expect(card.locator("h2")).toHaveText(title);
    await page.locator(".story-image img").evaluate(image => (image as HTMLImageElement).decode());
    const dock = page.locator(".reading-actions");
    const original = (await dock.boundingBox())!;
    expect(original.y).toBeGreaterThanOrEqual(0);
    expect(original.y + original.height).toBeLessThanOrEqual(height);
    for (const name of ["Mark as read", "Next story"]) {
      await expect(page.getByRole("button", { name, exact: true })).toBeInViewport({ ratio: 1 });
    }
    const imageAlignment = await page.evaluate(() => {
      const photo = document.querySelector(".story-image")!.getBoundingClientRect();
      const card = document.querySelector(".swipe-story")!.getBoundingClientRect();
      return card.top - photo.top - photo.height / 3;
    });
    expect(Math.abs(imageAlignment)).toBeLessThanOrEqual(2);
    const heading = await card.locator(".story-heading").boundingBox();
    await page.getByRole("tab", { name: "Investor Mode", exact: true }).click();
    const panel = page.getByRole("tabpanel");
    await panel.focus();
    await page.keyboard.press("Control+End");
    expect(await card.locator(".story-heading").boundingBox()).toEqual(heading);
    await expect(panel).toHaveCSS("scrollbar-width", "none");
    expect(await panel.evaluate(element => getComputedStyle(element, "::-webkit-scrollbar").display)).toBe("none");
    expect(await dock.boundingBox()).toEqual(original);
    await page.getByRole("button", { name: "Next story", exact: true }).click();
    await expect(card.locator("h2")).toHaveText("Short isolated India company report");
    expect(await dock.boundingBox()).toEqual(original);
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await expect(card.locator("h2")).toHaveText(title);
    expect(await dock.boundingBox()).toEqual(original);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("RSS media and converted image enclosures use only matching publisher images, never embedded HTML", async ({ page }) => {
  const imageUrl = "https://www.livemint.com/lm-img/isolated-static-photo.jpg";
  const rows = item().replace("<item>", `<item xmlns:media="http://search.yahoo.com/mrss/"><media:content medium="image" url="${imageUrl}"><media:credit>Isolated source credit</media:credit></media:content>`);
  const seen = await routeFeeds(page, feedUrl => feedUrl === RSS_SOURCES[0].url ? xml(rows) : xml(""));
  await page.route(imageUrl, route => route.fulfill({ contentType: "image/png",
    body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=", "base64") }));
  await page.goto("./");
  await expect(page.locator(".story-image img")).toHaveAttribute("src", imageUrl);
  await expect(page.locator(".story-image-credit")).toContainText("Isolated source credit");
  await expect(page.locator(".story-scene")).toHaveAttribute("data-image", "ready");
  expect(await page.locator(".swipe-story").evaluate(element => getComputedStyle(element).backdropFilter)).toContain("blur");
  expect(await page.locator(".reading-modes").evaluate(element => getComputedStyle(element).backgroundColor)).toBe("rgba(0, 0, 0, 0)");
  await expect(page.locator(".story-image a")).toHaveAttribute("href", articleUrl);
  await expect(page.locator(".publisher-feed-text")).toHaveText("India company reported profit of INR 20 crore; the publisher attributes the result to sales.");
  await page.reload();
  await expect(page.locator(".story-image img")).toHaveAttribute("src", imageUrl);
  await page.unroute(RSS_SOURCES[0].url);
  await page.route(RSS_SOURCES[0].url, route => route.abort("failed"));
  await page.unroute(rssRelayUrl(RSS_SOURCES[0].url));
  await page.route(rssRelayUrl(RSS_SOURCES[0].url), route => route.fulfill({ contentType: "application/atom+xml",
    body: atom(RSS_SOURCES[0].url, atomEntry().replace("</entry>", `<link rel="enclosure" type="image/jpeg" href="${imageUrl}"/></entry>`)) }));
  await page.reload();
  await expect(page.locator(".story-image img")).toHaveAttribute("src", imageUrl);
  const control = await openImport(page);
  await expect(control.getByText("RSS via rss2json (cached conversion)", { exact: false })).toBeVisible();
  await upload(page, xml(rows.replace(imageUrl, "https://bl-i.thgim.com/public/wrong-publisher.jpg")));
  await control.locator(":scope > summary").click();
  await expect(page.locator(".story-image-credit")).toContainText("withheld");
  await expect(page.locator(".story-image img")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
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

test("direct transport bounds concurrency and rejects oversized, unsafe, invalid-byte and HTTP responses without conversion", async ({ page }) => {
  let active = 0, maximum = 0;
  const seen = await routeFeeds(page);
  for (const [index, source] of RSS_SOURCES.entries()) await page.route(source.url, async route => {
    active++; maximum = Math.max(maximum, active);
    await new Promise(resolve => setTimeout(resolve, 40));
    try {
      await route.fulfill(index === 0 ? { body: " ".repeat(1_000_001), contentType: "application/xml" } :
        index === 1 ? { body: '<!DOCTYPE rss><rss><channel/></rss>', contentType: "application/xml" } :
          index === 2 ? { status: 503, body: "Isolated upstream failure" } :
            index === 3 ? { body: Buffer.from([0xc3, 0x28]), contentType: "application/rss+xml" } :
            { body: xml(""), contentType: "application/rss+xml" });
    } finally { active--; }
  });
  await openEmpty(page);
  const control = await openImport(page);
  expect(maximum).toBeLessThanOrEqual(4);
  await expect(control.getByText("Automatic request unavailable", { exact: false })).toHaveCount(4);
  await expect(control.getByText("Mint Markets: RSS exceeds the 1 MB limit.", { exact: true })).toBeVisible();
  await expect(control.getByText("Mint Companies: DTD and entity declarations are not allowed.", { exact: true })).toBeVisible();
  await expect(control.getByText("Mint Economy: HTTP 503", { exact: true })).toBeVisible();
  expect(seen.relayRequests).toEqual([]);
  expect(seen.unexpected).toEqual([]);
});

test("converted Atom keeps source identity, safe text and truthful provenance, then reuses its unchanged tab receipt", async ({ page }) => {
  const seen = await routeFeeds(page, feed => feed === RSS_SOURCES[0].url ? undefined : xml(""), () => atom());
  await page.goto("./");
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
  const control = await openImport(page);
  await expect(control.getByText("RSS via rss2json (cached conversion)", { exact: false })).toHaveCount(1);
  await expect(control.getByText(/Direct access: browser request failed/)).toHaveCount(1);
  await control.locator(":scope > summary").click();
  await expect(page.locator(".publisher-feed-text")).toHaveText("India profit & revenue");
  await page.getByText("Source & freshness", { exact: true }).click();
  await expect(page.getByRole("region", { name: "Spill the Tea", exact: true }).getByText(/cached upstream conversion/)).toBeVisible();
  await page.getByRole("button", { name: `Save ${title}`, exact: true }).click();
  await page.goto("./saved/");
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
  await page.getByRole("heading", { name: title, exact: true }).click();
  await page.getByRole("tab", { name: "Investor Mode", exact: true }).click();
  await expect(page.locator(".publisher-excerpt blockquote")).toHaveText("India profit & revenue");
  await page.getByRole("tabpanel").getByText("Show me the receipts", { exact: true }).click();
  await expect(page.getByRole("tabpanel")).toContainText("Not a direct publisher fetch");
  expect(await page.evaluate(() => "__rssExecuted" in window)).toBe(false);
  const before = await page.evaluate(() => sessionStorage.getItem("market-tea.personal-rss.v1"));
  await page.goto("./saved/");
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
  await page.goto("./");
  const restored = await openImport(page);
  await expect(restored.getByText("Personal tab copy; not fetched again · via rss2json", { exact: false })).toHaveCount(1);
  const after = await page.evaluate(() => sessionStorage.getItem("market-tea.personal-rss.v1"));
  const original = JSON.parse(before!).find((row: { input: string }) => row.input === "rss2json");
  const copy = JSON.parse(after!).find((row: { input: string }) => row.input === "rss2json");
  expect(copy).toEqual(original);
  expect(seen.relayRequests).toEqual([rssRelayUrl(RSS_SOURCES[0].url)]);
  expect(seen.unexpected).toEqual([]);
});

test("converted source mismatch, ambiguous links, missing timezone and unsafe XML stay unavailable", async ({ page }) => {
  let response = "";
  const seen = await routeFeeds(page, feed => feed === RSS_SOURCES[0].url ? undefined : xml(""), () => response);
  const invalid = [
    { xml: atom(RSS_SOURCES[1].url), message: "Converted feed identity" },
    { xml: atom().replace('rel="self"', 'rel="alternate"'), message: "Converted feed identity" },
    { xml: atom().replace(articleUrl, "https://example.com/not-the-publisher"), message: "No records passed" },
    { xml: atom().replace("</published>", "</published><published>2026-12-09T12:00:00Z</published>"), message: "No records passed" },
    { xml: atom().replace("+00:00</published>", "</published>"), message: "No records passed" },
    { xml: atom().replace("</entry>", `<link rel="alternate" href="${articleUrl}"/></entry>`), message: "No records passed" },
    { xml: `<!DOCTYPE feed>${atom()}`, message: "DTD and entity" },
    { xml: atom(RSS_SOURCES[0].url, atomEntry().repeat(251)), message: "RSS exceeds the 250-record limit" },
  ];
  for (const sample of invalid) {
    response = sample.xml;
    await openEmpty(page);
    const control = await openImport(page);
    await expect(control.getByText("Automatic request unavailable", { exact: false })).toHaveCount(1);
    await expect(control.getByText(`rss2json conversion unavailable: ${sample.message}`, { exact: false })).toHaveCount(1);
  }
  expect(seen.unexpected).toEqual([]);
});

test("HTTP access refusal and rate limits do not trigger conversion; converter limits are not retried", async ({ page }) => {
  const seen = await routeFeeds(page, feed => feed === RSS_SOURCES[2].url ? undefined : xml(""));
  await page.route(RSS_SOURCES[0].url, route => route.fulfill({ status: 403, body: "Forbidden" }));
  await page.route(RSS_SOURCES[1].url, route => route.fulfill({ status: 429, body: "Limited", headers: { "Retry-After": "60" } }));
  await page.route(rssRelayUrl(RSS_SOURCES[2].url), route => {
    seen.relayRequests.push(route.request().url());
    return route.fulfill({ status: 429, body: "Limited", headers: { "Retry-After": "60" } });
  });
  await openEmpty(page);
  const control = await openImport(page);
  await expect(control.getByText("Mint Markets: HTTP 403", { exact: true })).toBeVisible();
  await expect(control.getByText("Mint Companies: HTTP 429", { exact: true })).toBeVisible();
  await expect(control.getByText("rss2json conversion unavailable: HTTP 429", { exact: false })).toHaveCount(1);
  expect(seen.relayRequests).toEqual([rssRelayUrl(RSS_SOURCES[2].url)]);
  expect(seen.unexpected).toEqual([]);
});

test("short desktop and phone menus scroll natively through RSS import and settings", async ({ page }) => {
  const seen = await routeFeeds(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 568 });
    await openEmpty(page);
    const control = await openImport(page);
    const header = page.getByRole("banner");
    const toggle = header.getByLabel("Open menu", { exact: true });
    const menu = header.getByRole("navigation", { name: "All sections" });
    const bounds = (await menu.boundingBox())!;
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.y).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(568);
    expect(await menu.evaluate(element => ({
      scrollable: ["auto", "scroll"].includes(getComputedStyle(element).overflowY)
        && element.scrollHeight > element.clientHeight,
      horizontalOverflow: element.scrollWidth > element.clientWidth + 1,
    }))).toEqual({ scrollable: true, horizontalOverflow: false });
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    await page.mouse.wheel(0, 10_000);
    await expect.poll(() => menu.evaluate(element => element.scrollTop > 0)).toBe(true);
    await expect(menu.getByRole("link", { name: "Behind the brew" })).toBeInViewport();
    await control.getByLabel("Import RSS XML file", { exact: false }).scrollIntoViewIfNeeded();
    await expect(control.getByLabel("Import RSS XML file", { exact: false })).toBeInViewport();
    await expect(control).toHaveAttribute("open", "");
    for (const name of ["The Brief", "Markets", "Companies", "Economy", "Learn", "Saved", "Sources & how it works", "Behind the brew"])
      await expect(menu.getByRole("link", { name, exact: true })).toBeVisible();
    await expect(menu.getByLabel("Target market")).toBeVisible();
    await expect(menu.getByRole("button", { name: /^(Pause|Resume) tea lettering$/ })).toBeVisible();
    const depth = menu.getByRole("button", { name: "3D view", exact: true });
    const previous = await depth.getAttribute("aria-pressed");
    await depth.click();
    await expect(depth).toHaveAttribute("aria-pressed", previous === "true" ? "false" : "true");
    await expect(control).toHaveAttribute("open", "");
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(toggle).toBeFocused();
    await toggle.click();
    await page.mouse.click(1, 150);
    await expect(menu).toBeHidden();
    await toggle.click();
    const sourceLink = menu.getByRole("link", { name: "Sources & how it works", exact: true });
    await sourceLink.scrollIntoViewIfNeeded();
    await sourceLink.click();
    await expect(page).toHaveURL(/\/about\/$/);
  }
  expect(seen.unexpected).toEqual([]);
});
