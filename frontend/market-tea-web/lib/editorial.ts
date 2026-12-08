import type { Story } from "./news";
import { rssSource } from "./rss-sources";

export const TEMPLATE_VERSION = "tea-editorial-v2";
export const EVIDENCE_RULE_VERSION = "rss-evidence-v1";

const events = {
  layoffs: {
    label: "Jobs & restructuring", conceptId: "employment",
    match: /\b(layoffs?|laid off|job cuts?|cutting jobs|workforce reductions?)\b/i,
    evidence: /\b(laid off|layoffs?|job cuts?|cut(?:ting)? .{0,30}(?:jobs|roles)|workforce reductions?)\b/i,
    hooks: ["Behind a workforce announcement are people, not just a cost line.", "This is a jobs story first. The business explanation comes second."],
    context: ["A restructuring announcement does not tell us how every affected employee will be supported.", "Cost savings and the human consequences are different parts of this story. Neither cancels the other."],
    questions: ["Which roles and locations are affected, and what support has been announced?", "Is the reported change proposed or confirmed, and what does the source say about timing?"],
    missing: "The feed does not establish the affected roles, scale or circumstances well enough for a fuller jobs story.",
  },
  regulatory: {
    label: "Rules & accountability", conceptId: "regulation",
    match: /\b(sebi|cci|regulator|regulatory|penalty|allegations?|fraud|probe|investigation|court|tribunal)\b/i,
    evidence: /\b(ordered|issued|imposed|approved|rejected|alleged|accused|investigating|investigation|penalty|notice|court ruled)\b/i,
    hooks: ["The wording matters here. An allegation, a notice and a ruling are not the same thing.", "Before the verdict in the group chat, check what the authority actually said."],
    context: ["An investigation is not a finding of guilt; an approval may still carry conditions.", "The authority's order, scope and appeal process matter more than a dramatic headline."],
    questions: ["Is this an allegation, an interim step or a final order? Who can respond or appeal?", "What exactly does the order require, and when does it take effect?"],
    missing: "The feed does not establish the action and its legal status well enough to explain a ruling.",
  },
  acquisition: {
    label: "Deals & acquisitions", conceptId: "acquisitions",
    match: /\b(acquir(?:e|es|ed|ing)|acquisition|merger|takeover|open offer|buyout)\b/i,
    evidence: /\b(acquir(?:e|es|ed|ing)|acquisition|merger|takeover|open offer|buyout)\b/i,
    hooks: ["Corporate matchmaking, minus the flowers.", "Big-business matchmaking. The paperwork is less romantic."],
    context: ["An announced deal is not a completed deal. Approvals, funding and the stake being bought can change what happens next.", "A transaction value and an offer price answer different questions. Neither tells us whether the deal will deliver its promised benefits."],
    questions: ["Who is buying what, on which terms, and which approvals or closing conditions remain?", "Is this a proposal, a signed agreement, an open offer or a completed transaction?"],
    missing: "The feed does not establish enough of the parties and transaction to tell the deal story.",
  },
  fed: {
    label: "The Fed & India", conceptId: "fed-india",
    match: /\b(fed|fomc|federal reserve)\b/i,
    evidence: /\b(cut|cuts|raised|raises|hiked|held|kept|left|reduced|maintained)\b.{0,65}\b(rates?|range|unchanged)\b|\b(rates?|target range)\b.{0,45}\b(cut|raised|hiked|held|unchanged)\b/i,
    hooks: ["A meeting in Washington, a headline in India. Money does get around.", "The Fed has the microphone. India is listening in."],
    context: ["Higher US yields can make dollar assets more attractive; lower yields can change that comparison. Neither proves money actually left or entered India.", "Global investors compare returns, currency risk and alternatives. A Fed decision is one input, not a remote control for the Nifty."],
    questions: ["What was decided, what guidance followed, and what do actual Indian flow and currency data show?", "Did policy change, or just expectations? Check the statement before assigning a market reaction."],
    missing: "No confirmed Fed rate decision is established by this excerpt. A preview or a question is not an announcement.",
  },
  rbi: {
    label: "RBI & borrowing", conceptId: "interest-rates",
    match: /\b(rbi|repo|monetary policy|mpc)\b/i,
    evidence: /\b(cut|cuts|raised|hiked|held|kept|left|reduced|maintained)\b.{0,65}\b(rates?|unchanged|stance)\b|\b(repo rate|policy rate)\b.{0,45}\b(cut|raised|hiked|held|unchanged)\b/i,
    hooks: ["The RBI has an update. Borrowed money is part of the plot.", "The RBI is back at the policy desk. Here's the news."],
    context: ["Banks do not necessarily pass a policy change to every loan or deposit at once. The benchmark and reset date matter.", "Policy rates, the policy stance and liquidity measures are separate levers. A change to one is not automatically a change to all three."],
    questions: ["What changed, from when, and which borrowers or depositors are actually covered?", "What does the RBI statement say about the rate, stance and effective date?"],
    missing: "This excerpt does not establish an RBI policy decision. A survey, forecast or rate preview is not a rate change.",
  },
  earnings: {
    label: "Earnings", conceptId: "earnings",
    match: /\b(earnings|profit|revenue|quarterly|q[1-4]|financial results)\b/i,
    evidence: /\b(reported|posted|recorded|logged)\b|\b(profit|revenue|sales)\b.{0,55}\b(rose|fell|grew|declined|increased|dropped|jumped)\b/i,
    hooks: ["The company has opened its report card. Here's the bit making the news.", "Results day: the company has brought its numbers to the table."],
    context: ["Sales and profit can tell different stories. Costs, one-offs and the comparison period are worth checking before calling either number a trend.", "A quarter is a snapshot, not a personality test for a business. Cash flow and comparable periods help fill in the picture."],
    questions: ["Which reporting period and basis are used, and are one-off items or cash-flow changes disclosed?", "Did revenue, margins and cash flow move together? Read the filing before drawing a conclusion."],
    missing: "The feed does not establish an actual reported result with enough detail for an earnings briefing.",
  },
  ipo: {
    label: "IPOs", conceptId: "ipos",
    match: /\b(ipo|initial public offering|public issue|listing)\b/i,
    evidence: /\b(ipo|initial public offering|public issue|price band|offer for sale|fresh issue|listed|listing)\b/i,
    hooks: ["A company is stepping into the public spotlight.", "The share-market guest list has a company to talk about."],
    context: ["Fresh-issue proceeds go to the company; an offer for sale pays the selling shareholders. The split matters.", "An offer price is a term of the issue, not a promise about listing gains or the value of the business."],
    questions: ["What does the company do, who receives the proceeds, and what risks does the offer document disclose?", "What are the issue terms, use of proceeds and business risks, rather than the hoped-for listing return?"],
    missing: "The feed does not establish enough offer or listing details for a specific IPO briefing.",
  },
  markets: {
    label: "Market moves", conceptId: "markets",
    match: /\b(sensex|nifty|stocks?|shares?|rupee|markets?|bonds?|gold|silver)\b/i,
    evidence: /\b(rose|fell|gained|lost|declined|advanced|dropped|settled|closed|ended|jumped)\b/i,
    hooks: ["A little plot twist on the market's scoreboard.", "The market has put a new number on the board. Here's the update."],
    context: ["A report may attribute a move to an event. That is the publisher's explanation, not independent proof of a single cause.", "An index, a sector and one stock can have very different days. Check exactly which measure the report describes."],
    questions: ["Which instrument, time and comparison are reported, and is the stated cause supported separately?", "Is this an intraday move, a closing observation or a forecast? What evidence supports any explanation?"],
    missing: "This excerpt does not establish an observed market move. Expectations and trading ideas are not price observations.",
  },
  economy: {
    label: "The economy", conceptId: "economy",
    match: /\b(inflation|cpi|gdp|exports?|imports?|trade|budget|economy|economic)\b/i,
    evidence: /\b(rose|fell|grew|declined|increased|reported|survey|data showed|announced)\b/i,
    hooks: ["The economy has dropped a new update.", "Big-picture news, small-cup edition."],
    context: ["A forecast, a survey response and a measured outcome are different kinds of evidence. The period and comparison base matter.", "A national number can hide very different experiences across sectors and households. One release is not the whole economy."],
    questions: ["What is measured, over which period, and is it an observation, survey or forecast?", "What is the comparison base, and could revisions or seasonal effects change the interpretation?"],
    missing: "There is not enough reported detail here to turn the headline into a specific economic story.",
  },
  other: {
    label: "Business news", conceptId: "economy", match: /$^/, evidence: /$^/,
    hooks: ["A headline is the invitation. We still need the actual tea.", "Interesting headline. The details haven't all made it into the cup."],
    context: ["The original report is the next stop; a headline alone cannot establish what happened.", "Missing detail is not an invitation to fill in the blanks."],
    questions: ["What does the original source establish, and what remains uncertain?", "Which facts and original documents support the headline?"],
    missing: "This story does not match a supported event pattern with enough source evidence.",
  },
} as const;

