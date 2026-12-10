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
