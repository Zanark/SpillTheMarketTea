export const RSS_CATALOG_URL = "https://github.com/Zanark/SpillTheMarketTea/blob/design/swipe-reader/docs/chapters/06-rss-sources.md";
export type RssInput = "direct" | "xml-import" | "rss2json";
export const RSS_RELAY_SITE = "https://rss2json.com";

export const RSS_SOURCES = [
  { name: "Mint Markets", url: "https://www.livemint.com/rss/markets", publisher: "Mint", host: "www.livemint.com", terms: "https://www.livemint.com/rss" },
  { name: "Mint Companies", url: "https://www.livemint.com/rss/companies", publisher: "Mint", host: "www.livemint.com", terms: "https://www.livemint.com/rss" },
  { name: "Mint Economy", url: "https://www.livemint.com/rss/economy", publisher: "Mint", host: "www.livemint.com", terms: "https://www.livemint.com/rss" },
  { name: "BusinessLine Markets", url: "https://www.thehindubusinessline.com/markets/feeder/default.rss", publisher: "BusinessLine", host: "www.thehindubusinessline.com", terms: "https://www.thehindubusinessline.com/rssfeeds/" },
  { name: "BusinessLine Companies", url: "https://www.thehindubusinessline.com/companies/feeder/default.rss", publisher: "BusinessLine", host: "www.thehindubusinessline.com", terms: "https://www.thehindubusinessline.com/rssfeeds/" },
  { name: "BusinessLine Economy", url: "https://www.thehindubusinessline.com/economy/feeder/default.rss", publisher: "BusinessLine", host: "www.thehindubusinessline.com", terms: "https://www.thehindubusinessline.com/rssfeeds/" },
  { name: "Mint Money", url: "https://www.livemint.com/rss/money", publisher: "Mint", host: "www.livemint.com", terms: "https://www.livemint.com/rss" },
  { name: "Mint Industry", url: "https://www.livemint.com/rss/industry", publisher: "Mint", host: "www.livemint.com", terms: "https://www.livemint.com/rss" },
  { name: "Mint Technology", url: "https://www.livemint.com/rss/technology", publisher: "Mint", host: "www.livemint.com", terms: "https://www.livemint.com/rss" },
  { name: "Mint AI", url: "https://www.livemint.com/rss/AI", publisher: "Mint", host: "www.livemint.com", terms: "https://www.livemint.com/rss" },
  { name: "Mint News", url: "https://www.livemint.com/rss/news", publisher: "Mint", host: "www.livemint.com", terms: "https://www.livemint.com/rss" },
];

export function rssSource(url: unknown) {
  return RSS_SOURCES.find(source => source.url === url);
}

export function rssRelayUrl(feedUrl: string) {
  if (!rssSource(feedUrl)) throw new Error("Unreviewed RSS feed.");
  return `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feedUrl)}&format=xml`;
}
