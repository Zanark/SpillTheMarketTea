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
  story: { type: "string" },
  headline: { type: "string" },
} });
if (!/^\d{4}-\d{2}-\d{2}$/.test(values.date)
  || !Number.isFinite(Date.parse(values.date))
  || new Date(values.date).toISOString().slice(0, 10) !== values.date
  || !limitOf(values.limit)) {
  throw new Error("Specify a valid --date YYYY-MM-DD and --limit 1–20.");
}
if (values.headline !== undefined && (!values.story || !values.headline.trim() || values.headline.length > 150)) {
  throw new Error("A reviewed --headline (up to 150 characters) requires the exact --story URL.");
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
  return (!values.story || article.url === values.story)
    && typeof article.title === "string" && article.title.trim() && typeof article.publisher === "string"
    && typeof article.url === "string" && article.url.startsWith("https://")
    && article.publishedAt && Number.isFinite(Date.parse(article.publishedAt))
    && dateInIndia.format(new Date(article.publishedAt)) === values.date
    && article.editorial?.status === "ready" && receipt?.model?.startsWith("github-copilot/")
    && receipt.draft?.happened?.basis === "reported" && receipt.draft.happened.text?.trim()
    && receipt.draft?.tea?.length && receipt.draft.tea.every((beat) => typeof beat.text === "string" && beat.text.trim());
});
if (!candidates.length) throw new Error(`No prepared Tea stories for ${values.date} IST; no cards created.`);

