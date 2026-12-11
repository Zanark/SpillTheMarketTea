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
  all: { type: "boolean" },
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
if (values.all && values.story) throw new Error("--all exports the whole date; omit --story.");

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
const notReady = values.all ? feed.articles.filter((article) =>
  Number.isFinite(Date.parse(article.publishedAt)) && dateInIndia.format(new Date(article.publishedAt)) === values.date
  && !candidates.includes(article)
).map(({ title, url, editorial }) => ({ title, url, reason: `No eligible prepared Tea (${editorial?.status ?? "unavailable"}).` })) : [];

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
.compact main{margin-top:60px}
.compact h1{margin-bottom:26px}
.compact p{font-size:30px}
.compact aside{margin-top:28px}
.compact aside p{font-size:25px}
</style><header><img id="wordmark" alt="The Market Tea"><span>INDIA / FRESH BREW</span></header>
<main><div class="label" id="source"></div><h1></h1><section><div class="label">Spill the Tea / The short pour</div></section><aside hidden><div class="label">Conditional stock effect</div></aside></main>
<footer><span>EDUCATIONAL / NOT INVESTMENT ADVICE</span><span>FULL TEA &amp; SOURCE IN CAPTION</span></footer>`;

const browser = await chromium.launch({ channel: values.channel });
const exported = [], skipped = [];
const captions = [];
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
  const mastheads = new Map();
  for (const article of candidates) {
    if (!values.all && exported.length >= Number(values.limit)) break;
    const receipt = article.editorial.editorial;
    const impacts = article.marketAnalysis?.status === "ready" ? article.marketAnalysis.analysis?.stocks ?? [] : [];
    const conditions = impacts.map(({ stock, analysis }) => ({
      symbol: stock.symbol, direction: analysis.direction, condition: analysis.condition,
    }));
    await page.setContent(template);
    const title = values.headline?.trim() ?? article.title;
    const summary = values["short-pour"]?.trim() ?? receipt.draft.happened.text;
    const offset = createHash("sha256").update(article.url).digest().readUInt32BE() % catalog.length;
    if (usedFonts.size === catalog.length) usedFonts.clear();
    const teaFont = [...catalog.slice(offset), ...catalog.slice(0, offset)].find((family) => !usedFonts.has(family));
    if (!mastheads.has(teaFont)) {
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
      mastheads.set(teaFont, (await brand.locator("#poster-brand").screenshot({ omitBackground: true })).toString("base64"));
    }
    await page.locator("#wordmark").evaluate(async (img, png) => {
      img.src = `data:image/png;base64,${png}`;
      await img.decode();
    }, mastheads.get(teaFont));
    const placement = await page.evaluate(({ title, source, summary, condition, batch }) => {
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
      function fits(start, min, lines, clearance) {
        for (let size = start; size >= min; size -= 6) {
          heading.style.setProperty("--headline", `${size}px`);
          if (heading.getBoundingClientRect().height <= size * lines
            && main.getBoundingClientRect().bottom <= footer.getBoundingClientRect().top - clearance) return true;
        }
        return false;
      }
      if (fits(94, 58, 3.25, 80)) return "standard";
      if (!batch) return null;
      document.body.classList.add("compact");
      if (fits(76, 52, 5.15, 54)) return "compact";
      if (condition) {
        aside.hidden = true;
        if (fits(76, 52, 5.15, 54)) return "condition-in-caption";
      }
      return null;
    }, { title, source: `${article.publisher} / ${displayDate.format(new Date(article.publishedAt))} IST`,
      summary, condition: conditions[0], batch: values.all });
    if (!placement) {
      skipped.push({ title: article.title, url: article.url, reason: "The headline or short pour exceeds the poster layout. A reviewed brief headline may fit." });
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
    if (values.all) captions.push(captionText);
    else await writeFile(join(output, caption), captionText + "\n", { flag: "wx" });
    exported.push({ file, caption: values.all ? `index.html#${file.replace(".png", "")}` : caption, placement,
      posterHeadline: title, shortPour: summary, teaFont, title: article.title, url: article.url, publisher: article.publisher,
      publishedAt: article.publishedAt, model: receipt.model, generatedAt: receipt.generatedAt,
      marketAnalysisStatus: article.marketAnalysis?.status ?? "unavailable", conditions });
  }
} finally {
  await browser.close();
}

if (!exported.length) throw new Error(`All ${skipped.length} eligible stories exceeded the card's reading area; no cards created.`);
if (values.all) {
  const escape = (text) => String(text ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  const items = exported.map(({ file, posterHeadline, url, publisher, marketAnalysisStatus }, index) => {
    const caption = captions[index];
    return `<article id="${file.replace(".png", "")}"><a href="${file}" download><img src="${file}" width="1080" height="1440"
      loading="lazy" alt="${escape(posterHeadline)}"></a><div><h2>${index + 1}. ${escape(posterHeadline)}</h2>
      <p><a href="${escape(url)}">${escape(publisher)} source</a> · Stock analysis: ${escape(marketAnalysisStatus)}</p>
      <label>Full caption<textarea readonly rows="14">${escape(caption)}</textarea></label>
      <button type="button">Copy caption</button> <a href="${file}" download>Download PNG</a>
      <small role="status">${[...caption].length > 2200 ? "Over 2,200 characters; shorten before posting." : ""}</small></div></article>`;
  });
  const omissions = [...skipped, ...notReady];
  await writeFile(join(output, "index.html"), `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Market Tea Instagram | ${values.date}</title>
<style>
*{box-sizing:border-box}body{max-width:1100px;margin:auto;padding:24px;color:#f3e7d0;background:#101c19;font:16px/1.5 system-ui}
a{color:#a8d1b9}h1,h2{font-family:"Times New Roman",serif}article{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);
gap:24px;border-top:1px solid #536a60;padding:24px 0}article h2{margin-top:0}img{display:block;width:100%;height:auto}
textarea{display:block;width:100%;margin:6px 0 12px;padding:12px;background:#1a2c26;color:inherit;font:inherit;resize:vertical;min-height:110px}
button{font:inherit;padding:6px 12px;margin-right:8px;cursor:pointer}small{display:block;margin-top:8px}
@media(max-width:680px){article{grid-template-columns:1fr}}
</style><h1>Market Tea Instagram · ${values.date} IST</h1>
<p>${exported.length} cards · ${omissions.length} not exported. Local review only: review the copy and source rights before posting.</p>
${omissions.length ? `<details><summary>Stories not exported</summary><ul>${omissions.map(({ title, reason }) =>
    `<li>${escape(title)} — ${escape(reason)}</li>`).join("")}</ul></details>` : ""}
${items.join("\n")}
<script>document.addEventListener("click", async event => {
  if (!(event.target instanceof HTMLButtonElement)) return;
  const box = event.target.parentElement;
  const caption = box.querySelector("textarea");
  caption.focus();
  caption.select();
  try {
    await navigator.clipboard.writeText(caption.value);
    event.target.textContent = "Copied";
  } catch {
    event.target.textContent = "Selected — press Ctrl+C to copy";
  }
});</script></html>`, { flag: "wx" });
}
await writeFile(join(output, "receipt.json"), JSON.stringify({
  date: values.date, timeZone: "Asia/Kolkata", feedReceivedAt: feed.receivedAt, candidateCount: candidates.length,
  exported, skipped, notReady, note: "Local review only. Review text and rights before sharing; no publisher photos are used.",
}, null, 2) + "\n", { flag: "wx" });
console.log(`${exported.length} local review cards created; ${skipped.length} skipped for length. ${output}`);
