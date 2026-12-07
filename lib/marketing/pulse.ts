/** Publisher feed excerpts only. Never retrieve article bodies or accept user URLs. */
export const PULSE_SOURCES = [
  { id: "fed", name: "Federal Reserve", feed: "https://www.federalreserve.gov/feeds/press_all.xml", host: "www.federalreserve.gov" },
  { id: "cfpb", name: "Consumer Financial Protection Bureau", feed: "https://www.consumerfinance.gov/about-us/newsroom/feed/", host: "www.consumerfinance.gov" },
] as const;
export type PulseSource = (typeof PULSE_SOURCES)[number];
export type PulseStory = { title: string; summary: string; url: string; publishedAt: string; source: string; sourceId: string; dateKind: "published" | "updated"; coverage: "National" };
export function plainText(value: string, max = 240) {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]*>/g, " ").replace(/&(?:amp|lt|gt|quot|apos|nbsp);/g, entity => ({ "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&apos;": "'", "&nbsp;": " " })[entity] ?? " ").replace(/[<>\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}
function field(xml: string, name: string) {
  return xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, "i"))?.[1] ?? "";
}
export function parsePublisherFeed(xml: string, source: PulseSource, now = Date.now()): PulseStory[] {
  if (xml.length > 524288 || /<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error("Unsupported publisher feed");
  if (!/<(?:rss|feed)\b/i.test(xml)) throw new Error("Not a publisher feed");
  const stories: PulseStory[] = [], seen = new Set<string>();
  for (const match of xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const item = match[2];
    const title = plainText(field(item, "title"), 180);
    const rawLink = field(item, "link") || item.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*>/i)?.[1] || "";
    let url: URL;
    try { url = new URL(plainText(rawLink, 2000)); } catch { continue; }
    if (url.protocol !== "https:" || url.hostname !== source.host || url.username || url.password || url.port) continue;
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) if (/^utm_/i.test(key)) url.searchParams.delete(key);
    const published = field(item, "pubDate") || field(item, "published");
    const date = Date.parse(plainText(published || field(item, "updated"), 100));
    if (!title || !Number.isFinite(date) || date > now + 300000 || seen.has(url.href)) continue;
    seen.add(url.href);
    stories.push({ title, summary: plainText(field(item, "description") || field(item, "summary")), url: url.href, publishedAt: new Date(date).toISOString(), source: source.name, sourceId: source.id, dateKind: published ? "published" : "updated", coverage: "National" });
    if (stories.length >= 30) break;
  }
  if (!stories.length) throw new Error("No dated publisher stories");
  return stories.sort((a,b) => b.publishedAt.localeCompare(a.publishedAt));
}
