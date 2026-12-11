import { chromium } from "@playwright/test";

const publicUrl = "https://zanark.github.io/SpillTheMarketTea/";
const localUrl = "http://127.0.0.1:5100/api/v1/stories";

async function localStories() {
  const response = await fetch(localUrl, { redirect: "error", signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`Local stories returned HTTP ${response.status}.`);
  const { articles } = await response.json();
  if (!Array.isArray(articles)) throw new Error("The local API did not return an article list.");
  return new Map(articles.map(article => [article.url, article]));
}

async function publicStories() {
  const browser = await chromium.launch({ channel: process.platform === "win32" ? "msedge" : undefined });
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    page.setDefaultTimeout(8_000);
    await page.route("**/*", route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.protocol !== "https:" || !["GET", "HEAD"].includes(request.method())
        || ["image", "font", "media"].includes(request.resourceType())) return route.abort();
      return route.continue();
    });
    const response = await page.goto(publicUrl, { waitUntil: "domcontentloaded", timeout: 20_000 });
    if (!response?.ok() || page.url() !== publicUrl) throw new Error("Could not open the expected Pages edition.");
    const card = page.locator('.carousel-slot[data-active="true"] article[data-story-id]');
    await card.waitFor({ timeout: 50_000 }).catch(error => {
      throw new Error("Pages exposed no readable RSS deck; an overlap cannot be determined.", { cause: error });
    });
    const count = Number((await page.locator(".story-count strong").textContent())?.match(/^1 \/ (\d+)$/)?.[1]);
    if (!Number.isInteger(count) || count < 1 || count > 200) throw new Error("Unexpected public RSS queue size.");
    const stories = new Map();
    const next = page.getByRole("button", { name: "Next story", exact: true });
    for (let index = 0; index < count; index++) {
      const result = await card.evaluate(element => ({
        url: element.getAttribute("data-story-id"),
        title: element.querySelector("h2")?.textContent,
        excerpt: element.querySelector(".publisher-feed-text")?.textContent ?? "",
        originalUrl: element.querySelector(".tea-narrative .original-report")?.getAttribute("href"),
      }));
      if (!result.url || !result.title || result.url !== result.originalUrl || stories.has(result.url)) {
        throw new Error(`Public story ${index + 1} has missing, repeated or inconsistent RSS identity.`);
      }
      stories.set(result.url, result);
      if (index + 1 < count) {
        await next.click();
        await page.waitForFunction(url => document.querySelector('.carousel-slot[data-active="true"] article[data-story-id]')
          ?.getAttribute("data-story-id") !== url, result.url);
      }
    }
    if (Number((await page.locator(".story-count strong").textContent())?.split(" / ")[1]) !== count)
      throw new Error("The public RSS queue changed during comparison.");
    return stories;
  } finally {
    await browser.close();
  }
}

try {
  const [publicFeed, localFeed] = await Promise.all([publicStories(), localStories()]);
  const results = { ready: [], sourceChanged: [], notPrepared: [], publicOnly: [] };
  for (const [url, story] of publicFeed) {
    const local = localFeed.get(url);
    if (!local) results.publicOnly.push(url);
    else if (local.title !== story.title || (local.excerpt ?? "") !== story.excerpt) results.sourceChanged.push(url);
    else if (local.editorial?.status !== "ready" || !local.editorial.editorial?.draft?.tea?.length
      || !local.editorial.editorial.draft.eli5?.length) results.notPrepared.push(url);
    else results.ready.push(url);
  }
  console.log(JSON.stringify({
    observedAt: new Date().toISOString(), scope: "Default All feeds Brief on Pages in a fresh browser; limited to admitted, visible stories.",
    publicStories: publicFeed.size, localStories: localFeed.size,
    localOnly: [...localFeed.keys()].filter(url => !publicFeed.has(url)).length,
    counts: Object.fromEntries(Object.entries(results).map(([key, urls]) => [key, urls.length])),
    results, published: false,
  }, null, 2));
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
