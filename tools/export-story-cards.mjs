import { createHash } from "node:crypto";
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
  "short-pour": { type: "string" },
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
if (values["short-pour"] !== undefined && (!values.story || !values["short-pour"].trim() || values["short-pour"].length > 320)) {
  throw new Error("A reviewed --short-pour (up to 320 characters) requires the exact --story URL.");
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
header{border-bottom:1px solid #bdcbbf44;padding-bottom:24px}
header img{display:block;width:360px;height:auto}
main{position:relative;margin-top:95px;overflow-wrap:anywhere}
.label{color:#e7c68e;text-transform:uppercase}
h1{font:400 var(--headline,92px)/1.02 "Times New Roman",Times,serif;letter-spacing:-.045em;margin:19px 0 35px;text-wrap:pretty}
h1 em{display:block;color:#cad9c9;font-style:italic;font-weight:400}
p{font:400 34px/1.35 "Segoe UI","Segoe UI Emoji",sans-serif;margin:13px 0 0;text-align:justify}
section{max-width:755px}
section::before{content:"";display:block;width:68px;height:2px;background:#cda366;margin:0 0 24px}
aside{margin-top:42px;max-width:680px}
aside p{font-size:27px}
footer{position:absolute;bottom:56px;left:84px;right:84px;letter-spacing:.04em;padding-top:18px;border-top:1px solid #bdcbbf44}
footer span:last-child{text-align:right}
</style><header><img id="wordmark" alt="The Market Tea"><span>INDIA / FRESH BREW</span></header>
<main><div class="label" id="source"></div><h1></h1><section><div class="label">Spill the Tea / The short pour</div></section><aside hidden><div class="label">Conditional stock effect</div></aside></main>
<footer><span>EDUCATIONAL / NOT INVESTMENT ADVICE</span><span>FULL TEA &amp; SOURCE IN CAPTION</span></footer>`;

const browser = await chromium.launch({ channel: values.channel });
const exported = [], skipped = [];
try {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.route("**/*", (route) => route.abort());
  const reader = "http://127.0.0.1:3101";
  const brand = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: "no-preference" });
  await brand.route("**/*", (route) => {
    const request = route.request();
    return new URL(request.url()).origin === reader && request.method() === "GET" ? route.continue() : route.abort();
  });
  const brandResponse = await brand.goto(`${reader}/learn/`, { timeout: 15_000 });
  if (!brandResponse?.ok()) throw new Error("The local reader must be running to capture its masthead.");
  await brand.locator(".masthead-brand .tea-lettering[data-font-count='30']").waitFor({ timeout: 15_000 });
  const catalog = await brand.evaluate(async () => {
    const response = await fetch("/fonts/tea/manifest.json");
    if (!response.ok) throw new Error("The website's Tea font catalog is unavailable.");
    const manifest = await response.json();
    return manifest.fonts?.map((font) => font.family);
  });
  if (!Array.isArray(catalog) || catalog.length !== 30 || new Set(catalog).size !== 30) {
    throw new Error("The website must offer 30 distinct Tea fonts.");
  }
  await brand.addStyleTag({ content: `
    html,body{background:transparent!important}
    body *{visibility:hidden!important}
    #poster-brand,#poster-brand *{visibility:visible!important}
    #poster-brand{position:fixed;inset:0 auto auto 0;width:max-content;background:transparent;
      display:block;padding:8px;--header-green:#84bda4;--surface:#202421;color:#efeee8}
    #poster-brand .masthead-brand{width:max-content;padding:0;color:inherit;text-decoration:none}
  ` });
  const usedFonts = new Set();
  for (const article of candidates) {
    if (exported.length >= Number(values.limit)) break;
    const receipt = article.editorial.editorial;
    const impacts = article.marketAnalysis?.status === "ready" ? article.marketAnalysis.analysis?.stocks ?? [] : [];
    const conditions = impacts.map(({ stock, analysis }) => ({
      symbol: stock.symbol, direction: analysis.direction, condition: analysis.condition,
    }));
    await page.setContent(template);
    const title = values.headline?.trim() ?? article.title;
    const summary = values["short-pour"]?.trim() ?? receipt.draft.happened.text;
    const offset = createHash("sha256").update(article.url).digest().readUInt32BE() % catalog.length;
    const teaFont = [...catalog.slice(offset), ...catalog.slice(0, offset)].find((family) => !usedFonts.has(family));
    await brand.waitForFunction((family) => {
      const source = document.querySelector(".masthead-brand");
      if (source?.querySelector(".tea-lettering")?.dataset.font !== family) return false;
      if (!getComputedStyle(source).fontFamily.includes("Times New Roman")) {
        throw new Error("The website masthead is not using Times New Roman for its fixed lettering.");
      }
      document.querySelector("#poster-brand")?.remove();
      const wrapper = document.createElement("div");
      wrapper.id = "poster-brand";
      wrapper.className = "newspaper-masthead";
      wrapper.append(source.cloneNode(true));
      document.body.append(wrapper);
      return true;
    }, teaFont, { timeout: 20_000 });
    const logo = (await brand.locator("#poster-brand").screenshot({ omitBackground: true })).toString("base64");
    await page.locator("#wordmark").evaluate(async (img, png) => {
      img.src = `data:image/png;base64,${png}`;
      await img.decode();
    }, logo);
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
      const footer = document.querySelector("footer");
      const main = document.querySelector("main");
      for (let size = 94; size >= 58; size -= 6) {
        heading.style.setProperty("--headline", `${size}px`);
        if (heading.getBoundingClientRect().height <= size * 3.25
          && main.getBoundingClientRect().bottom <= footer.getBoundingClientRect().top - 80) {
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
    usedFonts.add(teaFont);
    const captionText = [
      title.replace(/\s+/g, " "),
      ...receipt.draft.tea.map((beat) => beat.text),
      ...conditions.map(({ symbol, direction, condition }) => `${symbol} · ${direction.replaceAll("-", " ")} — ${condition}`),
      `Original headline (${article.publisher}): ${article.title}`,
      `Source: ${article.url}`,
      `Published: ${article.publishedAt} · Copilot-prepared editorial context, not investment advice.`,
    ].join("\n\n");
    await writeFile(join(output, caption), captionText + "\n", { flag: "wx" });
    exported.push({ file, caption, posterHeadline: title, shortPour: summary, teaFont, title: article.title, url: article.url, publisher: article.publisher,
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
