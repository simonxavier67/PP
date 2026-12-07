import { NextRequest, NextResponse } from "next/server";
import {
  F1_DRIVERS_CATALOG,
  F1_TEAMS_CATALOG,
  getClubCatalogItem,
  getStoryCoverImage,
} from "@/lib/catalog";
import {
  FALLBACK_BRIEFING_STORIES,
  SNAPSHOT_UPDATED_AT,
} from "@/lib/fallbackData";
import {
  fetchWithTimeout,
  formatRelativeTime,
  parseRssOrAtom,
  stripHtml,
} from "@/lib/rss";
import type {
  BriefingApiResponse,
  BriefingStory,
  ClubCatalogItem,
} from "@/lib/types";

interface FeedSourceConfig {
  name: string;
  url: string;
  defaultCategory: BriefingStory["category"];
  accent: string;
}

const RSS_SOURCES: FeedSourceConfig[] = [
  {
    name: "BBC Sport F1",
    url: "https://feeds.bbci.co.uk/sport/formula1/rss.xml",
    defaultCategory: "F1",
    accent: "#0D9488",
  },
  {
    name: "Sky Sports F1",
    url: "https://www.skysports.com/rss/12433",
    defaultCategory: "F1",
    accent: "#3671C6",
  },
  {
    name: "BBC Sport Football",
    url: "https://feeds.bbci.co.uk/sport/football/rss.xml",
    defaultCategory: "Premier League",
    accent: "#059669",
  },
  {
    name: "Sky Sports Football",
    url: "https://www.skysports.com/rss/12040",
    defaultCategory: "Premier League",
    accent: "#2563EB",
  },
  {
    name: "The Guardian Football",
    url: "https://www.theguardian.com/football/rss",
    defaultCategory: "Premier League",
    accent: "#B45309",
  },
];

function classifyStory(
  title: string,
  description: string,
  defaultCategory: BriefingStory["category"],
  defaultAccent: string,
  selectedClubs: ClubCatalogItem[],
  selectedF1Teams: string[],
  selectedF1Drivers: string[]
): {
  category: BriefingStory["category"];
  myTeam: boolean;
  clubTag: string;
  accent: string;
} {
  const hay = `${title} ${description}`.toLowerCase();

  // Check user's selected F1 drivers & teams first
  const matchedDriver = F1_DRIVERS_CATALOG.find(
    (d) =>
      selectedF1Drivers.includes(d.code) &&
      (hay.includes(d.name.toLowerCase()) ||
        hay.includes(d.name.split(" ").pop()!.toLowerCase()))
  );
  if (matchedDriver) {
    return {
      category: "F1",
      myTeam: true,
      clubTag: matchedDriver.name,
      accent: matchedDriver.color,
    };
  }

  const matchedF1Team = F1_TEAMS_CATALOG.find(
    (t) =>
      selectedF1Teams.includes(t.name) &&
      t.keywords.some((kw) => hay.includes(kw))
  );
  if (matchedF1Team) {
    return {
      category: "F1",
      myTeam: true,
      clubTag: matchedF1Team.name,
      accent: matchedF1Team.color,
    };
  }

  // Check user's selected football clubs
  const matchedClub = selectedClubs.find((c) =>
    c.keywords.some((kw) => hay.includes(kw.toLowerCase()))
  );
  if (matchedClub) {
    const catMap: Record<ClubCatalogItem["leagueId"], BriefingStory["category"]> = {
      pl: "Premier League",
      laliga: "La Liga",
      bundesliga: "Bundesliga",
      seriea: "Serie A",
      ligue1: "Ligue 1",
    };
    return {
      category: hay.includes("champions league")
        ? "Champions League"
        : catMap[matchedClub.leagueId],
      myTeam: true,
      clubTag: matchedClub.name,
      accent: matchedClub.accent,
    };
  }

  // General F1 classification
  if (
    defaultCategory === "F1" ||
    /\b(f1|formula 1|formula one|grand prix|verstappen|hamilton|leclerc|norris|piastri|russell|antonelli|hadjar|mclaren|ferrari|mercedes|red bull)\b/i.test(
      hay
    )
  ) {
    return {
      category: "F1",
      myTeam: selectedF1Teams.length === 0 && selectedF1Drivers.length === 0,
      clubTag: "Formula 1",
      accent: "#0D9488",
    };
  }

  if (/\b(champions league|ucl|europa league|uefa)\b/i.test(hay)) {
    return {
      category: "Champions League",
      myTeam: false,
      clubTag: "Champions League",
      accent: "#2563EB",
    };
  }

  if (/\b(la liga|real madrid|barcelona|atletico|atlético|sevilla|betis|bilbao)\b/i.test(hay)) {
    return {
      category: "La Liga",
      myTeam: false,
      clubTag: "La Liga",
      accent: "#B45309",
    };
  }

  if (/\b(bundesliga|bayern|dortmund|leverkusen|leipzig|schalke|stuttgart|frankfurt)\b/i.test(hay)) {
    return {
      category: "Bundesliga",
      myTeam: false,
      clubTag: "Bundesliga",
      accent: "#D97706",
    };
  }

  if (/\b(serie a|inter milan|ac milan|juventus|napoli|lazio|roma|atalanta|como)\b/i.test(hay)) {
    return {
      category: "Serie A",
      myTeam: false,
      clubTag: "Serie A",
      accent: "#0284C7",
    };
  }

  if (/\b(ligue 1|psg|paris saint-germain|marseille|monaco|lyon|lille)\b/i.test(hay)) {
    return {
      category: "Ligue 1",
      myTeam: false,
      clubTag: "Ligue 1",
      accent: "#0F766E",
    };
  }

  return {
    category: defaultCategory,
    myTeam: false,
    clubTag: defaultCategory,
    accent: defaultAccent,
  };
}

