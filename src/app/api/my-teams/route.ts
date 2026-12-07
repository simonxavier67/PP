import { NextRequest, NextResponse } from "next/server";
import {
  CLUB_CATALOG,
  getClubCatalogItem,
  getClubCrestUrl,
  MAX_CLUBS,
} from "@/lib/catalog";
import { FALLBACK_MY_CLUBS, SNAPSHOT_UPDATED_AT } from "@/lib/fallbackData";
import { fetchWithTimeout } from "@/lib/rss";
import type {
  ClubCatalogItem,
  ClubRecentMatch,
  ClubUpcomingMatch,
  MyClubProfile,
  MyTeamsApiResponse,
} from "@/lib/types";

function buildBaseClubProfile(item: ClubCatalogItem): MyClubProfile {
  const known = FALLBACK_MY_CLUBS.find((c) => c.id === item.id);
  const logo = getClubCrestUrl(item.espnTeamId);
  if (known) {
    return { ...known, logo, leagueLabel: item.leagueLabel };
  }
  return {
    id: item.id,
    name: item.name,
    short: item.short,
    accent: item.accent,
    logo,
    leagueLabel: item.leagueLabel,
    manager: item.leagueLabel,
    standing: `${item.leagueLabel} · Live Sync`,
    topScorer: "Tracking live fixtures & results",
    form: [],
    recent: [],
    upcoming: [],
  };
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function parseClubSchedule(
  base: MyClubProfile,
  scheduleJson: any,
  teamId: string
): MyClubProfile | null {
  const events: any[] = Array.isArray(scheduleJson?.events)
    ? scheduleJson.events
    : [];
  if (events.length === 0) return null;

  const completed: Array<{ ts: number; match: ClubRecentMatch }> = [];
  const upcoming: Array<{ ts: number; match: ClubUpcomingMatch }> = [];

  for (const ev of events) {
    const comp = ev?.competitions?.[0];
    if (!comp || !Array.isArray(comp.competitors)) continue;

    const myTeam = comp.competitors.find(
      (c: any) => String(c?.team?.id) === String(teamId)
    );
    const opponent = comp.competitors.find(
      (c: any) => String(c?.team?.id) !== String(teamId)
    );
    if (!myTeam || !opponent) continue;

    const isHome = myTeam.homeAway === "home";
    const oppName = `${opponent.team?.shortDisplayName || opponent.team?.displayName || "Opponent"} (${isHome ? "H" : "A"})`;
    const oppLogo: string | undefined =
      opponent.team?.logos?.[0]?.href ||
      opponent.team?.logo ||
      getClubCrestUrl(opponent.team?.id);
    const evDate = new Date(ev.date);
    const ts = evDate.getTime();
    const leagueLabel =
      ev?.league?.abbreviation ||
      ev?.seasonType?.abbreviation ||
      base.leagueLabel ||
      base.short;

    const state = comp?.status?.type?.state;
    const isCompleted =
      Boolean(comp?.status?.type?.completed) || state === "post";

    if (isCompleted) {
      const myScore = Number(myTeam?.score?.value ?? myTeam?.score ?? 0);
      const oppScore = Number(opponent?.score?.value ?? opponent?.score ?? 0);
      const res: "W" | "D" | "L" =
        myScore > oppScore ? "W" : myScore < oppScore ? "L" : "D";

      completed.push({
        ts,
        match: {
          res,
          date: evDate.toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
          }),
          comp: leagueLabel,
          opp: oppName,
          oppLogo,
          score: `${myScore} – ${oppScore}`,
          detail: comp?.status?.type?.shortDetail || "Full Time",
        },
      });
    } else if (Number.isFinite(ts) && ts >= Date.now() - 3 * 60 * 60 * 1000) {
      upcoming.push({
        ts,
        match: {
          date: evDate.toLocaleDateString("en-GB", {
            weekday: "short",
            day: "numeric",
            month: "short",
          }),
          time:
            evDate.toLocaleTimeString("en-GB", {
              hour: "2-digit",
              minute: "2-digit",
              timeZone: "UTC",
            }) + " GMT",
          comp: leagueLabel,
          opp: oppName,
          oppLogo,
          venue: comp?.venue?.fullName || (isHome ? "Home" : "Away"),
        },
      });
    }
  }

  completed.sort((a, b) => b.ts - a.ts);
  upcoming.sort((a, b) => a.ts - b.ts);

  const recentMatches = completed.slice(0, 3).map((x) => x.match);
  const upcomingMatches = upcoming.slice(0, 4).map((x) => x.match);
  const form = completed
    .slice(0, 4)
    .reverse()
    .map((x) => x.match.res);

  if (recentMatches.length === 0 && upcomingMatches.length === 0) return null;

  const standingSummary =
    scheduleJson?.team?.standingSummary || base.standing;

  return {
    ...base,
    standing: standingSummary,
    form: form.length > 0 ? form : base.form,
    recent: recentMatches.length > 0 ? recentMatches : base.recent,
    upcoming: upcomingMatches.length > 0 ? upcomingMatches : base.upcoming,
  };
}

