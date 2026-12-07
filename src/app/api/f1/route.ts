import { NextResponse } from "next/server";
import {
  F1_TEAM_COLORS,
  FALLBACK_F1_CLASSIFICATION,
  FALLBACK_F1_CONSTRUCTORS,
  FALLBACK_F1_DRIVERS,
  FALLBACK_F1_EVENT,
  FALLBACK_F1_RECENT_RACES,
  FALLBACK_F1_TEAMMATE_H2H,
  SNAPSHOT_UPDATED_AT,
} from "@/lib/fallbackData";
import { fetchWithTimeout } from "@/lib/rss";
import type {
  F1ApiResponse,
  F1ConstructorStanding,
  F1DriverStanding,
  F1EventStatus,
  F1RaceResultRow,
  F1TeammateSplit,
} from "@/lib/types";

function teamColor(name: string): string {
  for (const [key, val] of Object.entries(F1_TEAM_COLORS)) {
    if (name.toLowerCase().includes(key.toLowerCase())) return val;
  }
  return "#64748B";
}

function buildTeammateSplits(drivers: F1DriverStanding[]): F1TeammateSplit[] {
  const byTeam = new Map<string, F1DriverStanding[]>();
  for (const d of drivers) {
    const arr = byTeam.get(d.team) || [];
    arr.push(d);
    byTeam.set(d.team, arr);
  }
  const splits: F1TeammateSplit[] = [];
  for (const [team, list] of byTeam.entries()) {
    if (list.length >= 2) {
      const sorted = [...list].sort((a, b) => b.pts - a.pts);
      if (sorted[0].pts + sorted[1].pts > 0) {
        splits.push({
          team,
          color: sorted[0].color,
          d1: sorted[0].driver,
          p1: sorted[0].pts,
          d2: sorted[1].driver,
          p2: sorted[1].pts,
        });
      }
    }
  }
  return splits
    .sort((a, b) => b.p1 + b.p2 - (a.p1 + a.p2))
    .slice(0, 6);
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function GET() {
  try {
    const [wdcRes, wccRes, lastRes, nextRes] = await Promise.allSettled([
      fetchWithTimeout(
        "https://api.jolpi.ca/ergast/f1/current/driverStandings.json",
        { timeoutMs: 4500 }
      ),
      fetchWithTimeout(
        "https://api.jolpi.ca/ergast/f1/current/constructorStandings.json",
        { timeoutMs: 4500 }
      ),
      fetchWithTimeout(
        "https://api.jolpi.ca/ergast/f1/current/last/results.json",
        { timeoutMs: 4500 }
      ),
      fetchWithTimeout("https://api.jolpi.ca/ergast/f1/current/next.json", {
        timeoutMs: 4500,
      }),
    ]);

    const wdcJson =
      wdcRes.status === "fulfilled" && wdcRes.value.ok
        ? await wdcRes.value.json()
        : null;
    const wccJson =
      wccRes.status === "fulfilled" && wccRes.value.ok
        ? await wccRes.value.json()
        : null;
    const lastJson =
      lastRes.status === "fulfilled" && lastRes.value.ok
        ? await lastRes.value.json()
        : null;
    const nextJson =
      nextRes.status === "fulfilled" && nextRes.value.ok
        ? await nextRes.value.json()
        : null;

    const driverLists =
      wdcJson?.MRData?.StandingsTable?.StandingsLists?.[0]?.DriverStandings;
    const constructorLists =
      wccJson?.MRData?.StandingsTable?.StandingsLists?.[0]
        ?.ConstructorStandings;
    const lastRace = lastJson?.MRData?.RaceTable?.Races?.[0];
    const nextRace = nextJson?.MRData?.RaceTable?.Races?.[0];

    if (!Array.isArray(driverLists) || driverLists.length === 0) {
      throw new Error("Jolpica F1 driver standings unavailable");
    }

    const drivers: F1DriverStanding[] = driverLists.map((row: any) => {
      const teamName = row.Constructors?.[0]?.name || "Unknown";
      const pos = Number(row.position) || 0;
      return {
        pos,
        num: Number(row.Driver?.permanentNumber) || 0,
        driver: `${row.Driver?.givenName || ""} ${row.Driver?.familyName || ""}`.trim(),
        code:
          row.Driver?.code ||
          (row.Driver?.familyName || "DRV").slice(0, 3).toUpperCase(),
        nat: (row.Driver?.nationality || "").slice(0, 3).toUpperCase(),
        team: teamName,
        color: teamColor(teamName),
        pts: Number(row.points) || 0,
        wins: Number(row.wins) || 0,
        podiums: Number(row.wins) || 0,
        badge: pos === 1 ? "LEADER" : undefined,
      };
    });

    const constructors: F1ConstructorStanding[] = Array.isArray(constructorLists)
      ? constructorLists.map((row: any) => {
          const teamName = row.Constructor?.name || "Unknown";
          const teamDrivers = drivers
            .filter((d) => d.team === teamName)
            .map((d) => d.driver.split(" ").pop())
            .join(" · ");
          const pos = Number(row.position) || 0;
          return {
            pos,
            team: teamName,
            drivers: teamDrivers || "Active Lineup",
            color: teamColor(teamName),
            pts: Number(row.points) || 0,
            badge: pos === 1 ? "LEADERS" : undefined,
          };
        })
      : FALLBACK_F1_CONSTRUCTORS;

    const classification: F1RaceResultRow[] = Array.isArray(lastRace?.Results)
      ? lastRace.Results.slice(0, 10).map((r: any) => {
          const teamName = r.Constructor?.name || "Unknown";
          return {
            pos: Number(r.position) || 0,
            driver: `${r.Driver?.givenName || ""} ${r.Driver?.familyName || ""}`.trim(),
            code:
              r.Driver?.code ||
              (r.Driver?.familyName || "DRV").slice(0, 3).toUpperCase(),
            team: teamName,
            color: teamColor(teamName),
            time: r.Time?.time || r.status || `P${r.position}`,
          };
        })
      : FALLBACK_F1_CLASSIFICATION;

    // Dynamically determine whether the latest event is completed or an upcoming GP is next
    const now = Date.now();
    const nextRaceMs = nextRace?.date
      ? new Date(`${nextRace.date}T${nextRace.time || "14:00:00Z"}`).getTime()
      : NaN;
    const lastRaceMs = lastRace?.date
      ? new Date(`${lastRace.date}T${lastRace.time || "14:00:00Z"}`).getTime()
      : NaN;

    const isLastRecent =
      Number.isFinite(lastRaceMs) && now - lastRaceMs <= 72 * 60 * 60 * 1000;
    const hasUpcoming = Number.isFinite(nextRaceMs) && nextRaceMs > now;

    const winnerRow = classification[0];
    const p2Row = classification[1];
    const p3Row = classification[2];

    let event: F1EventStatus;
    if (isLastRecent || !hasUpcoming) {
      const raceDateLabel = lastRace?.date
        ? new Date(`${lastRace.date}T12:00:00Z`).toLocaleDateString("en-GB", {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric",
          })
        : "Completed";

      event = {
        status: "completed",
        season: lastRace?.season || String(new Date().getFullYear()),
        round: `R${lastRace?.round || "23"}`,
        totalRounds: Number(lastRace?.round) || 23,
        raceName: lastRace?.raceName || FALLBACK_F1_EVENT.raceName,
        circuit: lastRace?.Circuit?.circuitName || FALLBACK_F1_EVENT.circuit,
        dateLabel: `Completed · ${raceDateLabel}`,
        headline: winnerRow
          ? `${winnerRow.driver} Wins ${lastRace?.raceName || "Latest Grand Prix"}`
          : FALLBACK_F1_EVENT.headline,
        subline:
          winnerRow && p2Row && p3Row
            ? `${winnerRow.driver} (${winnerRow.team}) took victory in ${winnerRow.time} ahead of ${p2Row.driver} (${p2Row.time}) and ${p3Row.driver} (${p3Row.time}).`
            : FALLBACK_F1_EVENT.subline,
        winner: winnerRow ? `${winnerRow.driver} (${winnerRow.team})` : undefined,
        winnerTime: winnerRow?.time,
        nextRaceName: nextRace?.raceName,
        nextRaceDate: nextRace?.date,
      };
    } else {
      const nextDateLabel = new Date(nextRaceMs).toLocaleDateString("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      });
      event = {
        status: "upcoming",
        season: nextRace.season || String(new Date().getFullYear()),
        round: `R${nextRace.round}`,
        totalRounds: 24,
        raceName: nextRace.raceName,
        circuit: nextRace.Circuit?.circuitName || "Formula 1 Circuit",
        dateLabel: `Upcoming · ${nextDateLabel}`,
        headline: `Next Up: ${nextRace.raceName} at ${nextRace.Circuit?.circuitName || "Circuit"}`,
        subline: winnerRow
          ? `Latest result: ${winnerRow.driver} won the ${lastRace?.raceName || "previous GP"}. Live standings updated from Jolpica/Ergast F1 API.`
          : "Live F1 championship standings synced from Jolpica/Ergast F1 API.",
        winner: winnerRow ? `${winnerRow.driver} (${winnerRow.team})` : undefined,
        nextRaceName: nextRace.raceName,
        nextRaceDate: nextDateLabel,
      };
    }

    const recentRaces = lastRace
      ? [
          {
            gp: lastRace.raceName,
            round: `R${lastRace.round}`,
            date: lastRace.date,
            podium: classification
              .slice(0, 3)
              .map((r) => `${r.pos}. ${r.driver} (${r.code})`),
            note: `Live result synced from Jolpica/Ergast F1 API · ${lastRace.Circuit?.circuitName || ""}`,
          },
          ...FALLBACK_F1_RECENT_RACES.filter(
            (r) => r.gp.toLowerCase() !== String(lastRace.raceName).toLowerCase()
          ).slice(0, 3),
        ]
      : FALLBACK_F1_RECENT_RACES;

    const payload: F1ApiResponse = {
      sourceMode: "live",
      updatedAt: new Date().toISOString(),
      event,
      classification,
      recentRaces,
      drivers,
      constructors,
      teammateH2h: buildTeammateSplits(drivers),
    };

    return NextResponse.json(payload);
  } catch {
    const payload: F1ApiResponse = {
      sourceMode: "snapshot",
      updatedAt: SNAPSHOT_UPDATED_AT,
      event: FALLBACK_F1_EVENT,
      classification: FALLBACK_F1_CLASSIFICATION,
      recentRaces: FALLBACK_F1_RECENT_RACES,
      drivers: FALLBACK_F1_DRIVERS,
      constructors: FALLBACK_F1_CONSTRUCTORS,
      teammateH2h: FALLBACK_F1_TEAMMATE_H2H,
    };
    return NextResponse.json(payload);
  }
}
