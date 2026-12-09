import { expect, test, type Page } from "@playwright/test";
import { RSS_CATALOG_URL, RSS_SOURCES } from "../../lib/rss-sources";
import type { NarrativeBeat, TeaParagraph } from "../../lib/ai-editorial";
import { withPreparedEditorial } from "../fixtures/prepared";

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
const sourceRoute = process.env.MARKET_TEA_TEST_ORIGIN ? "http://127.0.0.1:5100/api/v1/stories" : "https://api.gdeltproject.org/**";
const responsePayload = { ...payload, articles: payload.articles.map(article => withPreparedEditorial(article)),
  preparation: { pending: 0, failed: 0, lastError: null }, receivedAt: new Date().toISOString(), skipped: 0,
  source: "GDELT DOC 2.0", dataStatus: "indexed-news-not-guaranteed-realtime" };

async function openMenu(page: Page) {
  const menu = page.locator(".section-menu");
  if (!await menu.evaluate(element => element.hasAttribute("open"))) await menu.locator("summary").click();
}

async function navigate(page: Page, name: string | RegExp) {
  await openMenu(page);
  await page.getByRole("navigation", { name: "All sections" }).getByRole("link", { name, exact: true }).click();
}

test.beforeEach(async ({ page }) => {
  await page.route(sourceRoute, route => route.fulfill({ json: responsePayload }));
  await page.route("**/api/v1/editorial?**", () => { throw new Error("Opening prepared stories must never request the writer."); });
});

