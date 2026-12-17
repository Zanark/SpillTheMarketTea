import { createHash, randomInt } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { chromium } from "playwright";
import { badgePath, stockBadgeNote, storyBadges } from "../frontend/market-tea-web/lib/story-badges.ts";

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
  "include-receipt": { type: "string" },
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
if (values["include-receipt"] && !values.all) throw new Error("--include-receipt requires --all.");

const output = resolve(".local", "story-cards", new Date().toISOString().replaceAll(":", "-"));
async function readStories(path) {
  const response = await fetch(`http://127.0.0.1:5100/api/v1/stories${path}`, {
    signal: AbortSignal.timeout(15_000), redirect: "error",
  });
  if (!response.ok) throw new Error(`Local stories API returned HTTP ${response.status} for ${path || "current feed"}.`);
  const result = await response.json();
  if (!Array.isArray(result.articles)) throw new Error("Local stories API returned no article list.");
  return result;
}
const feed = await readStories("");
const previouslyExported = new Set();
if (values["include-receipt"]) {
  const previous = JSON.parse(await readFile(values["include-receipt"], "utf8"));
  if (previous.date !== values.date || !Array.isArray(previous.exported)) {
    throw new Error("The included receipt must be for the same publication date.");
  }
  const current = new Set(feed.articles.map(({ url }) => url));
  for (const { url } of previous.exported) {
    if (typeof url !== "string" || !url.startsWith("https://")) throw new Error("Invalid source URL in the included receipt.");
    if (previouslyExported.has(url)) continue;
    previouslyExported.add(url);
    if (current.has(url)) continue;
    const archived = await readStories(`/lookup?${new URLSearchParams({ url })}`);
    const original = archived.articles.find(article => article.url === url);
    if (!original) throw new Error(`The archive did not return ${url}.`);
    feed.articles.push(original);
  }
}
const candidates = feed.articles.filter((article) => {
  const receipt = article.editorial?.editorial;
  return (!values.story || article.url === values.story)
    && typeof article.title === "string" && article.title.trim() && typeof article.publisher === "string"
    && typeof article.url === "string" && article.url.startsWith("https://")
    && article.publishedAt && Number.isFinite(Date.parse(article.publishedAt))
    && dateInIndia.format(new Date(article.publishedAt)) === values.date
    && article.editorial?.status === "ready" && receipt?.model?.startsWith("github-copilot/")
    && receipt.draft?.tea?.length && receipt.draft.tea.every((beat) => typeof beat.text === "string" && beat.text.trim());
});
if (!candidates.length) throw new Error(`No prepared Tea stories for ${values.date} IST; no cards created.`);
const eligibleUrls = new Set(candidates.map(({ url }) => url));
for (const url of previouslyExported) {
  if (!eligibleUrls.has(url)) throw new Error(`A previously exported story is no longer eligible: ${url}.`);
}
const notReady = values.all ? feed.articles.filter((article) =>
  Number.isFinite(Date.parse(article.publishedAt)) && dateInIndia.format(new Date(article.publishedAt)) === values.date
  && !candidates.includes(article)
).map(({ title, url, editorial }) => ({ title, url, reason: `No eligible prepared Tea (${editorial?.status ?? "unavailable"}).` })) : [];

const topicRules = [
  ["Reliance / KG gas settlement", /\b(?:kg[-\s]?d6|kg basin|gas migration dispute)\b/i],
  ["Tata Sons / listing dispute", /\b(?:tata sons|tata dispute)\b/i],
  ["SpiceJet / airline operations", /\bspicejet\b/i],
  ["Atomberg IPO", /\batomberg\b/i],
  ["Svatantra Microfin IPO", /\bsvatantra microfin\b/i],
  ["OYO / Oravel IPO", /\b(?:oyo|oravel stays)\b/i],
  ["Gold, silver and jewellery", /\b(?:gold|silver|jewellery|jewellers?|mcx)\b/i],
  ["India / Czech trade", /\bczech\b/i],
  ["India / UK trade", /\b(?:india[- ]uk|scotch whisky)\b/i],
  ["Rupee and currencies", /\b(?:rupee|forex)\b/i],
  ["Dividends, splits and bonuses", /\b(?:dividends?|stock split|bonus record dates?)\b/i],
  ["IPOs and share offerings", /\b(?:ipos?|anchor book|anchor round|ofs)\b/i],
  ["Market indices and daily moves", /\b(?:sensex|nifty(?: 50)?)\b/i],
  ["Funds and investing", /\b(?:mutual funds?|brokerages?|block deals?|stocks to (?:buy|watch))\b/i],
  ["Trade, energy and supply chains", /\b(?:trade|freight|energy|crude|oil|imports?|exports?)\b/i],
  ["Banking, savings and payments", /\b(?:banks?|term deposits?|lending|payments)\b/i],
  ["Economy, jobs and inflation", /\b(?:inflation|jobs|growth forecast|pay commission|consumption|salary|wage)\b/i],
  ["Technology and chips", /\b(?:chips?|ai|telcos?|it stocks|cto)\b/i],
];
function groupStory(article) {
  const topic = topicRules.find(([, pattern]) => pattern.test(article.title))?.[0];
  if (topic) return topic;
  const named = (article.editorial.stocks ?? article.stockMentions ?? []).find((stock) => stock.kind !== "index");
  return named ? `${named.symbol} / company news` : "Other stories";
}
if (values.all) {
  const groupOrder = [...topicRules.map(([label]) => label), "Other stories"];
  const rank = (label) => label === "Other stories" ? groupOrder.length
    : groupOrder.includes(label) ? groupOrder.indexOf(label) : groupOrder.length - 1;
  candidates.sort((a, b) => {
    const first = groupStory(a), second = groupStory(b);
    return rank(first) - rank(second) || first.localeCompare(second);
  });
}