export type EventKind = keyof typeof events;
export type EditorialFact = { id: string; quote: string; start: number; end: number; field: "excerpt"; sourceUrl: string };
export type EditorialBriefing = {
  kind: "rss-briefing" | "limited";
  classification: { kind: EventKind; label: string; matchedTerms: string[] };
  hook: string;
  sourceText: string | null;
  facts: EditorialFact[];
  context: string;
  researchQuestion: string;
  simple: { play: string; meaning: string };
  missing: string | null;
  conceptId: string;
  serious: boolean;
  provenance: { templateVersion: string; ruleVersion: string; inputFingerprint: string; patternIds: string[] };
};

const simpleStories: Record<EventKind, { play: string; meaning: string }> = {
  earnings: {
    play: "Imagine you and a friend sell lemonade. You collect coins, then pay for lemons and cups. The coins left after those costs are what you get to keep.",
    meaning: "Revenue is money customers pay the business. Profit is what is left after its costs. A busy lemonade stand can collect lots of coins and still keep very few.",
  },
  acquisition: {
    play: "Imagine two friends each own a toy shop. One offers to buy all, or just a piece, of the other's shop. They have to agree on the price and the rules before the handover.",
    meaning: "A company deal works in a similar way. An offer is not the same as a finished purchase. An open offer gives eligible owners a choice to sell their pieces on stated terms.",
  },
  layoffs: {
    play: "Imagine a team running a game stall. The person in charge decides there will be fewer paid jobs. Some people may have to leave even if they worked hard.",
    meaning: "Job cuts mean people can lose their work and pay. That is not a game for the people affected. The announcement should explain who is affected and what help they will receive.",
  },
  regulatory: {
    play: "Imagine a referee checking whether someone broke a game's rules. Asking a player what happened is not the same as deciding they cheated. The player gets a chance to explain.",
    meaning: "A regulator is a rule checker for businesses. A question, an investigation and a final decision are different steps. We should not call someone guilty just because a check has started.",
  },
  fed: {
    play: "Imagine friends can borrow game coins from different boxes. One box changes how many extra coins must be paid back. The friends may compare the boxes again, but they do not have to switch.",
    meaning: "The Fed is the US central bank. It helps set how costly borrowing money is there. That can change the choices people compare with India; it does not mean money has already moved.",
  },
  rbi: {
    play: "Imagine borrowing ten marbles and having to return eleven. That extra marble is the borrowing cost. If the rules change, borrowing might cost more or less.",
    meaning: "The RBI is India's central bank. It helps set the starting cost of borrowing for banks. Each bank still has its own loan rules, so everyone's bill does not change together.",
  },
  ipo: {
    play: "Imagine a friend has a game shop and offers tiny ownership pieces to people outside the original group for the first time. Buying a piece means owning a small part, not getting a guaranteed prize.",
    meaning: "That first public offer is called an IPO. The money can go to the business for new pieces, or to an old owner selling their pieces. Those are different things.",
  },
  markets: {
    play: "Imagine friends trading toy cars. If more people want one car, they may offer more coins for it. If fewer want it, the price can fall. Not every car has to change price together.",
    meaning: "People trade company ownership pieces in a market. The Sensex and Nifty are like scoreboards for selected groups of companies, not a score for every company. Gold and currencies have their own prices too.",
  },
  economy: {
    play: "Imagine a school fair with lots of stalls. You could count how much everyone made, how many things were sold, or how prices changed. Each count answers a different question.",
    meaning: "News about the economy looks at parts of the whole country's buying, selling and work. A guess about the next fair is not the same as counting what happened at this one.",
  },
  other: {
    play: "Imagine hearing only the name of a game, without the rules or what happened. Making up the missing turns would not help you understand it.",
    meaning: "We do not have enough detail for a useful simple explanation of this story yet.",
  },
};

