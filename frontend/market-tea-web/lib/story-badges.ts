import type { StockMention, Story } from "./news";
import { reviewedBadgeMentions } from "./reviewed-badge-instruments.ts";

const ipoIssuers = [
  ["OYO IPO", "Oravel Stays (OYO / PRISM)", /\b(?:OYO|Oravel Stays|PRISM)\b/i],
  ["Atomberg IPO", "Atomberg Technologies", /\bAtomberg(?: Technologies)?\b/i],
  ["Svatantra IPO", "Svatantra Microfin", /\bSvatantra Microfin\b/i],
  ["InCred IPO", "InCred Holdings", /\bInCred Holdings\b/i],
  ["Veritas IPO", "Veritas Finance", /\bVeritas Finance\b/i],
  ["Silverton IPO", "Silverton Industries", /\bSilverton Industries\b/i],
  ["APPL IPO", "APPL Containers", /\bAPPL Containers\b/i],
  ["PhonePe IPO", "PhonePe", /\bPhonePe\b/i],
  ["Cremica IPO", "Cremica", /\bCremica\b/i],
  ["Navi IPO", "Navi", /\bNavi\b/i],
  ["Tata Sons IPO", "Tata Sons", /\bTata Sons\b/i],
  ["Lalbaba IPO", "Lalbaba Engineering", /\bLalbaba Engineering\b/i],
] as const;

export const badgePath = { up: "M6 2 11 10H1Z", down: "M1 2H11L6 10Z", unclear: "M2 1 10 6 2 11Z" };

export function storyBadges(story: Pick<Story, "title" | "excerpt" | "stockMentions" | "editorial" | "marketAnalysis">) {
  const mentions = new Map([...reviewedBadgeMentions(`${story.title}\n${story.excerpt ?? ""}`),
    ...story.stockMentions ?? [], ...story.editorial?.stocks ?? []].map(stock => [stock.symbol, stock]));
  const candidates = story.marketAnalysis?.status === "ready" ? story.marketAnalysis.analysis?.stocks ?? [] : [];
  const instruments = new Map([...mentions, ...candidates.filter(({ stock }) => !mentions.has(stock.symbol))
    .map(({ stock }) => [stock.symbol, stock] as const)]);
  const equities = [...instruments.values()].map(stock => {
    const candidate = candidates.find(item => item.stock.symbol === stock.symbol)?.analysis;
    const impact = candidate ?? story.editorial?.editorial?.draft.impacts.find(item => item.symbol === stock.symbol);
    const mentioned = mentions.has(stock.symbol);
    const movement = candidate?.relationship === "indirect" && !mentioned ? null : reportedMovement(story, stock);
    const groupMovement = mentioned && /^(?:TITAN|KALYANKJIL|PCJEWELLER|LALITHAA)$/.test(stock.symbol)
      ? story.title.match(/\bTitan,\s*Kalyan Jewellers,\s*PC Jeweller (?:to|and) Lalithaa:\s*Jewellery stocks dip\b/i)?.[0] : undefined;
    const arrow: keyof typeof badgePath = movement?.direction ?? (groupMovement ? "down" : impact?.direction === "potential-upside" ? "up" : impact?.direction === "potential-downside" ? "down" : "unclear");
    const label = movement ? `Reported ${movement.direction === "up" ? "rise" : "fall"} in this story`
      : groupMovement ? "Reported group decline; individual move not stated"
      : impact?.direction === "potential-upside" ? "Possible upside"
      : impact?.direction === "potential-downside" ? "Possible downside" : impact ? "Unclear"
      : stock.kind === "index" ? "Index mentioned" : "Not assessed";
    return { key: stock.symbol, code: stock.symbol, name: stock.name, kind: stock.kind ?? "equity", exchange: stock.exchange, title: candidate ? stock.symbol : stock.name,
      mentioned, movement, groupMovement, arrow, label, candidate, impact } as const;
  });
  const ipos = /\b(?:IPO|initial public offering|anchor (?:book|round))\b/i.test(story.title)
    ? ipoIssuers.filter(([, , pattern]) => pattern.test(story.title)).map(([code, name]) => ({
      key: code, code, name, kind: "ipo", exchange: undefined, title: code, mentioned: true, movement: null, groupMovement: undefined, arrow: "unclear",
      label: "IPO issuer, not a trading ticker", candidate: undefined, impact: undefined,
    } as const)) : [];
  return [...ipos, ...equities];
}

export function stockBadgeNote(badges: ReturnType<typeof storyBadges>) {
  return [...new Set(badges.map(({ kind, movement, groupMovement, arrow, mentioned }) =>
    kind === "ipo" ? "IPO issuers" : movement ? "Reported moves" : groupMovement ? "Group decline; individual moves not stated"
      : arrow !== "unclear" ? "Possible effects" : mentioned ? "Source mentions" : "Unclear effects"))].join(" · ");
}

export function reportedMovement(story: Pick<Story, "title" | "excerpt">, stock: StockMention): { direction: "up" | "down"; quote: string } | null {
  const aliases = [...new Set([stock.name, stock.symbol, ...stock.aliases ?? []])];
  const up = "up|higher|rose|rises?|gained|gains?|rallied|rallies|surged|surges?|jumped|jumps?|climbed|climbs?";
  const down = "down|lower|fell|falls?|lost|loses?|dipped|dips?|dropped|drops?|slipped|slips?|declined|declines?|tumbled|tumbles?";
  const link = "(?:\\s+(?:shares?|stock|index|is|was|were|trades?|traded|trading|edged|moved|closed|ended|settled|modestly|slightly|sharply)){0,4}\\s+";
  const movements: { direction: "up" | "down"; quote: string }[] = [];
  for (const text of [story.title, story.excerpt ?? ""]) {
    for (const clause of text.split(/(?<=[;!?\n])|(?<!\d)\.(?!\d)/)) {
      if (clause.includes("?") || /\b(can|will|should|likely|not|never|denies?|denied|false|rumou?rs?|could|may|might|would|expected|expects?|forecasts?|projected|predicts?|potential|targets?|recommend(?:s|ed)?|outlook|if|unless)\b/i.test(clause)) continue;
      for (const alias of aliases) {
        const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        for (const match of clause.matchAll(new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])${link}(${up}|${down})\\b`, "giu"))) {
          if (stock.symbol === "NIFTY50" && /^nifty$/i.test(alias)
            && /\b(?:Bank|IT|Auto|Pharma|Metal|Realty|Energy|FMCG|Financial|Finserv|Midcap|Smallcap|Next|Private|PSU|Healthcare|Consumer|Alpha|Quality|Low|Total|Microcap|Infrastructure|MNC|CPSE|PSE|Services|100|200|500)\s+$/i.test(clause.slice(0, match.index))) continue;
          const direction = new RegExp(`^(?:${up})$`, "i").test(match[1]) ? "up" : "down";
          if (new RegExp(`\\b(?:${direction === "up" ? down : up})\\b`, "i").test(clause.slice(match.index + match[0].length).split(",")[0])) return null;
          movements.push({ direction, quote: match[0] });
        }
      }
    }
  }
  return movements.length && movements.every(move => move.direction === movements[0].direction) ? movements[0] : null;
}
