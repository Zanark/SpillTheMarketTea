import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { chromium } from "playwright";

const width = 1080, height = 1440;
const limitOf = (value) => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 20;
const dateInIndia = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" });
const displayDate = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata",
});
const { values } = parseArgs({ options: {
  date: { type: "string", default: dateInIndia.format(new Date()) },
  limit: { type: "string", default: "3" },
  channel: { type: "string" },
} });
if (!/^\d{4}-\d{2}-\d{2}$/.test(values.date)
  || !Number.isFinite(Date.parse(values.date))
  || new Date(values.date).toISOString().slice(0, 10) !== values.date
  || !limitOf(values.limit)) {
  throw new Error("Specify a valid --date YYYY-MM-DD and --limit 1–20.");
}

const output = resolve(".local", "story-cards", new Date().toISOString().replaceAll(":", "-"));
const response = await fetch("http://127.0.0.1:5100/api/v1/stories", {
  signal: AbortSignal.timeout(15_000), redirect: "error",
});
if (!response.ok) throw new Error(`Local stories API returned HTTP ${response.status}.`);
const feed = await response.json();
if (!Array.isArray(feed.articles)) throw new Error("Local stories API returned no article list.");
const candidates = feed.articles.filter((article) => {
  const receipt = article.editorial?.editorial;
  return typeof article.title === "string" && article.title.trim() && typeof article.publisher === "string"
    && typeof article.url === "string" && article.url.startsWith("https://")
    && article.publishedAt && Number.isFinite(Date.parse(article.publishedAt))
    && dateInIndia.format(new Date(article.publishedAt)) === values.date
    && article.editorial?.status === "ready" && receipt?.model?.startsWith("github-copilot/")
    && receipt.draft?.tea?.length && receipt.draft.tea.every((beat) => typeof beat.text === "string" && beat.text.trim());
});
if (!candidates.length) throw new Error(`No prepared Tea stories for ${values.date} IST; no cards created.`);

const template = `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box}
body{margin:0;width:1080px;height:1440px;padding:60px 66px;background:
radial-gradient(ellipse at 94% 8%,#376257 0%,transparent 42%),
radial-gradient(ellipse at 0% 100%,#5b402e 0%,transparent 45%),#151c1b;
color:#fff3dc;font-family:Georgia,serif}
body::before{content:"";position:absolute;inset:30px;border:1px solid #fff3dc30;border-radius:26px;pointer-events:none}
header,footer,.label{font:600 19px/1.3 "Segoe UI",sans-serif;letter-spacing:.13em;color:#e9c692}
header{display:flex;justify-content:space-between;align-items:center;padding-bottom:24px;border-bottom:1px solid #fff3dc44}
header strong{font:italic 600 38px Georgia,serif;letter-spacing:0;color:#fff3dc}
main{margin-top:24px;padding-bottom:20px;overflow-wrap:anywhere}
h1{font-size:clamp(44px,var(--headline,58px),58px);line-height:1.04;margin:16px 0 25px;letter-spacing:-.025em}
section{padding:23px 27px;background:#151c1bad;border:1px solid #fff3dc32;border-radius:18px}
p{font-size:var(--body,30px);line-height:1.23;margin:13px 0 0}
aside{margin-top:21px}
aside p{font-family:"Segoe UI",sans-serif;font-size:var(--impact,24px)}
footer{position:absolute;bottom:55px;left:66px;right:66px;border-top:1px solid #fff3dc44;padding-top:16px;letter-spacing:.06em}
</style><header><strong>The Market Tea</strong><span>INDIA &middot; FRESH BREW</span></header>
<main><div class="label" id="source"></div><h1></h1><section><div class="label">Spill the Tea &middot; Copilot-prepared</div></section><aside hidden><div class="label">Conditional stock effects</div></aside></main>
<footer>Educational context, not investment advice &middot; Source link in receipt</footer>`;

const browser = await chromium.launch({ channel: values.channel });
const exported = [], skipped = [];
try {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.route("**/*", (route) => route.abort());
  for (const article of candidates) {
    if (exported.length >= Number(values.limit)) break;
    const receipt = article.editorial.editorial;
    const impacts = article.marketAnalysis?.status === "ready" ? article.marketAnalysis.analysis?.stocks ?? [] : [];
    const conditions = impacts.map(({ stock, analysis }) => ({
      symbol: stock.symbol, direction: analysis.direction, condition: analysis.condition,
    }));
    await page.setContent(template);
    const fits = await page.evaluate(({ title, source, tea, conditions }) => {
      document.querySelector("h1").textContent = title;
      document.querySelector("#source").textContent = source;
      function append(parent, text) {
        const paragraph = document.createElement("p");
        paragraph.textContent = text;
        parent.append(paragraph);
      }
      for (const text of tea) append(document.querySelector("section"), text);
      const aside = document.querySelector("aside");
      aside.hidden = conditions.length === 0;
      for (const { symbol, direction, condition } of conditions) {
        append(aside, `${symbol} · ${direction.replaceAll("-", " ")} — ${condition}`);
      }
      const main = document.querySelector("main"), footer = document.querySelector("footer");
      for (let size = 30; size >= 24; size -= 2) {
        main.style.setProperty("--body", `${size}px`);
        main.style.setProperty("--headline", `${size + 28}px`);
        main.style.setProperty("--impact", `${size - 4}px`);
        if (main.getBoundingClientRect().bottom <= footer.getBoundingClientRect().top) return true;
      }
      return false;
    }, { title: article.title, source: `${article.publisher} headline · ${displayDate.format(new Date(article.publishedAt))} IST`,
      tea: receipt.draft.tea.map((beat) => beat.text), conditions });
    if (!fits) {
      skipped.push({ url: article.url, reason: "Complete text does not fit at the minimum readable type size." });
      continue;
    }
    if (!exported.length) await mkdir(output, { recursive: true });
    const file = `${String(exported.length + 1).padStart(2, "0")}-story.png`;
    await page.screenshot({ path: join(output, file) });
    exported.push({ file, title: article.title, url: article.url, publisher: article.publisher,
      publishedAt: article.publishedAt, model: receipt.model, generatedAt: receipt.generatedAt,
      marketAnalysisStatus: article.marketAnalysis?.status ?? "unavailable", conditions });
  }
} finally {
  await browser.close();
}

if (!exported.length) throw new Error(`All ${skipped.length} eligible stories exceeded the card's reading area; no cards created.`);
await writeFile(join(output, "receipt.json"), JSON.stringify({
  date: values.date, timeZone: "Asia/Kolkata", feedReceivedAt: feed.receivedAt, candidateCount: candidates.length,
  exported, skipped, note: "Local review only. Review text and rights before sharing; no publisher photos are used.",
}, null, 2) + "\n", { flag: "wx" });
console.log(`${exported.length} local review cards created; ${skipped.length} skipped for length. ${output}`);