test("reads headline-only context, keyboard-switches modes and persists saved links and theme", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("./");
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toBeVisible();
  await page.getByRole("heading", { name: payload.articles[0].title }).click();
  await expect(page).toHaveURL(/stories\/\?id=/);
  await expect(page.getByRole("tabpanel").locator(".tea-hook")).toHaveText(payload.articles[0].title);
  await expect(page.getByRole("tabpanel")).not.toContainText("RSS");
  const teaTab = page.getByRole("tab", { name: "Spill the Tea" });
  await teaTab.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Explain Like I'm Five" })).toBeFocused();
  await expect(page.getByRole("tabpanel")).toContainText("Revenue is money");
  await page.keyboard.press("End");
  await expect(page.getByRole("tab", { name: "Investor Mode" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toContainText("not a signal to buy or sell");
  await page.getByRole("button", { name: `Save ${payload.articles[0].title}`, exact: true }).click();
  await navigate(page, /^Saved/);
  await expect(page).toHaveURL(new RegExp(`${base}/saved/$`));
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toBeVisible();
  await openMenu(page);
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toBeVisible();
  await page.getByRole("button", { name: `Unsave ${payload.articles[0].title}`, exact: true }).click();
  await expect(page.getByText("A little space for your next good read.")).toBeVisible();
  expect(errors).toEqual([]);
});

test("Fed question stays source-limited and separate from learning in both actual reader components", async ({ page }) => {
  test.skip(!process.env.MARKET_TEA_TEST_ORIGIN, "Reviewed RSS provenance requires the local API.");
  const article = withPreparedEditorial({ ...payload.articles[0], title: "How US Fed rate hike decision will impact Sensex, Nifty?",
    url: "https://www.livemint.com/test-fed-question", publishedAt: current.toISOString(), publisher: "Mint",
    excerpt: "Indian investors are watching the Fed for clues about how long interest rates will stay high. Higher US rates could pressure the rupee and foreign flows.",
    feedUrl: RSS_SOURCES[0].url });
  await page.unroute(sourceRoute);
  await page.route(sourceRoute, route => route.fulfill({ json: { articles: [article], receivedAt: current.toISOString(),
    skipped: 0, market: "IN", marketExcluded: 0, source: "Mint + BusinessLine RSS", sourceUrl: RSS_CATALOG_URL,
    dataStatus: "publisher-rss-personal-use-not-realtime", feeds: [] } }));
  await page.goto("./");
  const tea = page.getByRole("region", { name: "Spill the Tea", exact: true });
  await expect(tea.locator(".tea-hook")).toHaveText(article.title);
  await expect(tea).not.toContainText(article.excerpt);
  await expect(tea).not.toContainText("A scoreboard");
  await expect(tea).not.toContainText("RSS");
  await expect(tea.locator("blockquote")).toHaveCount(0);
  await expect(page.locator(".reading-receipts")).not.toBeVisible();
  await page.locator(".reading-extra").filter({ has: page.locator("summary", { hasText: /^Investor Mode$/ }) }).locator(":scope > summary").click();
  const concept = page.locator(".related-concept");
  await expect(concept.locator("summary")).toContainText("Why US interest rates matter to India");
  await concept.locator("summary").click();
  await expect(concept).toContainText("places to park money");
  await page.getByRole("heading", { name: article.title }).click();
  await expect(page.getByRole("tabpanel").locator(".tea-hook")).toHaveText(article.title);
  await page.getByRole("tab", { name: "Explain Like I'm Five" }).click();
  await expect(page.getByRole("tabpanel")).toContainText("game coins");
  await expect(page.getByRole("tabpanel")).not.toContainText("RSS");
  await expect(page.getByRole("link", { name: "Read the original report" })).toHaveCount(0);
  await page.getByRole("tab", { name: "Investor Mode" }).click();
  await expect(page.getByRole("tabpanel")).toContainText("FOMC statement");
  await expect(page.getByRole("tabpanel")).toContainText("No confirmed Fed rate decision");
  await expect(page.getByRole("tabpanel").locator(".publisher-excerpt blockquote")).toHaveText(article.excerpt);
  await expect(page.getByRole("link", { name: "Read the original report" })).toHaveAttribute("href", article.url);
  await page.setViewportSize({ width: 320, height: 640 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("RSS-supported story keeps Tea short, ELI5 playful and all research inside Investor Mode", async ({ page }) => {
  test.skip(!process.env.MARKET_TEA_TEST_ORIGIN, "Reviewed RSS provenance requires the local API.");
  const article = { ...payload.articles[0], title: "TestCo quarterly earnings reported",
    url: "https://www.livemint.com/test-editorial-results", publishedAt: current.toISOString(), publisher: "Mint",
    excerpt: "TestCo reported revenue of Rs 120 crore and profit of Rs 9 crore for the quarter. The company said the results included a one-off gain.",
    feedUrl: RSS_SOURCES[1].url };
  await page.unroute(sourceRoute);
  const paragraphs: NarrativeBeat[] = [
    { text: "TestCo has put its quarterly numbers on the table, but the one-off gain is the bit that deserves a second look.", basis: "reported", evidenceQuotes: [article.excerpt] },
    { text: "What drove the underlying performance? This short report does not say.", basis: "unknown", evidenceQuotes: [] },
    { text: "For shareholders, that means the headline profit alone is not enough to judge the business.", basis: "inference", evidenceQuotes: [article.excerpt] },
    { text: "Next, check the full results to separate the one-off gain from the repeatable business.", basis: "inference", evidenceQuotes: [article.excerpt] },
  ];
  const prepared = withPreparedEditorial(article, { happened: paragraphs[0], why: paragraphs[1],
    shareholder: paragraphs[2], watchNext: paragraphs[3], impacts: [] });
  await page.route(sourceRoute, route => route.fulfill({ json: { articles: [prepared], receivedAt: current.toISOString(),
    skipped: 0, market: "IN", marketExcluded: 0, source: "Mint + BusinessLine RSS", sourceUrl: RSS_CATALOG_URL,
    dataStatus: "publisher-rss-personal-use-not-realtime", feeds: [] } }));
  await page.goto("./");
  const tea = page.getByRole("region", { name: "Spill the Tea", exact: true });
  await expect(tea.locator(".tea-hook")).toHaveText(paragraphs[0].text);
  await expect(tea.locator(".tea-story")).toHaveText(paragraphs.slice(1).map(beat => beat.text));
  await expect(tea).not.toContainText("general context");
  await expect(tea).not.toContainText("RSS");
  await expect(page.getByRole("region", { name: "Investor Mode", exact: true })).not.toBeVisible();
  await expect(page.getByRole("region", { name: "Explain Like I'm Five", exact: true })).not.toBeVisible();
  await expect(tea).not.toContainText("Revenue is money a company earns");
  const hook = await tea.locator(".tea-hook").innerText();
  await page.locator(".reading-extra").filter({ has: page.locator("summary", { hasText: /^Explain Like I'm Five$/ }) }).locator(":scope > summary").click();
  await expect(page.getByRole("region", { name: "Explain Like I'm Five", exact: true })).toContainText("lemonade");
  await expect(page.getByRole("region", { name: "Explain Like I'm Five", exact: true })).not.toContainText("RSS");
  await page.locator(".reading-extra").filter({ has: page.locator("summary", { hasText: /^Investor Mode$/ }) }).locator(":scope > summary").click();
  await page.getByText("Show me the receipts", { exact: true }).click();
  await expect(page.locator(".reading-receipts")).toContainText("tea-editorial-v2 / rss-evidence-v1");
  await expect(page.locator(".reading-receipts")).toContainText(`excerpt[0:${article.excerpt.length}]`);
  await page.getByRole("heading", { name: article.title }).click();
  await expect(page.getByRole("tabpanel").locator(".tea-hook")).toHaveText(hook);
  await expect(page.getByRole("tabpanel").locator(".tea-story")).toHaveText(paragraphs.slice(1).map(beat => beat.text));
  await expect(page.getByRole("tabpanel").locator(".reading-receipts")).toHaveCount(0);
  await page.getByRole("tab", { name: "Investor Mode" }).click();
  await expect(page.getByRole("tabpanel")).toContainText("Check the evidence");
  await expect(page.getByRole("tabpanel")).toContainText("General context, not a measured effect");
  await expect(page.getByRole("tabpanel").locator(".publisher-excerpt blockquote")).toHaveText(article.excerpt);
  await expect(page.getByRole("tabpanel").locator(".tea-hook")).toHaveCount(0);
});

test("prepared Tea and stock badges render immediately without writer requests on opening or swiping", async ({ page }) => {
  test.skip(!process.env.MARKET_TEA_TEST_ORIGIN, "Local editorial contract requires the backend origin.");
  const article = { ...payload.articles[0], title: "TCS quarterly earnings reported in India",
    url: "https://www.livemint.com/test-ai-tcs", publishedAt: current.toISOString(), publisher: "Mint",
    excerpt: "TCS reported quarterly revenue growth in India.", feedUrl: RSS_SOURCES[1].url,
    stockMentions: [{ symbol: "TCS", name: "Tata Consultancy Services" }] };
  const known: NarrativeBeat = { text: "TCS has reported quarterly revenue growth in India.", basis: "reported", evidenceQuotes: [article.excerpt] };
  const unknown: NarrativeBeat = { text: "The short report does not establish what happens next.", basis: "unknown", evidenceQuotes: [] };
  const gossip: TeaParagraph[] = [
    { text: "The isolated test results have entered the chat. 👀", basis: "interpretation", evidenceQuotes: [article.excerpt] },
    { text: "This test update reports quarterly revenue growth in India, not a fictional victory lap.", basis: "reported", evidenceQuotes: [article.excerpt] },
    { text: "Think of this test-only revenue as incoming sales: a bigger shopping basket is not automatically a bigger profit.", basis: "explanation", evidenceQuotes: [article.excerpt] },
    { text: "The headline has one job here: tell us what was reported without casting an imaginary sequel.", basis: "interpretation", evidenceQuotes: [article.excerpt] },
    { text: "The test-only big tea? A growth update, minus the made-up confetti. ☕", basis: "interpretation", evidenceQuotes: [article.excerpt] },
  ];
  const prepared = withPreparedEditorial(article, { happened: known, why: unknown, shareholder: unknown, watchNext: unknown,
    tea: gossip,
    eli5: [
      { text: "TCS reported that its sales money grew during the quarter.", basis: "reported", evidenceQuotes: [article.excerpt] },
      { text: "Think of a shop collecting more money from customers. Sales are that incoming money, not what remains after paying bills.", basis: "explanation", evidenceQuotes: [article.excerpt] },
    ],
    impacts: [{ symbol: "TCS", direction: "potential-upside", rationale: "Growth could help if it is profitable.",
      condition: "Margins must hold.", evidenceQuote: article.excerpt, horizon: "unspecified", confidence: "low" }] });
  await page.route(sourceRoute, route => route.fulfill({ json: { articles: [prepared, withPreparedEditorial({ ...article,
    title: "Indian economy update", url: "https://www.livemint.com/test-ai-economy",
    excerpt: "The Indian economy has an isolated quarterly update.", stockMentions: [] })],
    receivedAt: current.toISOString(), skipped: 0, market: "IN", marketExcluded: 0,
    source: "Mint + BusinessLine RSS", sourceUrl: RSS_CATALOG_URL, dataStatus: "publisher-rss-personal-use-not-realtime", feeds: [] } }));
  const writerRequests: string[] = [];
  page.on("request", request => { if (request.url().includes("/api/v1/editorial?")) writerRequests.push(request.url()); });
  await page.goto("./");
  const opening = page.locator(".story-opening");
  const badges = opening.locator(".stock-impacts");
  await expect(badges).toContainText("Tata Consultancy Services");
  expect(await opening.evaluate(element => element.firstElementChild?.classList.contains("stock-impacts"))).toBe(true);
  await expect(opening.locator(".impact-potential-upside")).toBeVisible();
  await expect(page.locator(".tea-narrative > p")).toHaveText(gossip.map(paragraph => paragraph.text));
  await expect(page.locator(".tea-narrative")).not.toContainText(unknown.text);
  await page.locator("summary", { hasText: /^Explain Like I'm Five$/ }).click();
  await expect(page.locator(".simple-explanation > p")).toHaveText(prepared.editorial.editorial!.draft.eli5!.map(paragraph => paragraph.text));
  await expect(page.locator(".simple-explanation")).not.toContainText("not have enough detail");
  await page.locator("summary", { hasText: /^Investor Mode$/ }).click();
  await expect(page.getByRole("region", { name: "Investor Mode", exact: true })).toContainText(unknown.text);
  expect(writerRequests).toEqual([]);
  await page.getByRole("heading", { name: article.title }).click();
  await expect(page.getByRole("tabpanel").locator(".tea-narrative > p")).toHaveText(gossip.map(paragraph => paragraph.text));
  await expect(page.getByRole("tabpanel")).not.toContainText(unknown.text);
  await page.getByRole("tab", { name: "Explain Like I'm Five", exact: true }).click();
  await expect(page.getByRole("tabpanel").locator(".simple-explanation > p")).toHaveText(prepared.editorial.editorial!.draft.eli5!.map(paragraph => paragraph.text));
  await page.getByRole("tab", { name: "Investor Mode", exact: true }).click();
  await expect(page.getByRole("tabpanel")).toContainText("Source-grounded investor notes");
  await expect(page.getByRole("tabpanel")).toContainText(known.text);
  expect(await page.locator(".article-header").evaluate(element => element.firstElementChild?.classList.contains("stock-impacts"))).toBe(true);
  await navigate(page, /^Companies/);
  const listCard = page.locator(".story-card").filter({ has: page.getByRole("heading", { name: article.title }) });
  expect(await listCard.evaluate(element => element.firstElementChild?.classList.contains("stock-impacts"))).toBe(true);
  await navigate(page, /^The Brief/);
  await page.getByRole("button", { name: "Next story", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Indian economy update" })).toBeVisible();
  await expect(page.locator(".story-opening .stock-impacts")).toHaveCount(0);
  await expect(page.getByText("No stock-specific assessment", { exact: true })).toHaveCount(0);
  expect(writerRequests).toEqual([]);
});

test("indirect AI stocks outside source mentions appear across news views with conditional receipts", async ({ page }) => {
  test.skip(!process.env.MARKET_TEA_TEST_ORIGIN, "Backend analysis requires the local API contract.");
  const article = withPreparedEditorial({ ...payload.articles[0], title: "Isolated Indian aerospace company facility proposal",
    url: "https://www.livemint.com/test-indirect-analysis", publisher: "Mint", publishedAt: current.toISOString(),
    excerpt: "An isolated Indian aerospace group proposes a manufacturing facility.", feedUrl: RSS_SOURCES[1].url, stockMentions: [] });
  const candidate = { symbol: "TESTSYSTEM", companyName: "Example Systems Limited", relationship: "indirect", channel: "competition",
    direction: "potential-downside", businessContext: "Unverified AI background: a hypothetical manufacturing peer.",
    rationale: "Overlapping products could increase competition.", condition: "The proposed plant must be built and win overlapping customers.",
    counterCase: "Different products could make the effect negligible.", evidenceQuote: article.excerpt, horizon: "longer-term", confidence: "low" };
  const marketAnalysis = { status: "ready", error: null, analysis: { key: "a".repeat(64), model: "isolated-test",
    modelRevision: "test", promptVersion: "market-transmission-v2", generatedAt: current.toISOString(),
    summary: "A conditional competitive effect, not a confirmed commercial link.",
    listing: { sourceUrl: "https://archives.nseindia.com/content/equities/EQUITY_L.csv", observedAt: current.toISOString(), fingerprint: "b".repeat(64) },
    stocks: [{ stock: { symbol: "TESTSYSTEM", name: "Example Systems Limited", kind: "equity", exchange: "NSE" }, analysis: candidate }] } };
  await page.route(sourceRoute, route => route.fulfill({ json: { ...responsePayload, articles: [{ ...article, marketAnalysis }],
    market: "IN", marketExcluded: 0, source: "Mint + BusinessLine RSS", sourceUrl: RSS_CATALOG_URL,
    dataStatus: "publisher-rss-personal-use-not-realtime", feeds: [] } }));
  const writerRequests: string[] = [];
  page.on("request", request => { if (request.url().includes("/api/v1/editorial?")) writerRequests.push(request.url()); });
  await page.goto("./");
  await expect(page.locator(".story-opening .stock-badge")).toHaveAttribute("data-direction", "down");
  await page.locator(".story-opening .stock-badge").click();
  await expect(page.locator(".story-opening .impact-explanation")).toContainText(candidate.counterCase);
  await page.locator("summary", { hasText: /^Investor Mode$/ }).click();
  const receipt = page.locator(".market-analysis-receipt");
  await expect(receipt).toContainText(candidate.condition);
  await expect(receipt).toContainText("NSE verifies the listed identity only");
  await expect(receipt).toContainText("unverified AI background");
  await page.getByRole("heading", { name: article.title }).click();
  await expect(page.locator(".article-header .stock-badge")).toHaveAttribute("data-direction", "down");
  await page.getByRole("tab", { name: "Investor Mode", exact: true }).click();
  await expect(page.locator(".market-analysis-receipt")).toContainText(candidate.counterCase);
  await navigate(page, /^Companies/);
  await expect(page.locator(".story-card .stock-badge")).toHaveCount(1);
  marketAnalysis.analysis.listing.sourceUrl = "https://example.com/not-an-exchange";
  await page.goto("./");
  await expect(page.locator(".tea-narrative")).toBeVisible();
  await page.locator("summary", { hasText: /^Investor Mode$/ }).click();
  await expect(page.locator(".market-analysis-receipt")).toContainText("MARKET_INVALID_RESPONSE");
  expect(writerRequests).toEqual([]);
});

test("failed preparation never opens an unfinished card and availability refresh only fetches ready stories", async ({ page }) => {
  test.skip(!process.env.MARKET_TEA_TEST_ORIGIN, "Local editorial contract requires the backend origin.");
  await page.clock.install();
  let published = false;
  await page.route(sourceRoute, route => route.fulfill({ json: published ? responsePayload : {
    ...responsePayload, articles: [], preparation: { pending: 2, failed: 1,
      lastError: { code: "EDITORIAL_TIMEOUT", message: "A preparation attempt timed out. No partial story was published." } },
  } }));
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "No matching prepared stories." })).toBeVisible();
  await expect(page.locator(".deck-empty").getByRole("alert")).toContainText("No partial story was published.");
  await expect(page.locator(".swipe-story,.story-card")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Brew this story" })).toHaveCount(0);
  published = true;
  await page.clock.fastForward(60_001);
  await expect(page.locator(".tea-hook")).toHaveText(payload.articles[0].title);
  await expect(page.getByText("Brewing the story...", { exact: true })).toHaveCount(0);
});

test("square glowing instrument badges keep independent arrows above news in every reader view", async ({ page }) => {
  test.skip(!process.env.MARKET_TEA_TEST_ORIGIN, "Reviewed instrument metadata requires the backend origin.");
  const article = withPreparedEditorial({ ...payload.articles[0],
    title: "Isolated India market: Sensex up 100 points, Nifty50 down 20 points; Eternal awaits an update",
    url: "https://www.livemint.com/test-market-instrument-badges", publisher: "Mint", publishedAt: current.toISOString(),
    excerpt: "This isolated test does not report a share-price movement for Eternal.", feedUrl: RSS_SOURCES[0].url,
    stockMentions: [{ symbol: "SENSEX", name: "SENSEX", kind: "index", exchange: "BSE" },
      { symbol: "NIFTY50", name: "NIFTY", kind: "index", exchange: "NSE" },
      { symbol: "ETERNAL", name: "ETERNAL", kind: "equity", exchange: "NSE" }],
  });
  await page.route(sourceRoute, route => route.fulfill({ json: { ...responsePayload, articles: [article],
    market: "IN", marketExcluded: 0, source: "Mint + BusinessLine RSS", sourceUrl: RSS_CATALOG_URL,
    dataStatus: "publisher-rss-personal-use-not-realtime", feeds: [] } }));
  const check = async (container: ReturnType<Page["locator"]>) => {
    const badges = container.locator(".stock-badge");
    await expect(badges).toHaveCount(3);
    for (const [index, direction] of ["up", "down", "unclear"].entries()) {
      await expect(badges.nth(index)).toHaveAttribute("data-direction", direction);
      await expect(badges.nth(index)).toHaveCSS("border-radius", "0px");
      await expect(badges.nth(index)).not.toHaveCSS("box-shadow", "none");
      await expect(badges.nth(index).locator("svg:last-child")).toBeVisible();
      const { arrow, background } = await badges.nth(index).evaluate(element => ({
        arrow: getComputedStyle(element.querySelector(".stock-direction path")!).fill,
        background: getComputedStyle(element).backgroundColor,
      }));
      const rgb = (color: string) => color.match(/[\d.]+/g)!.slice(0, 3).map(Number);
      const luminance = (color: string) => rgb(color).reduce((total, channel, channelIndex) => {
        const value = channel / 255;
        return total + [0.2126, 0.7152, 0.0722][channelIndex]
          * (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
      }, 0);
      const foreground = luminance(arrow), fill = luminance(background);
      expect(foreground, `${direction} arrow should not inherit dark label ink`).toBeGreaterThan(0.14);
      expect((Math.max(foreground, fill) + 0.05) / (Math.min(foreground, fill) + 0.05)).toBeGreaterThanOrEqual(3);
      const [red, green, blue] = rgb(arrow);
      if (direction === "up") expect(green).toBeGreaterThan(Math.max(red, blue) + 20);
      if (direction === "down") expect(red).toBeGreaterThan(Math.max(green, blue) + 20);
    }
    expect(await container.evaluate(element => element.firstElementChild?.classList.contains("stock-impacts"))).toBe(true);
  };
  await page.goto("./");
  await check(page.locator(".story-opening"));
  const raisedBadge = page.locator(".story-opening .stock-badge").first();
  const category = page.locator(".story-opening > .topic-label");
  const categoryTop = (await category.boundingBox())!.y;
  const restingTop = (await raisedBadge.boundingBox())!.y;
  const restingShadow = await raisedBadge.evaluate(element => getComputedStyle(element).boxShadow);
  expect(restingShadow).toContain("inset");
  await raisedBadge.hover();
  await expect.poll(async () => (await raisedBadge.boundingBox())!.y).toBeLessThan(restingTop - 1);
  await expect(raisedBadge).not.toHaveCSS("box-shadow", restingShadow);
  expect((await category.boundingBox())!.y).toBe(categoryTop);
  await page.mouse.move(0, 0);
  await raisedBadge.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(raisedBadge).toBeFocused();
  await expect.poll(async () => (await raisedBadge.boundingBox())!.y).toBeLessThan(restingTop - 1);
  const focusRing = await raisedBadge.evaluate(element => {
    const style = getComputedStyle(element);
    return parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
  });
  expect((await raisedBadge.boundingBox())!.y - focusRing).toBeGreaterThanOrEqual((await page.locator(".story-opening .stock-badges").boundingBox())!.y);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(raisedBadge).toHaveCSS("transform", "none");
  await expect(raisedBadge).not.toHaveCSS("box-shadow", "none");
  await page.getByRole("button", { name: "Next story", exact: true }).focus();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 320, height: 900 });
  const railBounds = await page.locator(".story-opening .stock-badges").boundingBox();
  const lastBadge = await page.locator(".story-opening .stock-badge").last().boundingBox();
  expect(lastBadge!.x + lastBadge!.width).toBeLessThanOrEqual(railBounds!.x + railBounds!.width);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.locator(".story-opening").getByRole("button", { name: /SENSEX: Reported rise/ }).click();
  await expect(page.locator(".story-opening .impact-explanation")).toContainText("BSE index SENSEX");
  await expect(page.locator(".story-opening .impact-explanation")).toContainText("not a live quote or forecast");
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await expect(page.locator("html")).not.toHaveAttribute("data-theme-motion", "");
  await check(page.locator(".story-opening"));
  await page.getByRole("heading", { name: article.title }).click();
  for (const mode of ["Spill the Tea", "Explain Like I'm Five", "Investor Mode"]) {
    await page.getByRole("tab", { name: mode, exact: true }).click();
    await check(page.locator(".article-header"));
  }
  await page.getByRole("button", { name: `Save ${article.title}`, exact: true }).click();
  await navigate(page, /^Markets/);
  await check(page.locator(".story-card").filter({ has: page.getByRole("heading", { name: article.title }) }));
  await navigate(page, /^Saved/);
  await check(page.locator(".story-card").filter({ has: page.getByRole("heading", { name: article.title }) }));
  await page.emulateMedia({ forcedColors: "active" });
  const badge = page.locator(".story-card .stock-badge").first();
  await expect(badge).toHaveCSS("box-shadow", "none");
  await expect(badge.locator(".stock-direction path")).toHaveCSS("fill", await badge.evaluate(element => getComputedStyle(element).color));
});

for (const width of [1280, 320]) {
  test(`stock badges keep the Brief header aligned at ${width}px`, async ({ page }) => {
    test.skip(!process.env.MARKET_TEA_TEST_ORIGIN, "Local stock metadata requires the backend origin.");
    await page.setViewportSize({ width, height: 900 });
    const stocks = [
      { symbol: "TCS", name: "Tata Consultancy Services" },
      { symbol: "TECHM", name: "Tech Mahindra" },
      { symbol: "HDFCBANK", name: "HDFC Bank" },
    ];
    const articles = [[], stocks.slice(0, 1), stocks].map((stockMentions, index) => withPreparedEditorial({
      ...payload.articles[0], title: "Indian companies quarterly update",
      url: `https://www.livemint.com/test-badge-alignment-${index}`,
      publishedAt: current.toISOString(), publisher: "Mint", excerpt: "Indian companies reported quarterly results.",
      feedUrl: RSS_SOURCES[1].url, stockMentions,
    }));
    await page.route(sourceRoute, route => route.fulfill({ json: { articles, receivedAt: current.toISOString(),
      skipped: 0, market: "IN", marketExcluded: 0, source: "Mint + BusinessLine RSS", sourceUrl: RSS_CATALOG_URL,
      dataStatus: "publisher-rss-personal-use-not-realtime", feeds: [] } }));
    await page.goto("./");
    const opening = page.locator(".story-opening");
    await expect(opening.locator("h2")).toHaveText(articles[0].title);
    const geometry = async () => {
      await expect(page.locator(".reading-deck")).toHaveAttribute("aria-busy", "false");
      return opening.evaluate(element => {
        const top = element.getBoundingClientRect().top;
        return {
          category: element.querySelector(".topic-label")!.getBoundingClientRect().top - top,
          headline: element.querySelector("h2")!.getBoundingClientRect().top - top,
          height: element.getBoundingClientRect().height,
        };
      });
    };
    const original = await geometry();
    await expect(opening.locator(".stock-impacts")).toHaveCount(0);
    for (const count of [1, 3]) {
      const previous = await page.locator(".swipe-story").getAttribute("data-story-id");
      await page.getByRole("button", { name: "Next story", exact: true }).click();
      await expect(page.locator(".swipe-story")).not.toHaveAttribute("data-story-id", previous!);
      await expect(opening.locator(".stock-badge")).toHaveCount(count);
      expect(await geometry()).toEqual(original);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    const rail = opening.locator(".stock-badges");
    await opening.getByRole("button", { name: /HDFC Bank:/ }).focus();
    if (width === 320) {
      expect(await rail.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
      const last = await opening.locator(".stock-badge").last().boundingBox();
      const bounds = await rail.boundingBox();
      expect(last!.x + last!.width).toBeLessThanOrEqual(bounds!.x + bounds!.width);
    }
    await page.keyboard.press("Enter");
    await expect(opening.locator(".impact-explanation")).toBeVisible();
    expect((await geometry()).headline).toBe(original.headline);
    await page.keyboard.press("Enter");
    expect(await geometry()).toEqual(original);
    await rail.scrollIntoViewIfNeeded();
    const bounds = await rail.boundingBox();
    const activeStory = await page.locator(".swipe-story").getAttribute("data-story-id");
    await page.mouse.move(bounds!.x + 20, bounds!.y + bounds!.height - 2);
    await page.mouse.down();
    await page.mouse.move(bounds!.x + 150, bounds!.y + bounds!.height - 2, { steps: 6 });
    await page.mouse.up();
    await expect(page.locator(".swipe-story")).toHaveAttribute("data-story-id", activeStory!);
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await expect(opening.locator(".stock-badge")).toHaveCount(1);
    expect(await geometry()).toEqual(original);
  });
}

test("navbar sunrise and sunset animate continuously, survive rapid changes and persist without replay", async ({ page }) => {
  await page.goto("./");
  const toggle = page.locator(".masthead .day-cycle-toggle");
  const orbit = toggle.locator(".theme-orbit");
  await expect(toggle).toHaveAccessibleName("Switch to light theme");
  await expect(page.getByRole("navigation", { name: "All sections" })).toBeHidden();
  const dark = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  const midpoint = await page.evaluate(async () => {
    const start = performance.now();
    while (performance.now() - start < 120) await new Promise(requestAnimationFrame);
    return { color: getComputedStyle(document.body).backgroundColor,
      running: document.querySelector(".theme-orbit")!.getAnimations().some(animation => animation.playState === "running") };
  });
  expect(midpoint.running).toBe(true);
  expect(midpoint.color).not.toBe(dark);
  await expect(toggle).not.toHaveAttribute("data-motion", "sunrise");
  const light = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(midpoint.color).not.toBe(light);
  expect(light).not.toBe(dark);
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("data-motion", "sunset");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await toggle.click();
  await toggle.click();
  await expect(toggle).not.toHaveAttribute("data-motion", "sunset");
  await expect(page.locator("html")).not.toHaveAttribute("data-theme-motion");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await orbit.evaluate(element => getComputedStyle(element).transform)).toBe("matrix(-1, 0, 0, -1, 0, 0)");
  await toggle.click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("market-tea.reader.v1")!).theme)).toBe("light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(toggle).not.toHaveAttribute("data-motion");
  await expect(page.locator("html")).not.toHaveAttribute("data-theme-motion");
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toBeVisible();
});

test("navbar theme remains accessible at 320px with reduced motion and forced colors", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  const toggle = page.getByRole("button", { name: "Switch to light theme" });
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator("html")).not.toHaveAttribute("data-theme-motion");
  expect(await page.locator(".theme-orbit").evaluate(element => element.getAnimations().length)).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" });
  await expect(page.locator(".theme-toggle-label")).toBeVisible();
  await page.getByRole("button", { name: "Switch to dark theme" }).focus();
  await page.keyboard.press("Space");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeFocused();
});

test("searches and filters current results and never invents market quotes", async ({ page }) => {
  await page.goto("./");
  await expect(page.locator(".story-count")).toHaveText("1 / 3 stories");
  await page.getByLabel("Search and filter news", { exact: true }).click();
  await page.getByRole("searchbox", { name: "Search current headlines" }).fill("RBI");
  await expect(page.locator(".story-count")).toHaveText("1 / 1 story");
  await expect(page.getByRole("button", { name: "Previous story", exact: true })).toBeDisabled();
  await expect(page.getByRole("heading", { name: payload.articles[1].title })).toBeVisible();
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toHaveCount(0);
  await page.getByRole("searchbox").fill("");
  await expect(page.locator(".story-count")).toHaveText("1 / 3 stories");
  await page.getByRole("button", { name: "Companies", exact: true }).click();
  await expect(page.locator(".story-count")).toHaveText("1 / 1 story");
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toBeVisible();
  await expect(page.getByRole("heading", { name: payload.articles[1].title })).toHaveCount(0);
  await page.getByRole("searchbox").fill("no matching isolated record");
  await expect(page.locator(".story-count")).toHaveText("0 stories shown");
  await navigate(page, "Markets");
  await expect(page.getByText("No authorized real-time price feed is connected.", { exact: false })).toBeVisible();
  await expect(page.getByText("Unavailable", { exact: true })).toHaveCount(3);
});

test("provider rate-limit shows an honest empty state", async ({ page }) => {
  await page.unroute(sourceRoute);
  await page.route(sourceRoute, route => route.fulfill({ status: 429, body: "rate limited" }));
  await page.goto("./");
  await expect(page.getByRole("alert").filter({ hasText: "rate-limiting" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "No news available right now." })).toBeVisible();
  await expect(page.locator(".swipe-story,.story-card")).toHaveCount(0);
  await expect(page.locator(".story-count")).toHaveText("0 stories shown");
  await page.getByRole("link", { name: "Market data status", exact: true }).click();
  await expect(page.getByText("Unavailable", { exact: true })).toHaveCount(3);
  await expect(page.getByRole("button", { name: "Refresh in <1m", exact: true })).toBeDisabled();
});

test("refreshes successful visible sessions but stops automatic requests after backpressure", async ({ page }) => {
  await page.clock.install();
  await page.unroute(sourceRoute);
  let requests = 0;
  let backpressure = false;
  await page.route(sourceRoute, route => {
    requests++;
    return route.fulfill(backpressure ? { status: 429, body: "rate limited" } : { json: responsePayload });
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
  await navigate(page, /^Saved/);
  await page.getByRole("button", { name: "Remove saved link", exact: true }).first().click();
  await navigate(page, "The Brief");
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
  await page.getByRole("navigation", { name: "All sections" }).getByRole("link", { name: "Learn", exact: true }).click();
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

test("outside Previous revisits every passed story and the visible counter never loops past either boundary", async ({ page }) => {
  await page.goto("./");
  const previous = page.getByRole("button", { name: "Previous story", exact: true });
  const next = page.getByRole("button", { name: "Next story", exact: true });
  const count = page.locator(".story-count");
  await expect(count).toHaveText("1 / 3 stories");
  await expect(previous).toBeDisabled();
  await expect(page.locator(".swipe-story").getByRole("button", { name: "Previous story", exact: true })).toHaveCount(0);
  await next.click();
  await next.click();
  await expect(count).toHaveText("3 / 3 stories");
  await expect(previous).toBeEnabled();
  await previous.focus();
  await page.keyboard.press("Enter");
  await expect(count).toHaveText("2 / 3 stories");
  await expect(previous).toBeEnabled();
  await expect(previous).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toBeFocused();
  await expect(previous).toBeDisabled();
  await expect(page.getByRole("button", { name: "Undo", exact: true })).toBeDisabled();
  await next.click();
  await next.click();
  await next.click();
  await expect(page.getByRole("heading", { name: "That's this response." })).toBeVisible();
  await expect(count).toHaveText("3 / 3 stories");
  await expect(next).toBeDisabled();
  await previous.click();
  await expect(page.getByRole("heading", { name: payload.articles[2].title })).toBeVisible();
  await expect(count).toHaveText("3 / 3 stories");
  await expect(next).toBeEnabled();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("market-tea.reader.v1")!).saved)).toEqual([]);
});

test("carousel motion follows Next, Save and Previous, ignores repeated input and settles on reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("./");
  await expect(page.locator(".swipe-story")).toBeVisible();
  await page.evaluate(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function(this: Element, keyframes, options) {
      const animation = animate.call(this, keyframes, options);
      if (this.matches(".swipe-stage > *")) animation.pause();
      return animation;
    };
  });
  const card = page.locator(".swipe-story");
  const deck = page.locator(".reading-deck");
  const translation = (last = false) => card.evaluate((element, last) => {
    const effect = element.getAnimations()[0]?.effect;
    if (!(effect instanceof KeyframeEffect)) throw new Error("Expected an actual carousel animation.");
    const frames = effect.getKeyframes();
    return new DOMMatrix(String(frames[last ? frames.length - 1 : 0].transform)).m41;
  }, last);
  const finish = () => card.evaluate(element => element.getAnimations()[0].finish());
  await page.getByRole("button", { name: "Next story", exact: true }).click();
  await expect(card).toHaveAttribute("data-motion", "exit");
  expect(await translation(true)).toBeGreaterThan(0);
  await expect(page.locator(".story-count")).toHaveText("1 / 3 stories");
  await page.locator(".reading-actions").evaluate(element => {
    element.querySelectorAll("button").forEach(button => button.click());
  });
  await finish();
  await expect(page.getByRole("heading", { name: payload.articles[1].title })).toBeAttached();
  await expect(card).toHaveAttribute("data-motion", "enter");
  expect(await translation()).toBeLessThan(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(deck).toHaveAttribute("aria-busy", "false");
  await expect(page.locator(".story-count")).toHaveText("2 / 3 stories");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.getByRole("button", { name: `Save ${payload.articles[1].title}`, exact: true }).click();
  expect(await translation(true)).toBeLessThan(0);
  await finish();
  await expect(page.getByRole("heading", { name: payload.articles[2].title })).toBeAttached();
  expect(await translation()).toBeGreaterThan(0);
  await finish();
  await expect(deck).toHaveAttribute("aria-busy", "false");
  await page.getByRole("button", { name: "Previous story", exact: true }).click();
  expect(await translation(true)).toBeLessThan(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(deck).toHaveAttribute("aria-busy", "false");
  await expect(page.locator(".story-count")).toHaveText("2 / 3 stories");
  await page.getByRole("button", { name: "Previous story", exact: true }).click();
  await expect(page.locator(".story-count")).toHaveText("1 / 3 stories");
  expect(await card.evaluate(element => element.getAnimations().length)).toBe(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("market-tea.reader.v1")!).saved)).toEqual([payload.articles[1].url]);
});

for (const [width, height] of [[1440, 1000], [390, 844], [320, 900]]) {
  test(`fixed Brief keeps comfortable complete text and stationary actions at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const article = { ...payload.articles[0],
      title: "Isolated test company publishes quarterly earnings while readers await the board's next update" };
    const text = [
      "The isolated test company has published a quarterly earnings update. This is the reported development in this test story, not a prediction that its share price will rise or that the next quarter will repeat the same result.",
      "The supplied test report does not explain every reason behind the results. Keep that missing explanation separate from the event itself instead of filling the gap with a confident account that the source never supplied.",
      "For someone following the company, the next useful step is to compare the original figures and their reporting periods. This test narrative does not establish a price direction, a valuation or a personalized investment recommendation.",
      "Watch for the next board update and any original documents that clarify the unanswered questions. Until then, the complete source and its limitations remain available in Investor Mode without making this brief pretend to contain the full report.",
    ];
    const beat = (index: number): NarrativeBeat => ({ text: text[index], basis: "unknown", evidenceQuotes: [] });
    await page.unroute(sourceRoute);
    await page.route(sourceRoute, route => route.fulfill({ json: { ...responsePayload, articles: [
      withPreparedEditorial(article, { happened: { ...beat(0), basis: "reported", evidenceQuotes: [article.title] },
        why: beat(1), shareholder: beat(2), watchNext: beat(3), impacts: [] }),
      withPreparedEditorial({ ...payload.articles[1], title: "Short isolated policy update" }),
    ] } }));
    await page.goto("./");
    const card = page.locator(".swipe-story");
    const paragraphs = card.locator(".tea-narrative > p");
    await expect(paragraphs).toHaveText(text);
    const stage = page.locator(".swipe-stage");
    const geometry = async () => {
      await expect(page.locator(".reading-deck")).toHaveAttribute("aria-busy", "false");
      return page.evaluate(() => {
        const card = document.querySelector(".swipe-stage")!.getBoundingClientRect();
        const actions = document.querySelector(".reading-actions")!.getBoundingClientRect();
        return { cardY: card.y, cardHeight: card.height, actionsY: actions.y, actionsBottom: actions.bottom, pageY: scrollY };
      });
    };
    const original = await geometry();
    expect(original.actionsBottom).toBeLessThanOrEqual(height - 8);
    const layout = await card.evaluate(element => {
      const paragraphs = element.querySelectorAll(".tea-narrative > p");
      const body = getComputedStyle(paragraphs[1]);
      return {
        height: element.getBoundingClientRect().height,
        scrollable: getComputedStyle(element).overflowY === "auto" && element.scrollHeight > element.clientHeight,
        bodySize: parseFloat(body.fontSize), lineHeight: parseFloat(body.lineHeight),
        overflow: document.documentElement.scrollWidth > innerWidth,
        nestedScroller: Array.from(element.querySelectorAll("*")).some(child => {
          const overflow = getComputedStyle(child).overflowY;
          return (overflow === "auto" || overflow === "scroll") && child.scrollHeight > child.clientHeight;
        }),
      };
    });
    expect(layout.bodySize).toBeGreaterThanOrEqual(18);
    expect(layout.lineHeight).toBeGreaterThanOrEqual(layout.bodySize * 1.6);
    expect(layout.overflow).toBe(false);
    expect(layout.nestedScroller).toBe(false);
    expect(layout.scrollable).toBe(true);
    expect(layout.height).toBeLessThan(height);
    await expect(card).toHaveCSS("scrollbar-width", "none");
    expect(await card.evaluate(element => getComputedStyle(element, "::-webkit-scrollbar").display)).toBe("none");
    await card.hover();
    await page.mouse.wheel(0, 250);
    await expect.poll(() => card.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
    expect(await geometry()).toEqual(original);
    await card.locator("summary", { hasText: /^Explain Like I'm Five$/ }).click();
    await expect(card.getByRole("region", { name: "Explain Like I'm Five", exact: true })).toBeVisible();
    await card.locator("summary", { hasText: /^Investor Mode$/ }).click();
    await expect(card.getByRole("link", { name: "Read the original report", exact: true })).toBeVisible();
    await expect(paragraphs).toHaveText(text);
    expect(await geometry()).toEqual(original);
    await card.focus();
    await page.keyboard.press("Control+End");
    await expect.poll(() => card.evaluate(element => element.scrollTop + element.clientHeight >= element.scrollHeight - 1)).toBe(true);
    expect(await geometry()).toEqual(original);
    await expect(card).toBeFocused();
    await page.getByRole("button", { name: "Next story", exact: true }).click();
    await expect(card.locator("h2")).toHaveText("Short isolated policy update");
    expect(await geometry()).toEqual(original);
    expect(await card.evaluate(element => element.scrollTop)).toBe(0);
    await page.getByRole("button", { name: "Previous story", exact: true }).click();
    await expect(card.locator("h2")).toHaveText(article.title);
    expect(await geometry()).toEqual(original);
    expect(await card.evaluate(element => element.scrollTop)).toBe(0);
    await expect(card.locator(".reading-extra[open]")).toHaveCount(0);
    await page.getByRole("button", { name: `Save ${article.title}`, exact: true }).click();
    await expect(card.locator("h2")).toHaveText("Short isolated policy update");
    expect(await geometry()).toEqual(original);
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await expect(card.locator("h2")).toHaveText(article.title);
    expect(await geometry()).toEqual(original);
    await page.getByRole("button", { name: "Next story", exact: true }).click();
    await page.getByRole("button", { name: "Next story", exact: true }).click();
    await expect(stage.getByRole("heading", { name: "That's this response." })).toBeVisible();
    expect(await geometry()).toEqual(original);
    await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
    await page.getByRole("button", { name: "Previous story", exact: true }).click();
    expect(await geometry()).toEqual(original);
    await expect(card).toHaveCSS("scrollbar-width", "none");
  });
}

for (const width of [1440, 768, 390, 320]) {
  test(`newspaper masthead stays centered and preserves reading space and controls at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("./");
    await expect(page.locator(".swipe-story")).toBeVisible();
    const header = page.getByRole("banner");
    const brand = header.getByRole("link", { name: "The Market Tea home" });
    await expect(brand).toHaveText("The Market Tea");
    await expect(brand).toHaveCSS("font-family", /Times New Roman/);
    await expect(header).toHaveCSS("border-bottom-style", "double");
    const bounds = (await brand.boundingBox())!;
    expect(Math.abs(bounds.x + bounds.width / 2 - width / 2)).toBeLessThanOrEqual(1);
    const primary = header.getByRole("navigation", { name: "Primary sections" });
    if (width > 700) {
      await expect(primary).toBeVisible();
      await expect(primary.getByRole("link")).toHaveCount(6);
      await expect(primary.getByRole("link", { name: "The Brief", exact: true })).toHaveAttribute("aria-current", "page");
    } else await expect(primary).toBeHidden();
    await header.getByRole("button", { name: "Switch to light theme" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await header.locator(".section-menu summary").click();
    await expect(header.getByRole("navigation", { name: "All sections" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(header.locator(".section-menu summary")).toBeFocused();
    await expect(header.getByRole("navigation", { name: "All sections" })).toBeHidden();
    const bottomGap = await page.locator(".reading-actions").evaluate(element => innerHeight - element.getBoundingClientRect().bottom);
    expect(bottomGap).toBeGreaterThanOrEqual(8);
    expect(bottomGap).toBeLessThanOrEqual(32);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test("fixed Brief fills a tall viewport while leaving breathing room below its actions", async ({ page }) => {
  const height = 1360;
  await page.setViewportSize({ width: 1440, height });
  await page.goto("./");
  await expect(page.locator(".swipe-story")).toBeVisible();
  const geometry = () => page.evaluate(() => {
    const stage = document.querySelector(".swipe-stage")!.getBoundingClientRect();
    const actions = document.querySelector(".reading-actions")!.getBoundingClientRect();
    return { stageHeight: stage.height, bottomPadding: innerHeight - actions.bottom, pageY: scrollY };
  });
  const original = await geometry();
  expect(original.stageHeight).toBeGreaterThan(960);
  expect(original.bottomPadding).toBeGreaterThanOrEqual(8);
  expect(original.bottomPadding).toBeLessThanOrEqual(32);
  expect(original.pageY).toBe(0);
  await page.getByRole("button", { name: "Next story", exact: true }).click();
  await expect(page.locator(".story-count")).toHaveText("2 / 3 stories");
  expect(await geometry()).toEqual(original);
});

test("fixed Brief remains keyboard-readable in a short viewport with enlarged text", async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  const card = page.getByRole("article", { name: "Scrollable news story" });
  await expect(card).toBeVisible();
  await page.addStyleTag({ content: ".swipe-story p,.swipe-story summary{font-size:200%!important}" });
  await card.focus();
  await page.keyboard.press("Control+End");
  await expect.poll(() => card.evaluate(element => element.scrollTop + element.clientHeight >= element.scrollHeight - 1)).toBe(true);
  await expect(page.locator(".story-count")).toHaveText("1 / 3 stories");
  await expect(card).toHaveCSS("touch-action", "pan-y pinch-zoom");
  const next = page.getByRole("button", { name: "Next story", exact: true });
  await next.focus();
  await expect(next).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(card.locator("h2")).toHaveText(payload.articles[1].title);
  expect(await card.evaluate(element => element.scrollTop)).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("filtering cancels an outgoing card and resets response-local history and count", async ({ page }) => {
  await page.goto("./");
  await expect(page.locator(".swipe-story")).toBeVisible();
  await page.locator(".reading-actions button:last-child").evaluate(button => {
    if (!(button instanceof HTMLButtonElement)) throw new Error("Expected Next story.");
    button.click();
    const animation = document.querySelector(".swipe-story")!.getAnimations()[0];
    animation.pause();
    animation.addEventListener("cancel", () => { document.documentElement.dataset.carouselCanceled = "true"; });
  });
  await page.getByLabel("Search and filter news", { exact: true }).click();
  await page.getByRole("searchbox", { name: "Search current headlines" }).fill("RBI");
  await expect(page.locator("html")).toHaveAttribute("data-carousel-canceled", "true");
  await expect(page.locator(".reading-deck")).toHaveAttribute("aria-busy", "false");
  await expect(page.getByRole("heading", { name: payload.articles[1].title })).toBeVisible();
  await expect(page.locator(".story-count")).toHaveText("1 / 1 story");
  await expect(page.getByRole("button", { name: "Previous story", exact: true })).toBeDisabled();
  await page.getByRole("searchbox").fill("");
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toBeVisible();
  await expect(page.locator(".story-count")).toHaveText("1 / 3 stories");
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
  await card.locator(".tea-hook").dblclick({ position: { x: 20, y: 20 } });
  expect(await page.evaluate(() => window.getSelection()?.toString().length)).toBeGreaterThan(0);
  await drag(220, 0);
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toBeVisible();
  await page.evaluate(() => window.getSelection()?.removeAllRanges());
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
  await expect(page.getByRole("status").filter({ hasText: "Could not save" })).toHaveText("Could not save. Your reading position has not changed.");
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

test("the icon menu remains usable in short viewports with and without a reading dock", async ({ page }) => {
  for (const width of [390, 568]) {
    await page.setViewportSize({ width, height: 320 });
    await page.goto("./");
    await page.locator(".section-menu summary").click();
    const menu = page.getByRole("navigation", { name: "All sections" });
    const bounds = (await menu.boundingBox())!;
    await expect(page.getByRole("navigation", { name: "Reading shortcuts" })).toHaveCount(0);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(320 - 8);
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    await page.mouse.wheel(0, 1000);
    await expect.poll(() => menu.evaluate(element =>
      element.scrollTop > 0 && element.scrollTop + element.clientHeight >= element.scrollHeight - 1)).toBe(true);
    const sourceLink = menu.getByRole("link", { name: "Sources & how it works", exact: true });
    await expect(sourceLink).toBeInViewport();
    await sourceLink.click();
    await expect(page).toHaveURL(new RegExp(`${base}/about/$`));
    await expect(menu).toBeHidden();
    await openMenu(page);
    const secondaryBounds = (await menu.boundingBox())!;
    const dock = (await page.getByRole("navigation", { name: "Reading shortcuts" }).boundingBox())!;
    expect(secondaryBounds.y + secondaryBounds.height).toBeLessThanOrEqual(dock.y - 8);
  }
});

test("publisher excerpts and saved archived details preserve their original evidence", async ({ page }) => {
  test.skip(!process.env.MARKET_TEA_TEST_ORIGIN, "The local archive requires the development API.");
  const article = withPreparedEditorial({ ...payload.articles[0], url: "https://www.livemint.com/test-archive",
    publishedAt: current.toISOString(), publisher: "Mint", excerpt: "Isolated publisher excerpt for archive regression.",
    feedUrl: "https://www.livemint.com/rss/companies" });
  const rss = { articles: [article], receivedAt: current.toISOString(), skipped: 0,
    source: "Mint RSS", sourceUrl: "https://www.livemint.com/rss", dataStatus: "publisher-rss-personal-use-not-realtime", market: "IN", marketExcluded: 0, feeds: [] };
  let includeCurrent = true;
  await page.unroute(sourceRoute);
  await page.route(sourceRoute, route => route.fulfill({ json: { ...rss, articles: includeCurrent ? [article] : [] } }));
  await page.route("http://127.0.0.1:5100/api/v1/stories/lookup?**", route => route.fulfill({ json: { ...rss, archived: true } }));
  await page.goto("./");
  await expect(page.getByRole("region", { name: "Spill the Tea", exact: true }).locator(".tea-hook")).toHaveText(article.title);
  await expect(page.locator(".reading-byline")).toContainText("Published");
  await page.getByRole("button", { name: `Save ${article.title}`, exact: true }).click();
  includeCurrent = false;
  await navigate(page, /^Saved/);
  await expect(page).toHaveURL(new RegExp(`${base}/saved/$`));
  await page.reload();
  await page.getByRole("link", { name: /Reopen saved story/ }).click();
  await expect(page.getByRole("heading", { name: article.title, exact: true })).toBeVisible();
  await expect(page.getByText("Local archive copy, not current news.", { exact: false })).toBeVisible();
  await expect(page.getByRole("tabpanel").locator(".tea-hook")).toHaveText(article.title);
  await page.getByRole("tab", { name: "Investor Mode" }).click();
  await expect(page.getByRole("tabpanel").locator(".publisher-excerpt blockquote")).toHaveText(article.excerpt);
  await expect(page.getByRole("link", { name: "Read the original report", exact: false })).toHaveAttribute("href", article.url);
});

test("India is default and US coming-soon scope persists across every destination without source requests", async ({ page }) => {
  test.setTimeout(60_000);
  let requests = 0;
  await page.unroute(sourceRoute);
  await page.route(sourceRoute, route => { requests++; return route.fulfill({ json: responsePayload }); });
  await page.goto("./");
  await expect(page.locator(".market-picker select")).toHaveValue("IN");
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toBeVisible();
  await openMenu(page);
  await page.getByRole("combobox", { name: "Target market" }).selectOption("US");
  await expect(page.getByRole("heading", { name: "Coming soon.", exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("market-tea.reader.v1")!).market)).toBe("US");
  const before = requests;
  for (const route of ["markets", "companies", "economy", "learn", "saved", "about"]) {
    await page.goto(`${base}/${route}/`);
    await expect(page.getByRole("heading", { name: "Coming soon.", exact: true })).toBeVisible();
    await expect(page.locator(".market-picker select")).toHaveValue("US");
    await expect(page.locator(".swipe-story,.story-card,.concept-card")).toHaveCount(0);
  }
  expect(requests).toBe(before);
  await page.setViewportSize({ width: 320, height: 640 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("button", { name: "Back to Indian market", exact: true }).click();
  await expect(page.locator(".market-picker select")).toHaveValue("IN");
  await page.goto("./");
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toBeVisible();
});

test("the default Brief is quiet while every relocated control stays reachable", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("heading", { name: payload.articles[0].title })).toBeVisible();
  await expect(page.getByRole("button", { name: "Refresh", exact: true })).toBeVisible();
  await expect(page.locator(":is(.page-intro,.brief-intro,.source-status,.source-footnote,.reading-footnote,.footer,.mobile-dock):visible")).toHaveCount(0);
  await expect(page.getByText("Swipe or use the buttons. Scroll down for every explanation.", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "All sections" })).toBeHidden();
  await expect(page.getByRole("searchbox")).toBeHidden();
  await openMenu(page);
  for (const name of ["The Brief", "Markets", "Companies", "Economy", "Learn", "Saved", "Sources & how it works"]) {
    await expect(page.getByRole("navigation", { name: "All sections" }).getByRole("link", { name: new RegExp(`^${name}`) })).toBeVisible();
  }
  await expect(page.getByRole("combobox", { name: "Target market" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
});

test("all RSS feeds are default; channel selection survives save/reload and never loses cross-listed stories", async ({ page }) => {
  test.skip(!process.env.MARKET_TEA_TEST_ORIGIN, "Reviewed RSS provenance requires the local API.");
  const mint = withPreparedEditorial({ ...payload.articles[0], url: "https://www.livemint.com/test-cross-list",
    publishedAt: current.toISOString(), publisher: "Mint", excerpt: "Isolated RSS channel-selection regression.",
    feedUrl: RSS_SOURCES[0].url, feedUrls: [RSS_SOURCES[0].url, RSS_SOURCES[1].url, ...RSS_SOURCES.slice(6).map(source => source.url)] });
  const businessLine = withPreparedEditorial({ ...payload.articles[1], url: "https://www.thehindubusinessline.com/test-policy",
    publishedAt: current.toISOString(), publisher: "BusinessLine", excerpt: "Isolated second-publisher regression.",
    feedUrl: RSS_SOURCES[5].url, feedUrls: [RSS_SOURCES[5].url] });
  await page.unroute(sourceRoute);
  await page.route(sourceRoute, route => route.fulfill({ json: { articles: [mint, businessLine], receivedAt: new Date().toISOString(),
    skipped: 0, market: "IN", marketExcluded: 0, source: "Mint + BusinessLine RSS", sourceUrl: RSS_CATALOG_URL,
    dataStatus: "publisher-rss-personal-use-not-realtime", feeds: RSS_SOURCES.map(source => ({ ...source, status: "ok", error: null })) } }));
  await page.goto("./");
  await page.getByLabel("Search and filter news", { exact: true }).click();
  const picker = page.getByRole("combobox", { name: "RSS feed" });
  await expect(picker).toHaveValue("all");
  await expect(picker.locator("option")).toHaveCount(RSS_SOURCES.length + 1);
  await expect(page.locator(".story-count")).toHaveText("1 / 2 stories");
  await page.getByRole("button", { name: "Next story", exact: true }).click();
  await expect(page.getByRole("heading", { name: businessLine.title })).toBeVisible();
  await expect(page.locator(".story-count")).toHaveText("2 / 2 stories");
  for (const source of RSS_SOURCES.slice(6)) {
    await expect(picker.getByRole("option", { name: source.name, exact: true })).toBeAttached();
    await picker.selectOption(source.url);
    await expect(page.getByRole("heading", { name: mint.title })).toBeVisible();
    await expect(page.locator(".story-count")).toHaveText("1 / 1 story");
  }
  await picker.selectOption(RSS_SOURCES[1].url);
  await expect(page.getByRole("heading", { name: mint.title })).toBeVisible();
  await expect(page.locator(".story-count")).toHaveText("1 / 1 story");
  await expect(page.getByRole("button", { name: "Previous story", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: `Save ${mint.title}`, exact: true }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("market-tea.reader.v1")!).selectedFeed)).toBe(RSS_SOURCES[1].url);
  await page.reload();
  await page.getByLabel("Search and filter news", { exact: true }).click();
  await expect(picker).toHaveValue(RSS_SOURCES[1].url);
  await expect(page.getByRole("heading", { name: mint.title })).toBeVisible();
  await picker.selectOption(RSS_SOURCES[5].url);
  await expect(page.getByRole("heading", { name: businessLine.title })).toBeVisible();
  await expect(page.getByRole("heading", { name: mint.title })).toHaveCount(0);
  await picker.selectOption(RSS_SOURCES[2].url);
  await expect(page.getByRole("heading", { name: "No matching prepared stories." })).toBeVisible();
  await expect(page.locator(".story-count")).toHaveText("0 stories shown");
  await picker.selectOption("all");
  await expect(page.getByRole("heading", { name: mint.title })).toBeVisible();
  await expect(page.locator(".story-count")).toHaveText("1 / 2 stories");
});