const badgeCss = await readFile(new URL("../frontend/market-tea-web/app/stock-badges.css", import.meta.url), "utf8");
const template = `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box}
body{margin:0;width:1080px;height:1440px;padding:65px 84px;background:
var(--paper-grain,none),
radial-gradient(ellipse at 92% 63%,#273f39 0%,transparent 47%),
radial-gradient(ellipse at 8% 0%,#243d35 0%,transparent 55%),#101c19;
background-blend-mode:soft-light,normal,normal;background-repeat:no-repeat;
color:#f3e7d0;font-family:"Segoe UI",sans-serif;overflow:hidden}
header,footer,.label{font:500 19px/1.4 Consolas,monospace;letter-spacing:.12em}
header,footer{display:flex;justify-content:space-between;align-items:center;color:#bdcbbf}
header{border-bottom:1px solid #bdcbbf44;padding-bottom:24px}
header img{display:block;width:360px;height:auto}
main{position:relative;margin-top:95px;overflow-wrap:anywhere}
.label{color:#e7c68e;text-transform:uppercase}
h1{font:400 var(--headline,92px)/1.02 "Times New Roman",Times,serif;letter-spacing:-.045em;margin:19px 0 35px;text-wrap:pretty}
h1 em{display:block;color:#cad9c9;font-style:italic;font-weight:400}
${badgeCss}
.badge-block{margin:-11px 0 29px}
.badges{display:flex;flex-wrap:wrap;gap:8px}
.badges .stock-badge{font:500 23px/1.2 "Segoe UI",sans-serif;letter-spacing:normal;text-transform:none}
.badges .stock-direction{width:19px;height:19px;flex-basis:19px}
.badge-note{display:block;color:#bdcbbf;font:500 19px/1.4 "Segoe UI",sans-serif;margin-top:8px;white-space:nowrap}
p{font:400 34px/1.35 "Segoe UI","Segoe UI Emoji",sans-serif;margin:13px 0 0;text-align:justify}
section{max-width:100%}
section::before{content:"";display:block;width:68px;height:2px;background:#cda366;margin:0 0 24px}
.tea-copy p{text-align:left}
.tea-copy p:first-of-type{font-weight:600}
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
<main><div class="label" id="source"></div><h1></h1><div class="badge-block" hidden><div class="badges" aria-label="Related instruments"></div><small class="badge-note"></small></div><section><div class="label"></div></section><aside hidden><div class="label">Conditional stock effect</div></aside></main>
<footer><span>EDUCATIONAL / NOT INVESTMENT ADVICE</span><span>FULL TEA &amp; SOURCE IN CAPTION</span></footer>`;

