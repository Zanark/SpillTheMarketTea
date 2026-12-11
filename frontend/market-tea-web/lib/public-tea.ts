import bundle from "./public-tea.json";
import type { Story } from "./news";

export type PublicTea = {
  url: string;
  sourceHash: string;
  publishedAt: string;
  generatedAt: string;
  tea: string[];
  eli5: string[];
  investor: string[];
};

const windowMs = 72 * 60 * 60_000;

export async function publicTeaFor(story: Story, now: number, entries: PublicTea[] = bundle.entries): Promise<PublicTea | undefined> {
  if (!story.browserRss || story.retained || story.browserRss.input === "xml-import" || !story.publishedAt) return;
  const published = Date.parse(story.publishedAt);
  if (!Number.isFinite(published) || now - published > windowMs || published > now + 60_000) return;
  const entry = entries.find(entry => entry.url === story.url && Date.parse(entry.publishedAt) === published);
  if (!entry) return;
  const bytes = new TextEncoder().encode(JSON.stringify([story.url, story.title, story.excerpt ?? ""]));
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), byte => byte.toString(16).padStart(2, "0")).join("");
  return entry.sourceHash === hash ? entry : undefined;
}