function buildInAppBrief(
  title: string,
  description: string,
  source: string,
  clubTag: string
): { summary: string; paragraphs: string[]; takeaways: string[]; next: string } {
  const clean = stripHtml(description);
  const sentences = clean
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20);

  const summary =
    sentences.slice(0, 2).join(" ") ||
    clean ||
    `Live sports desk update from ${source} covering ${clubTag}.`;

  const paragraphs: string[] = [];
  if (sentences.length >= 4) {
    paragraphs.push(sentences.slice(0, 2).join(" "));
    paragraphs.push(sentences.slice(2, 5).join(" "));
    if (sentences.length > 5) {
      paragraphs.push(sentences.slice(5, 8).join(" "));
    }
  } else {
    paragraphs.push(summary);
    paragraphs.push(
      `This live briefing was pulled directly from ${source}'s official feed for your ${clubTag} desk. Paddock & Pitch surfaces verified headlines without algorithmic doomscrolling or clickbait sidebars.`
    );
  }

  const takeaways =
    sentences.length >= 2
      ? sentences.slice(0, 3)
      : [`Headline: ${title}`, `Verified feed source: ${source} (${clubTag}).`];

  return {
    summary: summary.length > 260 ? `${summary.slice(0, 257)}…` : summary,
    paragraphs,
    takeaways,
    next: `Auto-refresh checks ${source} and other verified sports desks on your chosen interval so breaking updates appear automatically.`,
  };
}

function slugHash(input: string): string {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(hash).toString(36);
}

export async function GET(request: NextRequest) {
  const clubsParam = request.nextUrl.searchParams.get("clubs") || "";
  const f1TeamsParam = request.nextUrl.searchParams.get("f1Teams") || "";
  const f1DriversParam = request.nextUrl.searchParams.get("f1Drivers") || "";

  const selectedClubs = clubsParam
    .split(",")
    .map((id) => getClubCatalogItem(id.trim().toLowerCase()))
    .filter((x): x is ClubCatalogItem => Boolean(x));
  const selectedF1Teams = f1TeamsParam
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const selectedF1Drivers = f1DriversParam
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);

  const liveStories: BriefingStory[] = [];
  const liveSources: string[] = [];

  const results = await Promise.allSettled(
    RSS_SOURCES.map(async (src) => {
      const res = await fetchWithTimeout(src.url, { timeoutMs: 4500 });
      if (!res.ok) throw new Error(`${src.name} HTTP ${res.status}`);
      const xml = await res.text();
      const items = parseRssOrAtom(xml, 8);
      return { src, items };
    })
  );

  for (const r of results) {
    if (r.status === "fulfilled" && r.value.items.length > 0) {
      const { src, items } = r.value;
      liveSources.push(src.name);
      for (const item of items) {
        const meta = classifyStory(
          item.title,
          item.description,
          src.defaultCategory,
          src.accent,
          selectedClubs,
          selectedF1Teams,
          selectedF1Drivers
        );
        const brief = buildInAppBrief(
          item.title,
          item.description,
          src.name,
          meta.clubTag
        );
        const wordCount = brief.paragraphs.join(" ").split(/\s+/).length;
        const readMin = Math.max(1, Math.min(4, Math.ceil(wordCount / 140)));

        liveStories.push({
          id: `live-${slugHash(item.guid || item.title)}`,
          category: meta.category,
          myTeam: meta.myTeam,
          clubTag: meta.clubTag,
          accent: meta.accent,
          source: src.name,
          time: formatRelativeTime(item.pubDate),
          publishedAt: item.pubDate || new Date().toISOString(),
          readMin,
          title: item.title,
          summary: brief.summary,
          takeaways: brief.takeaways,
          paragraphs: brief.paragraphs,
          stats: [
            { label: "Desk", value: meta.clubTag },
            { label: "Source", value: src.name },
            { label: "Feed Status", value: "Live Sync" },
          ],
          next: brief.next,
          url: item.link || src.url,
          image: item.imageUrl || getStoryCoverImage(meta.category, liveStories.length),
          isLive: true,
        });
      }
    }
  }

  liveStories.sort((a, b) => {
    if (a.myTeam !== b.myTeam) return a.myTeam ? -1 : 1;
    const ta = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
    const tb = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
    return tb - ta;
  });

  const seen = new Set<string>();
  const dedupedLive: BriefingStory[] = [];
  for (const s of liveStories) {
    const key = s.title.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 42);
    if (!seen.has(key)) {
      seen.add(key);
      dedupedLive.push(s);
    }
  }

  const fallbackWithImages = FALLBACK_BRIEFING_STORIES.map((s, idx) => ({
    ...s,
    image: s.image || getStoryCoverImage(s.category, idx),
  }));

  let stories: BriefingStory[];
  let sourceMode: BriefingApiResponse["sourceMode"];

  if (dedupedLive.length >= 8) {
    stories = dedupedLive.slice(0, 18);
    sourceMode = "live";
  } else if (dedupedLive.length > 0) {
    stories = [...dedupedLive, ...fallbackWithImages].slice(0, 18);
    sourceMode = "hybrid";
  } else {
    stories = fallbackWithImages;
    sourceMode = "snapshot";
  }

  const payload: BriefingApiResponse = {
    sourceMode,
    liveSourcesCount: liveSources.length,
    liveSources,
    updatedAt:
      sourceMode === "snapshot" ? SNAPSHOT_UPDATED_AT : new Date().toISOString(),
    stories,
  };

  return NextResponse.json(payload);
}