const browser = await chromium.launch({ channel: values.channel });
const exported = [], skipped = [];
const captions = [];
const usedGrainSeeds = new Set();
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
    const decisions = storyBadges(article);
    const badges = decisions.map(({ code: symbol, kind, mentioned, movement, arrow, label }) => ({
      symbol, kind, mentioned, arrow, label: kind === "ipo" ? "IPO issuer · No verified ticker" :
        movement ? `Reported ${movement.direction === "up" ? "rise" : "fall"}` : label,
    }));
    const badgeNote = stockBadgeNote(decisions);
    const conditions = impacts.map(({ stock, analysis }) => ({
      symbol: stock.symbol, direction: analysis.direction, condition: analysis.condition,
    }));
    await page.setContent(template);
    const title = values.headline?.trim() ?? article.title;
    const tea = receipt.draft.tea.map((beat) => beat.text);
    const shortPour = values["short-pour"]?.trim();
    const posterTea = shortPour ? [shortPour] : tea;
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
    const placement = await page.evaluate(({ title, source, paragraphs, shortPour, condition, badges, badgeNote, badgePath }) => {
      const heading = document.querySelector("h1");
      const [lead, ...accent] = title.split(/\r?\n/);
      heading.textContent = lead;
      if (accent.length) {
        const emphasis = document.createElement("em");
        emphasis.textContent = accent.join(" ");
        heading.append(emphasis);
      }
      document.querySelector("#source").textContent = source;
      const strip = document.querySelector(".badges");
      for (const { symbol, arrow, label } of badges) {
        const chip = document.createElement("span");
        chip.className = "stock-badge";
        chip.dataset.direction = arrow;
        chip.title = label;
        const name = document.createElement("b");
        name.textContent = symbol;
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("class", "stock-direction");
        svg.setAttribute("viewBox", "0 0 12 12");
        svg.setAttribute("aria-hidden", "true");
        const path = document.createElementNS(svg.namespaceURI, "path");
        path.setAttribute("fill", "currentColor");
        path.setAttribute("d", badgePath[arrow]);
        svg.append(path);
        chip.append(name, svg);
        strip.append(chip);
      }
      const block = strip.parentElement;
      block.hidden = !badges.length;
      const note = block.querySelector(".badge-note");
      note.textContent = badgeNote;
      if (badges.length && note.scrollWidth > note.clientWidth) {
        throw new Error(`Badge context does not fit on one line: ${title}`);
      }
      function append(parent, text) {
        const paragraph = document.createElement("p");
        paragraph.textContent = text;
        parent.append(paragraph);
      }
      const copy = document.querySelector("section");
      copy.classList.toggle("tea-copy", !shortPour);
      copy.querySelector(".label").textContent = shortPour ? "Spill the Tea / The short pour" : "Spill the Tea";
      for (const paragraph of paragraphs) append(copy, paragraph);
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
      document.body.classList.add("compact");
      if (fits(76, 52, 5.15, 54)) return "compact";
      if (condition) {
        aside.hidden = true;
        if (fits(76, 52, 5.15, 54)) return "condition-in-caption";
      }
      return null;
    }, { title, source: `${article.publisher} / ${displayDate.format(new Date(article.publishedAt))} IST`,
      paragraphs: posterTea, shortPour: Boolean(shortPour), condition: conditions[0], badges, badgeNote, badgePath });
    if (!placement) {
      skipped.push({ title: article.title, url: article.url, reason: "The headline or Spill the Tea text exceeds the poster layout. A reviewed shorter headline may fit." });
      continue;
    }
    if (!exported.length) await mkdir(output, { recursive: true });
    const file = `${String(exported.length + 1).padStart(2, "0")}-story.png`;
    const caption = file.replace(".png", "-caption.txt");
    let grainSeed;
    do {
      grainSeed = randomInt(1, 2 ** 24);
    } while (usedGrainSeeds.has(grainSeed));
    usedGrainSeeds.add(grainSeed);
    const grain = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><filter id="grain">
      <feTurbulence type="fractalNoise" baseFrequency=".38" numOctaves="3" seed="${grainSeed}"/>
      <feColorMatrix type="matrix" values="0 0 0 1 0  0 0 0 1 0  0 0 0 1 0  0 0 0 0 .55"/>
    </filter><rect width="100%" height="100%" filter="url(#grain)"/></svg>`;
    await page.evaluate(async (grainUrl) => {
      const image = new Image();
      image.src = grainUrl;
      await image.decode();
      document.body.style.setProperty("--paper-grain", `url("${grainUrl}")`);
    }, `data:image/svg+xml,${encodeURIComponent(grain)}`);
    await page.screenshot({ path: join(output, file) });
    usedFonts.add(teaFont);
    const captionText = [
      title.replace(/\s+/g, " "),
      ...tea,
      ...conditions.map(({ symbol, direction, condition }) => `${symbol} · ${direction.replaceAll("-", " ")} — ${condition}`),
      `Original headline (${article.publisher}): ${article.title}`,
      `Source: ${article.url}`,
      `Published: ${article.publishedAt} · Copilot-prepared editorial context, not investment advice.`,
    ].join("\n\n");
    if (values.all) captions.push(captionText);
    else await writeFile(join(output, caption), captionText + "\n", { flag: "wx" });
    exported.push({ file, caption: values.all ? `index.html#${file.replace(".png", "")}` : caption, placement,
      posterHeadline: title, posterTea, shortPour, teaFont, grainSeed, title: article.title, url: article.url, publisher: article.publisher,
      publishedAt: article.publishedAt, model: receipt.model, generatedAt: receipt.generatedAt,
      marketAnalysisStatus: article.marketAnalysis?.status ?? "unavailable", group: groupStory(article), badges, badgeNote, conditions,
      publisherPhoto: article.image?.url ? "not cleared for reuse" : "not attached" });
  }
} finally {
  await browser.close();
}

