import { classify, publisherImage, safeSourceUrl, type Story } from "./news";
import { rssRelayUrl, rssSource, type RssInput } from "./rss-sources";

export const RSS_MAX_BYTES = 1_000_000;
export const RSS_MAX_ROWS = 250;
export const RSS_MAX_AGE = 72 * 60 * 60_000;
export type RssSnapshot = { feedUrl: string; xml: string; observedAt: string; input: RssInput };
export type RssResult = { stories: Story[]; skipped: number; marketExcluded: number };
const india = /\b(India|Indian|NSE|BSE|RBI|SEBI|Nifty|Sensex|rupees?|INR|Dalal Street|FIIs?|FPIs?|DIIs?|GST|UPI|e-way|Aadhaar|Reliance|HDFC|ICICI|Infosys|TCS|Tata|Adani|Wipro|Bharti|Bajaj|Mahindra|Maruti|Hindustan|Vedanta|ITC|SBI|Zomato|Swiggy)\b|₹/i;
const ATOM = "http://www.w3.org/2005/Atom";
const MEDIA = "http://search.yahoo.com/mrss/";
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function children(element: Element, name: string, namespace: string | null) {
  return [...element.children].filter(child => child.localName === name && child.namespaceURI === namespace);
}

function field(element: Element, name: string, namespace: string | null) {
  const matches = children(element, name, namespace);
  return matches.length === 1 ? matches[0].textContent?.trim() ?? "" : "";
}

// Decode only character references, never parse publisher HTML into a live DOM.
function plainText(value: string): string {
  let text = value.slice(0, 10_000);
  for (let pass = 0; pass < 2; pass++) text = text.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|amp|lt|gt|quot|apos|nbsp);/gi, (original, entity: string) => {
    const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
    if (!entity.startsWith("#")) return named[entity.toLowerCase()] ?? original;
    const code = entity[1].toLowerCase() === "x" ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
    return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : " ";
  });
  return text.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<[^>]*>/g, " ").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
}

function publicationTime(value: string, now: number): string | null {
  // RSS dates must carry an explicit timezone; Date.parse alone accepts local times and rolls invalid days.
  const date = /^(?:(Mon|Tue|Wed|Thu|Fri|Sat|Sun),?\s+)?(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{4})\s+(\d{2}):(\d{2})(?::(\d{2}))?\s+(GMT|UT|UTC|[+-]\d{2}:?\d{2})$/i.exec(value);
  if (!date) return null;
  const month = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].indexOf(date[3].toLowerCase());
  const year = Number(date[4]), day = Number(date[2]), hour = Number(date[5]), minute = Number(date[6]), second = Number(date[7] ?? 0);
  const offset = /^([+-])(\d{2}):?(\d{2})$/.exec(date[8]);
  if (hour > 23 || minute > 59 || second > 59 || (offset && (Number(offset[2]) > 23 || Number(offset[3]) > 59))) return null;
  const utc = new Date(Date.UTC(year, month, day, hour, minute, second));
  if (utc.getUTCFullYear() !== year || utc.getUTCMonth() !== month || utc.getUTCDate() !== day
    || (date[1] && ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][utc.getUTCDay()] !== date[1].toLowerCase())) return null;
  const stamp = utc.getTime() - (offset ? (offset[1] === "+" ? 1 : -1) * (Number(offset[2]) * 60 + Number(offset[3])) * 60_000 : 0);
  return stamp <= now + 60_000 && stamp >= now - RSS_MAX_AGE ? new Date(stamp).toISOString() : null;
}

