import { chromium } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const publicUrl = "https://zanark.github.io/SpillTheMarketTea/";
const localUrl = "http://127.0.0.1:5100/api/v1/stories";
const bundlePath = new URL("../frontend/market-tea-web/lib/public-tea.json", import.meta.url);
const reviewPath = new URL("../.local/public-tea-review.json", import.meta.url);
const hash = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");

function draftFor(url, article) {
  const entry = article.editorial.editorial;
  const draft = entry.draft;
  const tea = draft.tea.map(item => item.text);
  const eli5 = draft.eli5.map(item => item.text);
  const investor = [draft.happened.text, draft.why.text, draft.shareholder.text, draft.watchNext.text];
  if (!Number.isFinite(Date.parse(article.publishedAt)) || !Number.isFinite(Date.parse(entry.generatedAt))
    || tea.length < 3 || tea.length > 5 || eli5.length < 2 || eli5.length > 3
    || [...tea, ...eli5, ...investor].some(text => typeof text !== "string" || !text.trim() || text.length > 1800 || /[<>]/.test(text))) {
    throw new Error("A matched story has an invalid prepared write-up.");
  }
  return { url, sourceHash: hash([url, article.title, article.excerpt ?? ""]),
    publishedAt: new Date(article.publishedAt).toISOString(), generatedAt: new Date(entry.generatedAt).toISOString(), tea, eli5, investor };
}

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
        publishedAt: element.getAttribute("data-published-at"),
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
  const args = process.argv.slice(2);
  if (args.length && !(args.length === 1 && args[0] === "--review")
    && !(args.length === 2 && args[0] === "--stage" && args[1])) throw new Error("Usage: compare-public-tea.mjs [--review | --stage <approval-file-in-.local>]");
  const [publicFeed, localFeed] = await Promise.all([publicStories(), localStories()]);
  const results = { ready: [], sourceChanged: [], notPrepared: [], publicOnly: [] };
  const candidates = [];
  for (const [url, story] of publicFeed) {
    const local = localFeed.get(url);
    if (!local) results.publicOnly.push(url);
    else if (local.title !== story.title || (local.excerpt ?? "") !== story.excerpt
      || (story.publishedAt && Date.parse(story.publishedAt) !== Date.parse(local.publishedAt))) results.sourceChanged.push(url);
    else if (local.editorial?.status !== "ready" || !local.editorial.editorial?.draft?.tea?.length
      || !local.editorial.editorial.draft.eli5?.length) results.notPrepared.push(url);
    else {
      results.ready.push(url);
      if (args.length) {
        const entry = draftFor(url, local);
        candidates.push({ digest: hash(entry), entry });
      }
    }
  }
  let staged = 0;
  if (args[0] === "--review") await writeFile(reviewPath, JSON.stringify(candidates, null, 2) + "\n");
  if (args[0] === "--stage") {
    if (!/^[a-zA-Z0-9_-]+\.json$/.test(args[1]) || args[1] === "public-tea-review.json")
      throw new Error("Provide the basename of a separate approval JSON file in .local.");
    const approvals = JSON.parse(await readFile(new URL(`../.local/${args[1]}`, import.meta.url), "utf8"));
    if (!Array.isArray(approvals) || approvals.length > 200 || !approvals.every(value => typeof value === "string" && /^[a-f0-9]{64}$/.test(value)))
      throw new Error("Approvals must be an array of reviewed write-up SHA-256 digests.");
    const approved = new Set(approvals);
    const entries = candidates.filter(({ digest, entry }) => approved.has(digest) && publicFeed.get(entry.url)?.publishedAt)
      .map(({ entry }) => entry)
      .sort((a, b) => a.url.localeCompare(b.url));
    if (!entries.length) throw new Error("No current exact matches have an approved write-up. The existing bundle was not changed.");
    await writeFile(bundlePath, JSON.stringify({ version: 1, entries }) + "\n");
    staged = entries.length;
  }
  console.log(JSON.stringify({
    observedAt: new Date().toISOString(), scope: "Default All feeds Brief on Pages in a fresh browser; limited to admitted, visible stories.",
    publicStories: publicFeed.size, localStories: localFeed.size,
    localOnly: [...localFeed.keys()].filter(url => !publicFeed.has(url)).length,
    counts: Object.fromEntries(Object.entries(results).map(([key, urls]) => [key, urls.length])),
    results, staged, published: false,
  }, null, 2));
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
