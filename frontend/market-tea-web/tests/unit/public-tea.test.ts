import { createHash } from "node:crypto";
import { expect, test } from "vitest";
import { publicTeaFor, type PublicTea } from "../../lib/public-tea";
import type { Story } from "../../lib/news";

const now = Date.parse("2026-01-02T00:00:00Z");
const url = "https://www.livemint.com/isolated-test";
const story: Story = {
  id: url, url, domain: "livemint.com", title: "Test headline", excerpt: "Test source text",
  firstSeenAt: new Date(now).toISOString(), publishedAt: "2026-01-01T23:00:00Z",
  browserRss: { input: "direct", stored: false }, topic: "Companies", conceptId: "earnings", matchedTerms: [],
};
const entry: PublicTea = {
  url, publishedAt: story.publishedAt!, generatedAt: story.firstSeenAt,
  sourceHash: createHash("sha256").update(JSON.stringify([url, story.title, story.excerpt])).digest("hex"),
  tea: ["Test write-up"], eli5: ["Test explanation"], investor: ["Test note"],
};

test("only admits reviewed editorial for the exact current publisher input", async () => {
  expect(await publicTeaFor(story, now, [entry])).toBe(entry);
  for (const changed of [
    { excerpt: "Updated source text" }, { title: "Updated headline" },
    { publishedAt: "2026-01-01T22:59:00Z" }, { url: `${url}-other` },
    { retained: true }, { browserRss: { input: "xml-import" as const, stored: true } },
  ]) expect(await publicTeaFor({ ...story, ...changed }, now, [entry])).toBeUndefined();
  expect(await publicTeaFor(story, now + 72 * 60 * 60_000, [entry])).toBeUndefined();
  expect(await publicTeaFor(story, now, [])).toBeUndefined();
});
