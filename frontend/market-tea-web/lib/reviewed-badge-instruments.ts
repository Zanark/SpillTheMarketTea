import type { StockMention } from "./news";

// Display aliases reviewed against NSE's equity and SME directories.
const aliases = [
  ["TITAN", "Titan Company", "Titan"],
  ["KALYANKJIL", "Kalyan Jewellers India", "Kalyan Jewellers"],
  ["PCJEWELLER", "PC Jeweller"],
  ["LALITHAA", "Lalithaa Jewellery Mart", "Lalithaa"],
  ["INDIGO", "InterGlobe Aviation", "IndiGo"],
  ["MAZDOCK", "Mazagon Dock Shipbuilders", "Mazagon Dock"],
  ["ASTRAMICRO", "Astra Microwave Products", "Astra Microwave"],
  ["JSL", "Jindal Stainless"],
  ["ADANIENSOL", "Adani Energy Solutions"],
  ["ASTRAL", "Astral Limited", "Astral"],
  ["PNBHOUSING", "PNB Housing Finance"],
  ["MEESHO", "Meesho"],
  ["CARBORUNIV", "Carborundum Universal", "CUMI"],
  ["MTARTECH", "MTAR Technologies", "MTAR Tech"],
  ["PRAJIND", "Praj Industries", "Praj"],
  ["WALCHANNAG", "Walchandnagar Industries", "Walchandnagar"],
  ["NLCINDIA", "NLC India"],
  ["GLAND", "Gland Pharma"],
  ["LUPIN", "Lupin"],
  ["ADANIGREEN", "Adani Green Energy", "Adani Green"],
  ["ABCAPITAL", "Aditya Birla Capital"],
  ["IOB", "Indian Overseas Bank"],
  ["FEDERALBNK", "Federal Bank"],
  ["SBIN", "State Bank of India"],
  ["HDFCBANK", "HDFC Bank"],
  ["ICICIBANK", "ICICI Bank"],
  ["AXISBANK", "Axis Bank"],
  ["CANBK", "Canara Bank"],
  ["PNB", "Punjab National Bank"],
  ["PWL", "PhysicsWallah"],
  ["SWIGGY", "Swiggy"],
  ["PATELENG", "Patel Engineering"],
  ["TATAPOWER", "Tata Power"],
  ["MANKIND", "Mankind Pharma"],
  ["KWIL", "Kwality Wall"],
  ["HILINFRA", "Highway Infrastructure"],
  ["MINDACORP", "Minda Corporation", "Minda Corp"],
  ["AUBANK", "AU Small Finance Bank"],
  ["BPCL", "Bharat Petroleum", "BPCL"],
  ["BOSCHLTD", "Bosch"],
  ["COALINDIA", "Coal India"],
  ["DEEDEV", "DEE Development Engineers"],
  ["ENCUBE", "Encube Ethicals"],
  ["HERITGFOOD", "Heritage Foods"],
  ["HINDZINC", "Hindustan Zinc"],
  ["INDUSINDBK", "IndusInd Bank"],
  ["JSWSTEEL", "JSW Steel"],
  ["MILKYMIST", "Milky Mist Dairy Food", "Milky Mist"],
  ["MOTILALOFS", "Motilal Oswal Financial Services", "Motilal Oswal"],
  ["PAGEIND", "Page Industries"],
  ["SHETHJI", "Shreeji Global FMCG"],
  ["STEELXIND", "Steel Exchange India"],
  ["VEDL", "Vedanta"],
  ["ONGC", "Oil & Natural Gas Corporation", "ONGC"],
  ["BRIGADE", "Brigade Enterprises"],
  ["CENTRALBK", "Central Bank of India"],
] as const;

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const bounded = (pattern: string) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${pattern})(?![\\p{L}\\p{N}])`, "iu");
type Matcher = { stock: StockMention; match: RegExp };
const nse: Matcher[] = aliases.map(([symbol, name, alias]) => ({
  stock: { symbol, name, exchange: "NSE", aliases: alias ? [alias] : [] },
  match: bounded(alias ? `${escape(name)}|${escape(alias)}` : escape(name)),
}));

const contextual: Matcher[] = [
  { stock: { symbol: "SBIN", name: "State Bank of India", exchange: "NSE" }, match: bounded("SBI(?!\\s+(?:MF|Mutual Fund|Securities|Consumption|Life|Cards?)\\b)") },
  { stock: { symbol: "HDFCBANK", name: "HDFC Bank", exchange: "NSE" }, match: bounded("HDFC(?=\\s+closed\\b)") },
  { stock: { symbol: "TMCV", name: "Tata Motors", exchange: "NSE" }, match: bounded("Tata Motors(?!\\s+Passenger Vehicles)(?=[^.!?\\n]*\\bcommercial vehicle)") },
  { stock: { symbol: "PAGEIND", name: "Page Industries", exchange: "NSE" }, match: bounded("Jockey(?= (?:takes its India game|brand in India))") },
  { stock: { symbol: "SPICEJET", name: "SpiceJet", exchange: "BSE" }, match: bounded("SpiceJet") },
  { stock: { symbol: "BAMBINO", name: "Bambino Agro Industries", exchange: "BSE" }, match: bounded("Bambino Agro Industries") },
];

export function reviewedBadgeMentions(text: string): StockMention[] {
  return [...contextual, ...nse].filter(({ match }) => match.test(text)).map(({ stock }) => stock);
}
