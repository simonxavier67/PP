export interface ParsedFeedItem {
  title: string;
  link: string;
  description: string;
  paragraphs: string[];
  pubDate: string;
  guid: string;
  imageUrl?: string;
}

function extractParagraphsFromHtml(rawHtml: string): string[] {
  const decoded = decodeHtmlEntities(rawHtml);
  const pMatches = [...decoded.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)];
  if (pMatches.length > 0) {
    return pMatches
      .map((m) => stripHtml(m[1]))
      .filter((t) => t.length >= 25 && !/^continue reading/i.test(t));
  }
  const plain = stripHtml(decoded);
  return plain ? [plain] : [];
}

function extractImageUrl(block: string): string | undefined {
  const candidates: Array<{ url: string; width: number }> = [];

  const mediaTags =
    block.match(/<(?:media:content|media:thumbnail|enclosure)\b[^>]*>/gi) || [];
  for (const tag of mediaTags) {
    const urlMatch = tag.match(/url=["']([^"']+)["']/i);
    if (!urlMatch?.[1]) continue;
    const url = decodeHtmlEntities(urlMatch[1]);
    if (!url.startsWith("http")) continue;
    if (
      !/\.(jpg|jpeg|png|webp)(\?|$)/i.test(url) &&
      !/type=["']image\//i.test(tag) &&
      !tag.toLowerCase().includes("media:thumbnail")
    ) {
      continue;
    }
    const attrWidth = Number(tag.match(/width=["'](\d+)["']/i)?.[1] || 0);
    const qsWidth = Number(url.match(/[?&]width=(\d+)/i)?.[1] || 0);
    const width = Math.max(attrWidth, qsWidth);
    candidates.push({ url, width });
  }

  if (candidates.length > 0) {
    candidates.sort((a, b) => b.width - a.width);
    const best = candidates[0];
    // Skip tiny thumbnails (<320px) so featured hero & photo cards stay sharp
    if (best.width === 0 || best.width >= 320) {
      return best.url;
    }
  }

  const imgMatch = block.match(/<img[^>]*src=["'](https?:\/\/[^"']+)["']/i);
  if (imgMatch?.[1]) {
    return decodeHtmlEntities(imgMatch[1]);
  }
  return undefined;
}

const XML_ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&nbsp;": " ",
  "&ndash;": "–",
  "&mdash;": "—",
  "&rsquo;": "’",
  "&lsquo;": "‘",
  "&rdquo;": "”",
  "&ldquo;": "“",
  "&hellip;": "…",
};

export function decodeHtmlEntities(input: string): string {
  if (!input) return "";
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(
      /&(amp|lt|gt|quot|apos|nbsp|ndash|mdash|rsquo|lsquo|rdquo|ldquo|hellip|#39);/g,
      (match) => XML_ENTITIES[match] ?? match
    )
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number.parseInt(num, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    });
}

export function stripHtml(input: string): string {
  const decoded = decodeHtmlEntities(input);
  return decoded
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTag(block: string, tagName: string): string {
  const regex = new RegExp(
    `<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`,
    "i"
  );
  const match = block.match(regex);
  return match ? match[1].trim() : "";
}

function extractAtomLink(block: string): string {
  const altMatch = block.match(
    /<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["'][^>]*\/?>/i
  );
  if (altMatch) return altMatch[1];
  const anyMatch = block.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/?>/i);
  if (anyMatch) return anyMatch[1];
  return stripHtml(extractTag(block, "link"));
}

export function parseRssOrAtom(xml: string, limit = 15): ParsedFeedItem[] {
  if (!xml || typeof xml !== "string") return [];
  const items: ParsedFeedItem[] = [];

  // RSS 2.0 <item>
  const rssMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi);
  if (rssMatches && rssMatches.length > 0) {
    for (const block of rssMatches.slice(0, limit)) {
      const title = stripHtml(extractTag(block, "title"));
      const link = stripHtml(extractTag(block, "link"));
      const rawDesc =
        extractTag(block, "content:encoded") ||
        extractTag(block, "description") ||
        extractTag(block, "media:description");
      const description = stripHtml(rawDesc);
      const paragraphs = extractParagraphsFromHtml(rawDesc);
      const pubDate =
        stripHtml(extractTag(block, "pubDate")) ||
        stripHtml(extractTag(block, "dc:date"));
      const guid = stripHtml(extractTag(block, "guid")) || link || title;
      const imageUrl = extractImageUrl(block);
      if (title) {
        items.push({ title, link, description, paragraphs, pubDate, guid, imageUrl });
      }
    }
    return items;
  }

  // Atom <entry> (e.g. YouTube feeds)
  const atomMatches = xml.match(/<entry\b[\s\S]*?<\/entry>/gi);
  if (atomMatches && atomMatches.length > 0) {
    for (const block of atomMatches.slice(0, limit)) {
      const title = stripHtml(extractTag(block, "title"));
      const link = decodeHtmlEntities(extractAtomLink(block));
      const rawDesc =
        extractTag(block, "media:description") ||
        extractTag(block, "summary") ||
        extractTag(block, "content");
      const description = stripHtml(rawDesc);
      const paragraphs = extractParagraphsFromHtml(rawDesc);
      const pubDate =
        stripHtml(extractTag(block, "published")) ||
        stripHtml(extractTag(block, "updated"));
      const guid = stripHtml(extractTag(block, "id")) || link || title;
      const imageUrl = extractImageUrl(block);
      if (title) {
        items.push({ title, link, description, paragraphs, pubDate, guid, imageUrl });
      }
    }
  }

  return items;
}

export async function fetchWithTimeout(
  url: string,
  options: RequestInit & { timeoutMs?: number } = {}
): Promise<Response> {
  const { timeoutMs = 5500, ...rest } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...rest,
      signal: controller.signal,
      headers: {
        Accept: "*/*",
        ...(rest.headers || {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

export function formatRelativeTime(dateInput: string | Date): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (!d || Number.isNaN(d.getTime())) return "Recently";
  const diffMs = Date.now() - d.getTime();
  if (diffMs < 60_000) return "Just now";
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days <= 14) return `${days}d ago`;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