const template = `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box}
body{margin:0;width:1080px;height:1440px;padding:65px 84px;background:
radial-gradient(ellipse at 92% 63%,#273f39 0%,transparent 47%),
radial-gradient(ellipse at 8% 0%,#243d35 0%,transparent 55%),#101c19;
color:#f3e7d0;font-family:"Segoe UI",sans-serif;overflow:hidden}
header,footer,.label{font:500 19px/1.4 Consolas,monospace;letter-spacing:.12em}
header,footer{display:flex;justify-content:space-between;align-items:center;color:#bdcbbf}
header strong{display:flex;align-items:center;gap:15px;font:italic 600 30px Georgia,serif;letter-spacing:0;color:#f3e7d0}
.seal{display:grid;place-items:center;width:47px;height:47px;border:1px solid #c5aa78;border-radius:50%;font:24px Georgia,serif;color:#e7c68e}
main{position:relative;margin-top:96px;overflow-wrap:anywhere}
.label{color:#e7c68e;text-transform:uppercase}
h1{font-size:var(--headline,92px);font-weight:600;line-height:1.02;letter-spacing:-.047em;margin:19px 0 35px;text-wrap:pretty}
h1 em{display:block;color:#cad9c9;font:italic 400 1.05em/1.08 Georgia,serif;letter-spacing:-.045em}
p{font:400 32px/1.35 "Segoe UI",sans-serif;color:#d5dfd4;margin:13px 0 0}
section{max-width:755px}
section::before{content:"";display:block;width:68px;height:2px;background:#cda366;margin:0 0 24px}
aside{margin-top:28px;max-width:550px}
aside p{font-size:24px}
#art{position:absolute;right:54px;bottom:165px;width:365px;height:330px}
footer{position:absolute;bottom:56px;left:84px;right:84px;letter-spacing:.04em}
footer span:last-child{text-align:right}
</style><header><strong><span class="seal" aria-hidden="true">T</span>The Market Tea</strong><span>INDIA / FRESH BREW</span></header>
<svg id="art" viewBox="0 0 380 345" aria-hidden="true">
  <circle cx="191" cy="176" r="152" fill="#162923" stroke="#92ad9b" stroke-opacity=".22"/>
  <circle cx="191" cy="176" r="126" fill="none" stroke="#92ad9b" stroke-opacity=".18"/>
  <g fill="none" stroke="#c6a674" stroke-width="2.3" stroke-linecap="round">
    <path d="M92 207h184l-17 35q-12 30-58 30h-34q-46 0-58-30z" fill="#233b32"/>
    <path d="M270 217c48-16 51 24-10 29M80 281q102 42 209 0" />
    <path d="M149 177c-30-31 31-63 7-95m40 97c-24-44 34-56 13-112m24 115c-20-19 20-40 16-65" opacity=".8"/>
    <path d="M302 131h21m-10.5-10.5v21M87 129h13m-6.5-6.5v13" opacity=".5"/>
  </g>
  <ellipse cx="184" cy="207" rx="92" ry="15" fill="#243f34" stroke="#c6a674" stroke-width="2.3"/>
  <path d="M121 209q66-15 126 0" fill="none" stroke="#93ad9a" stroke-opacity=".5" stroke-width="1.5"/>
</svg>
<main><div class="label" id="source"></div><h1></h1><section><div class="label">Spill the Tea / The short pour</div></section><aside hidden><div class="label">Conditional stock effect</div></aside></main>
<footer><span>EDUCATIONAL / NOT INVESTMENT ADVICE</span><span>FULL TEA &amp; SOURCE IN CAPTION</span></footer>`;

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
    const title = values.headline?.trim() ?? article.title;
    const summary = receipt.draft.happened.text;
    const fits = await page.evaluate(({ title, source, summary, condition }) => {
      const heading = document.querySelector("h1");
      const [lead, ...accent] = title.split(/\r?\n/);
      heading.textContent = lead;
      if (accent.length) {
        const emphasis = document.createElement("em");
        emphasis.textContent = accent.join(" ");
        heading.append(emphasis);
      }
      document.querySelector("#source").textContent = source;
      function append(parent, text) {
        const paragraph = document.createElement("p");
        paragraph.textContent = text;
        parent.append(paragraph);
      }
      append(document.querySelector("section"), summary);
      const aside = document.querySelector("aside");
      if (condition) {
        aside.hidden = false;
        const { symbol, direction, condition: caveat } = condition;
        append(aside, `${symbol} · ${direction.replaceAll("-", " ")} — ${caveat}`);
      }
      const art = document.querySelector("#art");
      for (let size = 94; size >= 58; size -= 6) {
        heading.style.setProperty("--headline", `${size}px`);
        const top = art.getBoundingClientRect().top;
        if (heading.getBoundingClientRect().height <= size * 3.25
          && document.querySelector("section").getBoundingClientRect().bottom <= top + 30
          && (aside.hidden || aside.getBoundingClientRect().bottom <= document.querySelector("footer").getBoundingClientRect().top - 35)) {
          return true;
        }
      }
      return false;
    }, { title, source: `${article.publisher} / ${displayDate.format(new Date(article.publishedAt))} IST`,
      summary, condition: conditions[0] });
    if (!fits) {
      skipped.push({ url: article.url, reason: "The headline or short pour exceeds the poster layout. A reviewed brief headline may fit." });
      continue;
    }
    if (!exported.length) await mkdir(output, { recursive: true });
    const file = `${String(exported.length + 1).padStart(2, "0")}-story.png`;
    const caption = file.replace(".png", "-caption.txt");
    await page.screenshot({ path: join(output, file) });
    const captionText = [
      title.replace(/\s+/g, " "),
      ...receipt.draft.tea.map((beat) => beat.text),
      ...conditions.map(({ symbol, direction, condition }) => `${symbol} · ${direction.replaceAll("-", " ")} — ${condition}`),
      `Original headline (${article.publisher}): ${article.title}`,
      `Source: ${article.url}`,
      `Published: ${article.publishedAt} · Copilot-prepared editorial context, not investment advice.`,
    ].join("\n\n");
    await writeFile(join(output, caption), captionText + "\n", { flag: "wx" });
    exported.push({ file, caption, posterHeadline: title, title: article.title, url: article.url, publisher: article.publisher,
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
