import { NextRequest, NextResponse } from "next/server";
import { decodeHtmlEntities, fetchWithTimeout, stripHtml } from "@/lib/rss";

const ALLOWED_HOSTS = [
  "bbc.co.uk",
  "www.bbc.co.uk",
  "bbc.com",
  "www.bbc.com",
  "skysports.com",
  "www.skysports.com",
  "theguardian.com",
  "www.theguardian.com",
  "formula1.com",
  "www.formula1.com",
  "espn.com",
  "www.espn.com",
  "uefa.com",
  "www.uefa.com",
];

const BOILERPLATE_PATTERN =
  /\b(cookie|sign up|subscribe|newsletter|download the sky sports app|watch on sky|stream sky sports|get sky sports|follow all the latest|all rights reserved|privacy policy|terms and conditions|read more:|listen to the latest|play the latest|this video can not be played|to play this content|javascript is required|skip to content|close dialog|share this page|copy link)\b/i;

function isAllowedUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    const host = parsed.hostname.toLowerCase();
    const ok = ALLOWED_HOSTS.some(
      (allowed) => host === allowed || host.endsWith(`.${allowed}`)
    );
    return ok ? parsed : null;
  } catch {
    return null;
  }
}

function extractMeta(html: string, property: string): string | undefined {
  const re1 = new RegExp(
    `<meta[^>]+(?:property|name)=["']${property}["'][^>]+content=["']([^"']+)["']`,
    "i"
  );
  const re2 = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${property}["']`,
    "i"
  );
  const m = html.match(re1) || html.match(re2);
  return m?.[1] ? decodeHtmlEntities(m[1]).trim() : undefined;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function extractJsonLdBody(html: string): {
  paragraphs: string[];
  author?: string;
} {
  const scripts =
    html.match(
      /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
    ) || [];

  for (const script of scripts) {
    const inner = script
      .replace(/^<script[^>]*>/i, "")
      .replace(/<\/script>$/i, "")
      .trim();
    try {
      const parsed = JSON.parse(inner);
      const nodes: any[] = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.["@graph"])
          ? parsed["@graph"]
          : [parsed];
      for (const node of nodes) {
        const body = node?.articleBody;
        const authorName =
          typeof node?.author === "string"
            ? node.author
            : Array.isArray(node?.author)
              ? node.author[0]?.name
              : node?.author?.name;
        if (typeof body === "string" && body.length > 260) {
          const clean = decodeHtmlEntities(body)
            .split(/\n{2,}|\r\n\r\n/)
            .map((p) => p.replace(/\s+/g, " ").trim())
            .filter((p) => p.length >= 35 && !BOILERPLATE_PATTERN.test(p));
          if (clean.length >= 2) {
            return { paragraphs: clean.slice(0, 32), author: authorName };
          }
        }
      }
    } catch {
      // ignore invalid json-ld blocks
    }
  }
  return { paragraphs: [] };
}

function extractHtmlParagraphs(html: string): string[] {
  const articleBlock =
    html.match(/<article\b[\s\S]*?<\/article>/i)?.[0] ||
    html.match(/<main\b[\s\S]*?<\/main>/i)?.[0] ||
    html;

  const cleaned = articleBlock
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<aside[\s\S]*?<\/aside>/gi, " ")
    .replace(/<nav[\s\S]*?<\/nav>/gi, " ")
    .replace(/<header[\s\S]*?<\/header>/gi, " ")
    .replace(/<footer[\s\S]*?<\/footer>/gi, " ")
    .replace(/<figure[\s\S]*?<\/figure>/gi, " ")
    .replace(/<figcaption[\s\S]*?<\/figcaption>/gi, " ");

  const rawMatches = [...cleaned.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)];
  const seen = new Set<string>();
  const paragraphs: string[] = [];

  for (const m of rawMatches) {
    const text = stripHtml(m[1]);
    if (text.length < 40) continue;
    if (BOILERPLATE_PATTERN.test(text)) continue;
    // Skip short all-caps labels or pure timestamps
    if (/^[A-Z0-9\s\-:|]+$/.test(text)) continue;
    const key = text.slice(0, 60).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    paragraphs.push(text);
    if (paragraphs.length >= 32) break;
  }

  return paragraphs;
}

export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url") || "";
  const parsed = isAllowedUrl(rawUrl);

  if (!parsed) {
    return NextResponse.json(
      { ok: false, error: "Unsupported or invalid article URL." },
      { status: 400 }
    );
  }

  const isVideoUrl = /\/(watch|video|videos|av)\//i.test(parsed.pathname);

  try {
    const res = await fetchWithTimeout(parsed.toString(), {
      timeoutMs: 6500,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-GB,en;q=0.9",
      },
    });

    if (!res.ok) {
      return NextResponse.json({
        ok: false,
        status: res.status,
        isVideo: isVideoUrl,
        paragraphs: [],
      });
    }

    const html = await res.text();
    const ogImage = extractMeta(html, "og:image");
    const metaDesc =
      extractMeta(html, "og:description") || extractMeta(html, "description");
    const jsonLd = extractJsonLdBody(html);
    const htmlParas = extractHtmlParagraphs(html);

    const paragraphs =
      htmlParas.length >= jsonLd.paragraphs.length
        ? htmlParas
        : jsonLd.paragraphs;

    // Fallback to meta description if page is a video highlight clip
    const finalParagraphs =
      paragraphs.length > 0
        ? paragraphs
        : metaDesc && metaDesc.length > 30
          ? [metaDesc]
          : [];

    const wordCount = finalParagraphs
      .join(" ")
      .split(/\s+/)
      .filter(Boolean).length;
    const readMin = Math.max(1, Math.ceil(wordCount / 200));

    // Build real takeaways from opening & substantive sentences
    const takeaways: string[] = [];
    for (const p of finalParagraphs) {
      const firstSentence = p.split(/(?<=[.!?])\s+/)[0]?.trim();
      if (
        firstSentence &&
        firstSentence.length >= 45 &&
        firstSentence.length <= 210 &&
        !takeaways.includes(firstSentence)
      ) {
        takeaways.push(firstSentence);
      }
      if (takeaways.length >= 3) break;
    }

    return NextResponse.json({
      ok: finalParagraphs.length > 0,
      isVideo: isVideoUrl || (finalParagraphs.length <= 2 && wordCount < 90),
      author: jsonLd.author,
      image: ogImage,
      wordCount,
      readMin,
      paragraphs: finalParagraphs,
      takeaways,
    });
  } catch {
    return NextResponse.json({
      ok: false,
      isVideo: isVideoUrl,
      paragraphs: [],
    });
  }
}
