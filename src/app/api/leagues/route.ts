import { NextRequest, NextResponse } from "next/server";
import { getClubCatalogItem } from "@/lib/catalog";
import { FALLBACK_LEAGUES, SNAPSHOT_UPDATED_AT } from "@/lib/fallbackData";
import { fetchWithTimeout } from "@/lib/rss";
import type {
  ClubCatalogItem,
  LeagueDataset,
  LeagueId,
  LeagueTableRow,
  LeaguesApiResponse,
} from "@/lib/types";

const ESPN_LEAGUE_MAP: Record<LeagueId, string> = {
  pl: "eng.1",
  laliga: "esp.1",
  bundesliga: "ger.1",
  seriea: "ita.1",
  ligue1: "fra.1",
  ucl: "uefa.champions",
};

function matchesSelectedClub(
  clubName: string,
  selected: ClubCatalogItem[]
): boolean {
  if (selected.length === 0) return false;
  const hay = clubName.toLowerCase();
  return selected.some((c) => {
    if (hay.includes(c.name.toLowerCase())) return true;
    return c.keywords.some((kw) => hay.includes(kw.toLowerCase()));
  });
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function parseEspnStandings(
  data: any,
  selected: ClubCatalogItem[]
): LeagueTableRow[] {
  const entries =
    data?.children?.[0]?.standings?.entries || data?.standings?.entries || [];

  if (!Array.isArray(entries) || entries.length === 0) return [];

  const rows: LeagueTableRow[] = entries.map((entry: any, idx: number) => {
    const stats: any[] = Array.isArray(entry.stats) ? entry.stats : [];
    const getStat = (names: string[]): number => {
      for (const n of names) {
        const found = stats.find(
          (s) =>
            s?.name?.toLowerCase() === n.toLowerCase() ||
            s?.abbreviation?.toLowerCase() === n.toLowerCase()
        );
        if (found && found.value !== undefined) return Number(found.value) || 0;
      }
      return 0;
    };

    const clubName =
      entry?.team?.displayName || entry?.team?.name || `Club ${idx + 1}`;
    const logo: string | undefined =
      entry?.team?.logos?.[0]?.href ||
      (entry?.team?.id
        ? `https://a.espncdn.com/i/teamlogos/soccer/500/${entry.team.id}.png`
        : undefined);
    const pos = getStat(["rank", "RK"]) || idx + 1;
    const p = getStat(["gamesPlayed", "GP"]);
    const w = getStat(["wins", "W"]);
    const d = getStat(["ties", "draws", "D"]);
    const l = getStat(["losses", "L"]);
    const gd = getStat(["pointDifferential", "GD"]);
    const pts = getStat(["points", "P"]);

    return {
      pos,
      club: clubName,
      logo,
      p,
      w,
      d,
      l,
      gd,
      pts,
      fav: matchesSelectedClub(clubName, selected),
    };
  });

  rows.sort((a, b) => a.pos - b.pos);
  return rows.slice(0, 14);
}

export async function GET(request: NextRequest) {
  const raw = (request.nextUrl.searchParams.get("league") || "pl").toLowerCase();
  const leagueId: LeagueId =
    raw in FALLBACK_LEAGUES ? (raw as LeagueId) : "pl";
  const clubsParam = request.nextUrl.searchParams.get("clubs") || "";
  const selectedClubs = clubsParam
    .split(",")
    .map((id) => getClubCatalogItem(id.trim().toLowerCase()))
    .filter((x): x is ClubCatalogItem => Boolean(x));

  const fallback = FALLBACK_LEAGUES[leagueId];
  const espnCode = ESPN_LEAGUE_MAP[leagueId];

  try {
    const res = await fetchWithTimeout(
      `https://site.api.espn.com/apis/v2/sports/soccer/${espnCode}/standings`,
      { timeoutMs: 5500 }
    );
    if (!res.ok) throw new Error(`ESPN HTTP ${res.status}`);
    const json = await res.json();
    const liveTable = parseEspnStandings(json, selectedClubs);

    if (liveTable.length < 6) {
      throw new Error("Incomplete standings from ESPN");
    }

    const leader = liveTable[0];
    const bestGd = [...liveTable].sort((a, b) => b.gd - a.gd)[0];
    const favRow = liveTable.find((r) => r.fav);

    const liveDataset: LeagueDataset = {
      ...fallback,
      meta: `Live standings synced via ESPN API · ${new Date().toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })}`,
      table: liveTable,
      scorers: fallback.scorers.map((s) => ({
        ...s,
        fav:
          selectedClubs.length > 0
            ? matchesSelectedClub(s.club, selectedClubs)
            : s.fav,
      })),
      metrics: [
        {
          label: "Current Leaders",
          value: `${leader.club} (${leader.pts} pts in ${leader.p}P)`,
        },
        {
          label: "Best Goal Difference",
          value: `${bestGd.club} (${bestGd.gd > 0 ? `+${bestGd.gd}` : bestGd.gd})`,
        },
        favRow
          ? {
              label: `${favRow.club} Status`,
              value: `#${favRow.pos} · ${favRow.pts} pts (${favRow.w}W-${favRow.d}D-${favRow.l}L)`,
            }
          : fallback.metrics[2],
        fallback.metrics[3] || {
          label: "Feed Source",
          value: "Live ESPN Standings JSON",
        },
      ],
    };

    const payload: LeaguesApiResponse = {
      sourceMode: "live",
      updatedAt: new Date().toISOString(),
      league: liveDataset,
    };
    return NextResponse.json(payload);
  } catch {
    const adjustedFallback: LeagueDataset =
      selectedClubs.length > 0
        ? {
            ...fallback,
            table: fallback.table.map((row) => ({
              ...row,
              fav: matchesSelectedClub(row.club, selectedClubs),
            })),
            scorers: fallback.scorers.map((s) => ({
              ...s,
              fav: matchesSelectedClub(s.club, selectedClubs),
            })),
          }
        : fallback;

    const payload: LeaguesApiResponse = {
      sourceMode: "snapshot",
      updatedAt: SNAPSHOT_UPDATED_AT,
      league: adjustedFallback,
    };
    return NextResponse.json(payload);
  }
}