export async function GET(request: NextRequest) {
  const clubsParam = request.nextUrl.searchParams.get("clubs") || "";
  const requestedIds = clubsParam
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, MAX_CLUBS);

  const resolvedCatalog: ClubCatalogItem[] =
    requestedIds.length > 0
      ? requestedIds
          .map((id) => getClubCatalogItem(id))
          .filter((x): x is ClubCatalogItem => Boolean(x))
      : ["lfc", "fcb", "bayern"]
          .map((id) => getClubCatalogItem(id))
          .filter((x): x is ClubCatalogItem => Boolean(x));

  const targetClubs =
    resolvedCatalog.length > 0 ? resolvedCatalog : CLUB_CATALOG.slice(0, 3);

  let liveCount = 0;

  const settled = await Promise.allSettled(
    targetClubs.map(async (item) => {
      const base = buildBaseClubProfile(item);
      const baseUrl = `https://site.api.espn.com/apis/site/v2/sports/soccer/${item.espnLeague}/teams/${item.espnTeamId}/schedule`;
      const [pastRes, upcomingRes] = await Promise.allSettled([
        fetchWithTimeout(baseUrl, { timeoutMs: 5500 }),
        fetchWithTimeout(`${baseUrl}?fixture=true`, { timeoutMs: 5500 }),
      ]);

      const pastJson =
        pastRes.status === "fulfilled" && pastRes.value.ok
          ? await pastRes.value.json()
          : null;
      const upcomingJson =
        upcomingRes.status === "fulfilled" && upcomingRes.value.ok
          ? await upcomingRes.value.json()
          : null;

      if (!pastJson && !upcomingJson) {
        throw new Error("ESPN schedule unavailable");
      }

      const merged = {
        team: pastJson?.team || upcomingJson?.team,
        events: [
          ...(Array.isArray(pastJson?.events) ? pastJson.events : []),
          ...(Array.isArray(upcomingJson?.events) ? upcomingJson.events : []),
        ],
      };

      const parsed = parseClubSchedule(base, merged, item.espnTeamId);
      if (!parsed) throw new Error("Empty schedule");
      return parsed;
    })
  );

  const clubs: MyClubProfile[] = targetClubs.map((item, i) => {
    const res = settled[i];
    if (res.status === "fulfilled") {
      liveCount++;
      return res.value;
    }
    return buildBaseClubProfile(item);
  });

  const payload: MyTeamsApiResponse = {
    sourceMode:
      liveCount === targetClubs.length
        ? "live"
        : liveCount > 0
          ? "hybrid"
          : "snapshot",
    updatedAt:
      liveCount > 0 ? new Date().toISOString() : SNAPSHOT_UPDATED_AT,
    clubs,
  };

  return NextResponse.json(payload);
}
