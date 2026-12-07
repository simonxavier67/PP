import { NextRequest, NextResponse } from "next/server";
import { getClubCatalogItem } from "@/lib/catalog";
import { FALLBACK_TRANSFERS, SNAPSHOT_UPDATED_AT } from "@/lib/fallbackData";
import {
  fetchWithTimeout,
  formatRelativeTime,
  parseRssOrAtom,
  stripHtml,
} from "@/lib/rss";
import type {
  ClubCatalogItem,
  TransferDispatch,
  TransferStatus,
  TransfersApiResponse,
} from "@/lib/types";

const TRANSFER_FEEDS = [
  {
    name: "Fabrizio Romano (YouTube)",
    url: "https://www.youtube.com/feeds/videos.xml?channel_id=UCc_o_H-l9-X7c5lX3n27y-g",
  },
  {
    name: "Sky Sports Transfers",
    url: "https://www.skysports.com/rss/12691",
  },
  {
    name: "BBC Sport Transfers",
    url: "https://feeds.bbci.co.uk/sport/football/gossip/rss.xml",
  },
];

function classifyTransfer(
  title: string,
  desc: string,
  selectedClubs: ClubCatalogItem[]
): {
  status: TransferStatus;
  statusLabel: string;
  stage: 1 | 2 | 3 | 4;
  myClub: boolean;
  clubTags: string[];
} {
  const hay = `${title} ${desc}`.toLowerCase();

  const clubTags: string[] = [];
  for (const club of selectedClubs) {
    if (club.keywords.some((kw) => hay.includes(kw.toLowerCase()))) {
      clubTags.push(club.name);
    }
  }

  let status: TransferStatus = "talks";
  let statusLabel = "ACTIVE TALKS";
  let stage: 1 | 2 | 3 | 4 = 2;

  if (
    /\b(here we go|done deal|officially signs|completed|confirmed signing)\b/i.test(
      hay
    )
  ) {
    status = "here-we-go";
    statusLabel = "HERE WE GO";
    stage = 4;
  } else if (
    /\b(denied|not for sale|rules out|no talks|cooled|stays put|rejects)\b/i.test(
      hay
    )
  ) {
    status = "denied";
    statusLabel = "CLARIFIED / DENIED";
    stage = 1;
  } else if (/\b(contract|extension|new deal|renewal|extends)\b/i.test(hay)) {
    status = "contract";
    statusLabel = "CONTRACT / STAY";
    stage = 3;
  }

  return {
    status,
    statusLabel,
    stage,
    myClub: clubTags.length > 0,
    clubTags,
  };
}

function hashId(str: string): string {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h).toString(36);
}

export async function GET(request: NextRequest) {
  const clubsParam = request.nextUrl.searchParams.get("clubs") || "";
  const selectedClubs = clubsParam
    .split(",")
    .map((id) => getClubCatalogItem(id.trim().toLowerCase()))
    .filter((x): x is ClubCatalogItem => Boolean(x));

  const liveTransfers: TransferDispatch[] = [];

  const results = await Promise.allSettled(
    TRANSFER_FEEDS.map(async (feed) => {
      const res = await fetchWithTimeout(feed.url, { timeoutMs: 4500 });
      if (!res.ok) throw new Error(`${feed.name} HTTP ${res.status}`);
      const xml = await res.text();
      return { feed, items: parseRssOrAtom(xml, 6) };
    })
  );

  for (const r of results) {
    if (r.status === "fulfilled" && r.value.items.length > 0) {
      const { feed, items } = r.value;
      for (const item of items) {
        const meta = classifyTransfer(
          item.title,
          item.description,
          selectedClubs
        );
        const cleanDesc = stripHtml(item.description);
        const snippet =
          cleanDesc.slice(0, 220) ||
          `Latest transfer dispatch from ${feed.name}.`;

        liveTransfers.push({
          id: `live-tr-${hashId(item.guid || item.title)}`,
          player:
            item.title.length > 68
              ? `${item.title.slice(0, 65)}…`
              : item.title,
          from: feed.name,
          to:
            meta.clubTags.length > 0
              ? meta.clubTags.join(" · ")
              : "European Transfer Desk",
          status: meta.status,
          statusLabel: meta.statusLabel,
          stage: meta.stage,
          myClub: meta.myClub,
          clubTags: meta.clubTags,
          date: formatRelativeTime(item.pubDate),
          source: feed.name,
          quote: item.title,
          detail: snippet,
          stats: [
            { label: "Stage", value: `${meta.stage}/4 · ${meta.statusLabel}` },
            { label: "Source", value: feed.name },
            {
              label: "Clubs",
              value:
                meta.clubTags.length > 0 ? meta.clubTags.join(", ") : "Europe",
            },
          ],
          paragraphs: [
            item.title,
            cleanDesc ||
              `Live transfer update pulled from ${feed.name}. Read cleanly in-app without leaving your sports desk.`,
          ],
          takeaways: [
            `Tracked live via ${feed.name}.`,
            `Deal stage classified as ${meta.statusLabel} (${meta.stage}/4).`,
          ],
          next: "Auto-refresh monitors Fabrizio Romano and Tier-1 desks automatically on your chosen schedule.",
          url: item.link || feed.url,
          image: item.imageUrl || "/images/news-transfer-tunnel.jpg",
          isLive: true,
        });
      }
    }
  }

  // Re-tag fallback transfers to match user's chosen clubs if specified
  const taggedFallback: TransferDispatch[] = (
    selectedClubs.length > 0
      ? FALLBACK_TRANSFERS.map((t) => {
          const hay = `${t.player} ${t.from} ${t.to} ${t.quote} ${t.detail}`.toLowerCase();
          const matched = selectedClubs
            .filter((c) => c.keywords.some((kw) => hay.includes(kw.toLowerCase())))
            .map((c) => c.name);
          return {
            ...t,
            myClub: matched.length > 0,
            clubTags: matched,
          };
        })
      : FALLBACK_TRANSFERS
  ).map((t) => ({
    ...t,
    image: t.image || "/images/news-transfer-tunnel.jpg",
  }));

  let transfers: TransferDispatch[];
  let sourceMode: TransfersApiResponse["sourceMode"];

  if (liveTransfers.length >= 4) {
    transfers = [...liveTransfers.slice(0, 8), ...taggedFallback.slice(0, 4)];
    sourceMode = "live";
  } else if (liveTransfers.length > 0) {
    transfers = [...liveTransfers, ...taggedFallback].slice(0, 12);
    sourceMode = "hybrid";
  } else {
    transfers = taggedFallback;
    sourceMode = "snapshot";
  }

  const payload: TransfersApiResponse = {
    sourceMode,
    updatedAt:
      sourceMode === "snapshot" ? SNAPSHOT_UPDATED_AT : new Date().toISOString(),
    transfers,
  };

  return NextResponse.json(payload);
}