export function parseRss(snapshot: RssSnapshot, now = Date.now(), stored = false): RssResult {
  const source = rssSource(snapshot.feedUrl);
  const observed = Date.parse(snapshot.observedAt);
  if (!source || !["direct", "xml-import", "rss2json"].includes(snapshot.input) || !Number.isFinite(observed)
    || observed > now + 60_000 || observed < now - RSS_MAX_AGE) throw new Error("Unreviewed feed or expired/invalid observation receipt.");
  if (typeof snapshot.xml !== "string" || new TextEncoder().encode(snapshot.xml).byteLength > RSS_MAX_BYTES)
    throw new Error("RSS XML exceeds the 1 MB limit.");
  if (/<!\s*(DOCTYPE|ENTITY)\b/i.test(snapshot.xml)) throw new Error("DTD and entity declarations are not allowed.");
  const document = new DOMParser().parseFromString(snapshot.xml, "application/xml");
  if (document.getElementsByTagName("parsererror").length || document.doctype) throw new Error("Invalid or unsafe RSS XML.");
  const root = document.documentElement;
  const atom = snapshot.input === "rss2json";
  const channels = children(root, "channel", null);
  if (atom) {
    const self = children(root, "link", ATOM).filter(link => link.getAttribute("rel") === "self");
    const expected = rssRelayUrl(source.url);
    if (root.localName !== "feed" || root.namespaceURI !== ATOM || field(root, "id", ATOM) !== expected
      || self.length !== 1 || self[0].getAttribute("href") !== expected) throw new Error("Converted feed identity does not match the reviewed RSS URL.");
  } else if (root.tagName !== "rss" || root.namespaceURI || channels.length !== 1) throw new Error("Expected an RSS channel.");
  const rows = atom ? children(root, "entry", ATOM) : children(channels[0], "item", null);
  if (rows.length > RSS_MAX_ROWS) throw new Error("RSS exceeds the 250-record limit.");
  const stories: Story[] = [];
  const seen = new Set<string>();
  let skipped = 0, marketExcluded = 0;
  for (const row of rows) {
    const read = (name: string) => field(row, name, atom ? ATOM : null);
    const title = plainText(read("title"));
    const links = atom ? children(row, "link", ATOM).filter(link => (link.getAttribute("rel") ?? "alternate") === "alternate") : [];
    const url = safeSourceUrl(atom ? links.length === 1 ? links[0].getAttribute("href") : null : read("link"));
    // The converter's explicit-offset, whole-second Atom profile goes through the same strict calendar checks as RSS.
    const iso = atom ? /^(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2}:\d{2})(Z|[+-]\d{2}:\d{2})$/.exec(read("published")) : null;
    const date = atom ? iso ? `${iso[3]} ${months[Number(iso[2]) - 1]} ${iso[1]} ${iso[4]} ${iso[5] === "Z" ? "GMT" : iso[5]}` : "" : read("pubDate");
    const publishedAt = publicationTime(date, now);
    if (!title || title.length > 600 || !url || !publishedAt || Date.parse(publishedAt) > observed + 60_000
      || ![source.host, source.host.replace(/^www\./, "")].includes(new URL(url).hostname)) { skipped++; continue; }
    const excerpt = plainText(read(atom ? "content" : "description")).split(/\s+/).slice(0, 75).join(" ").slice(0, 1200);
    if (!india.test(`${title} ${excerpt}`)) { marketExcluded++; continue; }
    if (seen.has(url)) continue;
    seen.add(url);
    const images = atom ? children(row, "link", ATOM).filter(link => link.getAttribute("rel") === "enclosure"
      && link.getAttribute("type")?.startsWith("image/"))
      : [...children(row, "content", MEDIA), ...children(row, "thumbnail", MEDIA),
        ...children(row, "enclosure", null).filter(link => link.getAttribute("type")?.startsWith("image/"))];
    let image: Pick<Story, "image" | "imageError"> = {};
    for (const candidate of images.slice(0, 16)) {
      image = publisherImage({ url: candidate.getAttribute(atom ? "href" : "url"),
        caption: plainText(field(candidate, "description", MEDIA) || field(row, "description", MEDIA)).slice(0, 300),
        credit: plainText(field(candidate, "credit", MEDIA) || field(row, "credit", MEDIA)).slice(0, 160) }, source.url);
      if (image.image) break;
    }
    stories.push({ id: url, url, title, firstSeenAt: new Date(observed).toISOString(), publishedAt,
      publisher: source.publisher, domain: new URL(url).hostname.replace(/^www\./, ""),
      feedUrl: source.url, feedUrls: [source.url], ...(excerpt ? { excerpt } : {}), ...classify(title),
      ...image, archived: stored, browserRss: { input: snapshot.input, stored } });
  }
  if (rows.length && !stories.length && !marketExcluded) throw new Error("No records passed source, date and freshness checks.");
  return { stories, skipped, marketExcluded };
}