if (!exported.length) throw new Error(`All ${skipped.length} eligible stories exceeded the card's reading area; no cards created.`);
if (values.all) {
  const escape = (text) => String(text ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  const groups = new Map(), stocks = new Map();
  exported.forEach(({ file, posterHeadline, url, publisher, marketAnalysisStatus, group, badges, publisherPhoto }, index) => {
    const caption = captions[index];
    const id = file.replace(".png", "");
    for (const badge of badges) {
      if (!stocks.has(badge.symbol)) stocks.set(badge.symbol, []);
      stocks.get(badge.symbol).push(`<li><a href="#${id}">${index + 1}. ${escape(posterHeadline)}</a>
        <small>${escape(badge.mentioned ? "Source mention" : "Analysis only")} · ${escape(badge.label)}</small></li>`);
    }
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(`<article id="${id}"><a href="${file}" download><img src="${file}" width="1080" height="1440"
      loading="lazy" alt="${escape(posterHeadline)}"></a><div><h3>${index + 1}. ${escape(posterHeadline)}</h3>
      <p><a href="${escape(url)}">${escape(publisher)} source</a> · Stock analysis: ${escape(marketAnalysisStatus)}</p>
      ${badges.length ? `<p>${badges.map(({ symbol, label }) => `${escape(symbol)} · ${escape(label)}`).join(" / ")}</p>` : ""}
      ${publisherPhoto === "not cleared for reuse" ? `<p>Attached publisher photo: see the source. Not cleared for reposting.</p>` : ""}
      <label>Full caption<textarea readonly rows="14">${escape(caption)}</textarea></label>
      <button type="button">Copy caption</button> <a href="${file}" download>Download PNG</a>
      <p class="image-path">Image path: <code>${escape(join(output, file))}</code></p>
      <small role="status">${[...caption].length > 2200 ? "Over 2,200 characters; shorten before posting." : ""}</small></div></article>`);
  });
  const omissions = [...skipped, ...notReady];
  await writeFile(join(output, "index.html"), `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Market Tea Instagram | ${values.date}</title>
<style>
*{box-sizing:border-box}body{max-width:1100px;margin:auto;padding:24px;color:#f3e7d0;background:#101c19;font:16px/1.5 system-ui}
a{color:#a8d1b9}h1,h2,h3{font-family:"Times New Roman",serif}article{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);
gap:24px;border-top:1px solid #536a60;padding:24px 0}article h3{margin-top:0}img{display:block;width:100%;height:auto}
nav ul{display:flex;flex-wrap:wrap;gap:8px 24px;padding-left:22px}details{margin:12px 0}section h2{margin-top:40px}
textarea{display:block;width:100%;margin:6px 0 12px;padding:12px;background:#1a2c26;color:inherit;font:inherit;resize:vertical;min-height:110px}
button{font:inherit;padding:6px 12px;margin-right:8px;cursor:pointer}small{display:block;margin-top:8px}
.image-path{overflow-wrap:anywhere}
@media(max-width:680px){article{grid-template-columns:1fr}}
</style><h1>Market Tea Instagram · ${values.date} IST</h1>
<p>${exported.length} cards · ${omissions.length} not exported. Local review only: review the copy and source rights before posting.</p>
<nav aria-label="Topics"><h2>Topics</h2><ul>${[...groups].map(([label, cards], i) =>
    `<li><a href="#group-${i}">${escape(label)} (${cards.length})</a></li>`).join("")}</ul></nav>
<details><summary>Browse by stock, index or IPO (${stocks.size})</summary>${[...stocks].sort(([a], [b]) => a.localeCompare(b))
    .map(([symbol, links]) => `<details><summary>${escape(symbol)} (${links.length})</summary><ul>${links.join("")}</ul></details>`).join("")}</details>
<p>Badges show IPO issuers, mentions, dated moves reported by the source, or conditional effects. None are live. Each story has only one PNG.</p>
${omissions.length ? `<details><summary>Stories not exported</summary><ul>${omissions.map(({ title, reason }) =>
    `<li>${escape(title)} — ${escape(reason)}</li>`).join("")}</ul></details>` : ""}
${[...groups].map(([label, cards], i) => `<section id="group-${i}"><h2>${escape(label)} (${cards.length})</h2>${cards.join("\n")}</section>`).join("\n")}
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