export function classifyEvent(title: string, excerpt = "") {
  const observedMove = /^(?:sensex(?: today)?|nifty|rupee|gold|silver|stocks?|shares?)\b.{0,85}\b(drops?|falls?|rises?|gains?|ends?|closes?|settles?)\b/i.exec(title);
  if (observedMove) return { kind: "markets" as const, label: events.markets.label, matchedTerms: [observedMove[1].toLowerCase()] };
  // Headline subject wins: supporting context must not turn a jobs report into an earnings story.
  for (const text of [title, excerpt]) {
    for (const [kind, event] of Object.entries(events)) {
      const match = text.match(event.match);
      if (match) return { kind: kind as EventKind, label: event.label, matchedTerms: [match[0].toLowerCase()] };
    }
  }
  return { kind: "other" as const, label: events.other.label, matchedTerms: [] };
}

function fingerprint(text: string): string {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 16777619);
  return (value >>> 0).toString(16).padStart(8, "0");
}

export function buildEditorial(story: Story): EditorialBriefing {
  const classification = classifyEvent(story.title, story.excerpt);
  const event = events[classification.kind];
  const excerpt = story.excerpt ?? "";
  const source = rssSource(story.feedUrl);
  const approved = source?.publisher === story.publisher
    && [source?.host, source?.host.replace(/^www\./, "")].includes(new URL(story.url).hostname);
  const facts: EditorialFact[] = [];
  // Keep the entire bounded excerpt, including attribution/qualifiers. Sentence clipping can change a claim.
  const policy = classification.kind === "fed" || classification.kind === "rbi";
  const unsettledPolicy = /\b(will|would|may|might|could|expects?|expected|forecasts?|likely|predicts?|anticipat\w*|not|never|denied)\b/i.test(excerpt);
  const policyDecision = /\b(?:cut|cuts|raised|raises|hiked|reduced)\s+(?:(?:its|the|benchmark|key|policy|repo|interest|target|federal|funds)\s+){0,6}rates?\s+(?:by|to)\s+\d|\b(?:held|kept|left|maintained)\s+(?:(?:its|the|benchmark|key|policy|repo|interest|target|federal|funds)\s+){0,6}rates?\s+(?:unchanged|steady|at)\b/i.test(excerpt);
  const enoughEvidence = Boolean(approved && excerpt.length >= 70 && excerpt.length <= 1200
    && !excerpt.includes("?") && event.evidence.test(excerpt)
    && (!policy || (policyDecision && !unsettledPolicy && /\b(fed|fomc|federal reserve|rbi|mpc|reserve bank)\b/i.test(excerpt))));
  if (enoughEvidence) facts.push({ id: "rss-excerpt", quote: excerpt, start: 0, end: excerpt.length, field: "excerpt", sourceUrl: story.url });
  const inputFingerprint = fingerprint(JSON.stringify([story.url, story.title, excerpt, story.publisher,
    story.feedUrl, story.publishedAt, TEMPLATE_VERSION, EVIDENCE_RULE_VERSION]));
  const variant = parseInt(inputFingerprint.slice(0, 2), 16) % event.hooks.length;
  const contextVariant = parseInt(inputFingerprint.slice(2, 4), 16) % event.context.length;
  const questionVariant = parseInt(inputFingerprint.slice(4, 6), 16) % event.questions.length;
  const serious = classification.kind === "layoffs" || classification.kind === "regulatory"
    || /\b(deaths?|killed|suicide|bankrupt\w*|financial distress|disaster)\b/i.test(story.title + " " + excerpt);
  const limitedHooks: Record<EventKind, string> = {
    fed: "A Fed headline, an Indian audience. Here's the bit we actually have.",
    rbi: "The RBI is in the conversation. Here's the short version.",
    earnings: "Company numbers have entered the chat. Here's the short version.",
    acquisition: "There's a deal in the conversation. Here's the bit we have.",
    layoffs: "A jobs headline needs care, and more detail than we have here.",
    regulatory: "A legal headline needs legal context. Let's not skip that part.",
    ipo: "IPO talk, small-cup edition.",
    markets: "A quick update from the market conversation.",
    economy: "An update from the bigger picture.",
    other: event.hooks[variant],
  };
  const hook = serious && classification.kind !== "layoffs" && classification.kind !== "regulatory"
    ? "This report deserves a careful reading, not a punchline." : enoughEvidence ? event.hooks[variant] : limitedHooks[classification.kind];
  return {
    kind: enoughEvidence ? "rss-briefing" : "limited", classification, hook, facts,
    sourceText: approved && excerpt.length > 0 && excerpt.length <= 1200 ? excerpt : null,
    context: event.context[contextVariant], researchQuestion: event.questions[questionVariant],
    simple: simpleStories[classification.kind],
    missing: enoughEvidence ? null : event.missing, conceptId: event.conceptId, serious,
    provenance: { templateVersion: TEMPLATE_VERSION, ruleVersion: EVIDENCE_RULE_VERSION, inputFingerprint,
      patternIds: [serious ? `${classification.kind}.careful-hook.${variant}` : enoughEvidence ? `${classification.kind}.hook.${variant}` : `${classification.kind}.limited-hook`,
        `${classification.kind}.simple`, `${classification.kind}.context.${contextVariant}`, `${classification.kind}.question.${questionVariant}`,
        ...(enoughEvidence ? [] : [`${classification.kind}.missing`])] },
  };
}
