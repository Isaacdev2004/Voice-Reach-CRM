import "server-only";
import { unstable_cache } from "next/cache";
import { PULSE_SOURCES, parsePublisherFeed, type PulseSource } from "./pulse";
export const PULSE_CACHE_TAG = "myari-marketing-pulse-v1";
async function retrieve(source: PulseSource) {
  const response = await fetch(source.feed, { redirect: "error", signal: AbortSignal.timeout(8000), cache: "no-store", headers: { Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" } });
  if (!response.ok || !response.body) throw new Error("Publisher unavailable");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = []; let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 524288) throw new Error("Publisher feed too large");
      chunks.push(value);
    }
  } finally { await reader.cancel().catch(() => {}); }
  const data = Buffer.concat(chunks);
  return { stories: parsePublisherFeed(data.toString("utf8"), source), retrievedAt: new Date().toISOString() };
}
// Parsing completes before caching. A failed revalidation retains the last valid cache entry.
const readers = PULSE_SOURCES.map(source => unstable_cache(() => retrieve(source), ["marketing-pulse-v1", source.id], { revalidate: 86400, tags: [PULSE_CACHE_TAG] }));
export async function readMarketingPulse() {
  if (process.env.MARKETING_PULSE_ZERO_COST_VERIFIED !== "true") return { stories: [], retrievedAt: null, coverage: "National", refreshHours: 24, unavailableSources: 0, budgetBlocked: true };
  const results = await Promise.allSettled(readers.map(read => read()));
  const successful = results.flatMap(result => result.status === "fulfilled" ? [result.value] : []);
  const seen = new Set<string>();
  const stories = successful.flatMap(result => result.stories).sort((a,b) => b.publishedAt.localeCompare(a.publishedAt)).filter(story => {
    const key = story.title.toLowerCase().replace(/\W/g, "");
    if (seen.has(key)) return false; seen.add(key); return true;
  }).slice(0, 12);
  return { stories, retrievedAt: successful.map(result => result.retrievedAt).sort().at(-1) ?? null, coverage: "National", refreshHours: 24, unavailableSources: results.filter(result => result.status === "rejected").length };
}
