"use client";

import { useMemo, useState } from "react";
import { getClubCrestByName } from "@/lib/catalog";
import {
  FALLBACK_MY_CLUB_STATS,
  VS_FOOTBALL_PLAYERS,
} from "@/lib/fallbackData";
import type {
  F1ApiResponse,
  LeagueDataset,
  LeagueId,
} from "@/lib/types";
import { ClubCrest } from "./ClubCrest";

interface StatsCornerTabProps {
  activeLeagueId: LeagueId;
  leagueData: LeagueDataset;
  leagueLoading: boolean;
  onSelectLeague: (id: LeagueId) => void;
  f1: F1ApiResponse;
  clubs: import("@/lib/types").MyClubProfile[];
  favoriteF1Drivers: string[];
}

const COMPETITION_TABS: Array<{ id: LeagueId | "f1stats"; label: string }> = [
  { id: "pl", label: "Premier League" },
  { id: "laliga", label: "La Liga" },
  { id: "bundesliga", label: "Bundesliga" },
  { id: "seriea", label: "Serie A" },
  { id: "ligue1", label: "Ligue 1" },
  { id: "ucl", label: "Champions League" },
  { id: "f1stats", label: "Formula 1 Stats" },
];

export function StatsCornerTab({
  activeLeagueId,
  leagueData,
  leagueLoading,
  onSelectLeague,
  f1,
  clubs,
  favoriteF1Drivers,
}: StatsCornerTabProps) {
  const [selectedPill, setSelectedPill] = useState<LeagueId | "f1stats">(
    activeLeagueId
  );
  const [sortBy, setSortBy] = useState<"pos" | "ppg" | "gd" | "w">("pos");

  // Versus Lab state
  const [vsMode, setVsMode] = useState<"football" | "f1">("football");
  const [vsFootA, setVsFootA] = useState(VS_FOOTBALL_PLAYERS[0].id);
  const [vsFootB, setVsFootB] = useState(VS_FOOTBALL_PLAYERS[3].id);
  const [vsF1A, setVsF1A] = useState(
    favoriteF1Drivers[0] || f1.drivers[0]?.code || "ANT"
  );
  const [vsF1B, setVsF1B] = useState(
    favoriteF1Drivers[1] || f1.drivers[1]?.code || "VER"
  );

  const sortedTable = useMemo(() => {
    const rows = [...leagueData.table];
    if (sortBy === "ppg") {
      rows.sort((a, b) => b.pts / Math.max(1, b.p) - a.pts / Math.max(1, a.p));
    } else if (sortBy === "gd") {
      rows.sort((a, b) => b.gd - a.gd || b.pts - a.pts);
    } else if (sortBy === "w") {
      rows.sort((a, b) => b.w - a.w || b.pts - a.pts);
    } else {
      rows.sort((a, b) => a.pos - b.pos);
    }
    return rows;
  }, [leagueData.table, sortBy]);

  const gdLeaders = useMemo(
    () => [...leagueData.table].sort((a, b) => b.gd - a.gd).slice(0, 6),
    [leagueData.table]
  );

  const leaderRow = leagueData.table[0];
  const bestGdRow = gdLeaders[0];
  const topScorer = leagueData.scorers[0];
  const myClubRow = leagueData.table.find((r) => r.fav);

  const vsRows = useMemo(() => {
    if (vsMode === "football") {
      const a =
        VS_FOOTBALL_PLAYERS.find((p) => p.id === vsFootA) ||
        VS_FOOTBALL_PLAYERS[0];
      const b =
        VS_FOOTBALL_PLAYERS.find((p) => p.id === vsFootB) ||
        VS_FOOTBALL_PLAYERS[1];
      return {
        labelA: `${a.name} (${a.club})`,
        labelB: `${b.name} (${b.club})`,
        colorA: a.color,
        colorB: b.color,
        metrics: [
          { label: "Goals", a: a.goals, b: b.goals },
          { label: "Assists", a: a.assists, b: b.assists },
          { label: "G + A", a: a.goals + a.assists, b: b.goals + b.assists },
          { label: "Goals / Match", a: a.gpg, b: b.gpg, isFloat: true },
        ],
      };
    }

    const dA = f1.drivers.find((d) => d.code === vsF1A) || f1.drivers[0];
    const dB = f1.drivers.find((d) => d.code === vsF1B) || f1.drivers[1];
    const rounds = Math.max(1, f1.event.totalRounds || 23);
    return {
      labelA: `${dA.driver} (${dA.team})`,
      labelB: `${dB.driver} (${dB.team})`,
      colorA: dA.color,
      colorB: dB.color,
      metrics: [
        { label: "Total Points", a: dA.pts, b: dB.pts },
        { label: "Grand Prix Wins", a: dA.wins, b: dB.wins },
        { label: "Podiums", a: dA.podiums, b: dB.podiums },
        {
          label: "Pts / Round",
          a: Number((dA.pts / rounds).toFixed(2)),
          b: Number((dB.pts / rounds).toFixed(2)),
          isFloat: true,
        },
      ],
    };
  }, [vsMode, vsFootA, vsFootB, vsF1A, vsF1B, f1.drivers, f1.event.totalRounds]);

  function handleSelectPill(id: LeagueId | "f1stats") {
    setSelectedPill(id);
    if (id !== "f1stats") {
      onSelectLeague(id);
    }
  }

  return (
    <div className="panel-stack">
      <div className="section-header">
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <h2 className="section-title">Stats Corner</h2>
            <span className="badge badge-info">2026–27 &amp; F1 {f1.event.season}</span>
          </div>
          <p className="section-sub">
            Head-to-head Versus Lab, My Clubs analytics, live sortable Top 5 + UCL tables, Golden Boot charts, and F1 telemetry.
          </p>
        </div>
      </div>

      {/* Head-to-Head Versus Lab */}
      <div className="surface-card card-pad" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            flexWrap: "wrap",
            paddingBottom: 10,
            borderBottom: "1px solid var(--border-soft)",
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 900 }}>
              Head-to-Head Versus Lab
            </h3>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: "var(--fg-muted)" }}>
              Compare any two European football stars or Formula 1 drivers side-by-side.
            </p>
          </div>
          <div style={{ display: "inline-flex", gap: 6 }}>
            <button
              type="button"
              className={`btn btn-sm ${vsMode === "football" ? "btn-accent" : ""}`}
              onClick={() => setVsMode("football")}
            >
              Football Stars
            </button>
            <button
              type="button"
              className={`btn btn-sm ${vsMode === "f1" ? "btn-accent" : ""}`}
              onClick={() => setVsMode("f1")}
            >
              F1 Drivers
            </button>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr auto 1fr",
            gap: 10,
            alignItems: "center",
          }}
        >
          {vsMode === "football" ? (
            <>
              <select
                className="select-control"
                aria-label="Select first football player"
                value={vsFootA}
                onChange={(e) => setVsFootA(e.target.value)}
              >
                {VS_FOOTBALL_PLAYERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.club}
                  </option>
                ))}
              </select>
              <span className="mono" style={{ fontSize: 12, fontWeight: 900, color: "var(--fg-muted)" }}>
                VS
              </span>
              <select
                className="select-control"
                aria-label="Select second football player"
                value={vsFootB}
                onChange={(e) => setVsFootB(e.target.value)}
              >
                {VS_FOOTBALL_PLAYERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.club}
                  </option>
                ))}
              </select>
            </>
          ) : (
            <>
              <select
                className="select-control"
                aria-label="Select first F1 driver"
                value={vsF1A}
                onChange={(e) => setVsF1A(e.target.value)}
              >
                {f1.drivers.slice(0, 12).map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.driver} · {d.team}
                  </option>
                ))}
              </select>
              <span className="mono" style={{ fontSize: 12, fontWeight: 900, color: "var(--fg-muted)" }}>
                VS
              </span>
              <select
                className="select-control"
                aria-label="Select second F1 driver"
                value={vsF1B}
                onChange={(e) => setVsF1B(e.target.value)}
              >
                {f1.drivers.slice(0, 12).map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.driver} · {d.team}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {vsRows.metrics.map((m) => {
            const total = Math.max(0.01, m.a + m.b);
            const pctA = Math.round((m.a / total) * 100);
            const pctB = 100 - pctA;
            return (
              <div key={m.label}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontSize: 12,
                    marginBottom: 4,
                  }}
                >
                  <strong className="mono tabular">
                    {m.isFloat ? m.a.toFixed(2) : m.a}
                  </strong>
                  <span style={{ color: "var(--fg-muted)", fontWeight: 700 }}>
                    {m.label}
                  </span>
                  <strong className="mono tabular">
                    {m.isFloat ? m.b.toFixed(2) : m.b}
                  </strong>
                </div>
                <div
                  style={{
                    display: "flex",
                    height: 9,
                    borderRadius: 999,
                    overflow: "hidden",
                    background: "var(--surface-alt)",
                    gap: 2,
                  }}
                >
                  <div style={{ width: `${pctA}%`, background: vsRows.colorA }} />
                  <div style={{ width: `${pctB}%`, background: vsRows.colorB }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* My Clubs Season Comparison Strip */}
      <div>
        <div
          style={{
            fontSize: 11.5,
            fontWeight: 800,
            textTransform: "uppercase",
            letterSpacing: "0.04em",
            color: "var(--fg-muted)",
            marginBottom: 8,
          }}
        >
          My Clubs — 2026–27 Season Comparison
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: 14,
          }}
        >
          {(clubs.length > 0
            ? clubs.map((club) => {
                const known = FALLBACK_MY_CLUB_STATS.find(
                  (x) => x.id === club.id
                );
                const wins = club.form.filter((r) => r === "W").length;
                const formWinPct =
                  club.form.length > 0
                    ? Math.round((wins / club.form.length) * 100)
                    : 50;
                return {
                  id: club.id,
                  name: club.name,
                  pos: club.standing,
                  accent: club.accent,
                  winPct: known ? known.winPct : formWinPct,
                  ppg: known ? known.ppg : club.short,
                  gd: known ? known.gd : club.form.join("-") || "Live",
                  leader: known ? known.leader : club.topScorer,
                };
              })
            : FALLBACK_MY_CLUB_STATS
          ).map((c) => (
            <div
              key={c.id}
              className="surface-card card-pad"
              style={{ borderLeft: `4px solid ${c.accent}` }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <strong style={{ fontSize: 14.5 }}>{c.name}</strong>
                <span className="badge badge-neutral mono">
                  {c.ppg.includes(".") ? `${c.ppg} PPG` : c.ppg}
                </span>
              </div>
              <div style={{ fontSize: 12, color: "var(--fg-muted)", marginTop: 3 }}>
                {c.pos}
              </div>
              <div style={{ marginTop: 10 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 11.5,
                    marginBottom: 4,
                  }}
                >
                  <span>Win Form</span>
                  <strong className="mono tabular">
                    {c.winPct}% · {c.gd}
                  </strong>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${c.winPct}%`, background: c.accent }}
                  />
                </div>
              </div>
              <div style={{ fontSize: 11.5, color: "var(--fg-muted)", marginTop: 8 }}>
                {c.leader}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Competition Selector Pills */}
      <div className="pill-row">
        {COMPETITION_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`pill-btn ${selectedPill === tab.id ? "active" : ""}`}
            onClick={() => handleSelectPill(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {selectedPill !== "f1stats" ? (
        <div className="panel-stack">
          {/* 4 KPI Summary Cards */}
          <div className="grid-4">
            <div className="surface-card card-pad">
              <div style={{ fontSize: 11.5, color: "var(--fg-muted)" }}>League Leader</div>
              <div style={{ fontSize: 16, fontWeight: 900, marginTop: 3 }}>
                {leaderRow?.club || "—"}
              </div>
              <div className="mono tabular" style={{ fontSize: 12, color: "var(--success)", fontWeight: 700, marginTop: 2 }}>
                {leaderRow ? `${leaderRow.pts} pts (${leaderRow.p}P)` : ""}
              </div>
            </div>

            <div className="surface-card card-pad">
              <div style={{ fontSize: 11.5, color: "var(--fg-muted)" }}>Golden Boot Leader</div>
              <div style={{ fontSize: 16, fontWeight: 900, marginTop: 3 }}>
                {topScorer?.player || "—"}
              </div>
              <div style={{ fontSize: 12, color: "var(--fg-muted)", marginTop: 2 }}>
                {topScorer ? `${topScorer.val} (${topScorer.club})` : ""}
              </div>
            </div>

            <div className="surface-card card-pad">
              <div style={{ fontSize: 11.5, color: "var(--fg-muted)" }}>Best Goal Diff</div>
              <div style={{ fontSize: 16, fontWeight: 900, marginTop: 3 }}>
                {bestGdRow?.club || "—"}
              </div>
              <div className="mono tabular" style={{ fontSize: 12, color: "var(--info)", fontWeight: 700, marginTop: 2 }}>
                {bestGdRow ? (bestGdRow.gd > 0 ? `+${bestGdRow.gd}` : bestGdRow.gd) : ""}
              </div>
            </div>

            <div className="surface-card card-pad">
              <div style={{ fontSize: 11.5, color: "var(--fg-muted)" }}>
                {myClubRow ? "My Club Tracker" : "Sync Status"}
              </div>
              <div style={{ fontSize: 16, fontWeight: 900, marginTop: 3 }}>
                {myClubRow ? myClubRow.club : leagueLoading ? "Syncing..." : "Verified"}
              </div>
              <div className="mono tabular" style={{ fontSize: 12, color: "var(--fg-muted)", marginTop: 2 }}>
                {myClubRow
                  ? `#${myClubRow.pos} · ${myClubRow.pts} pts · ${(myClubRow.pts / Math.max(1, myClubRow.p)).toFixed(2)} PPG`
                  : `${leagueData.table.length} clubs tracked`}
              </div>
            </div>
          </div>

          <div className="stats-split">
            {/* Sortable League Standings Table */}
            <div className="surface-card" style={{ overflow: "hidden" }}>
              <div
                style={{
                  padding: "14px 18px",
                  borderBottom: "1px solid var(--border)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 900 }}>
                    {leagueData.name} {leagueLoading ? "(Syncing…)" : ""}
                  </h3>
                  <div style={{ fontSize: 12, color: "var(--fg-muted)", marginTop: 2 }}>
                    {leagueData.meta}
                  </div>
                </div>

                <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}>
                  <span style={{ color: "var(--fg-muted)" }}>Sort:</span>
                  <select
                    className="select-control"
                    value={sortBy}
                    onChange={(e) =>
                      setSortBy(e.target.value as "pos" | "ppg" | "gd" | "w")
                    }
                  >
                    <option value="pos">Position (Pts)</option>
                    <option value="ppg">Points / Game (PPG)</option>
                    <option value="gd">Goal Difference</option>
                    <option value="w">Most Wins</option>
                  </select>
                </label>
              </div>

              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Club</th>
                      <th style={{ textAlign: "center" }}>P</th>
                      <th style={{ textAlign: "center" }}>W</th>
                      <th style={{ textAlign: "center" }}>D</th>
                      <th style={{ textAlign: "center" }}>L</th>
                      <th style={{ textAlign: "center" }}>GD</th>
                      <th style={{ textAlign: "center" }}>PPG</th>
                      <th style={{ textAlign: "right" }}>Pts</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedTable.map((row) => {
                      const ppg = (row.pts / Math.max(1, row.p)).toFixed(2);
                      const cutClass =
                        row.pos <= leagueData.uclCut
                          ? "cut-ucl"
                          : row.pos <= leagueData.uelCut
                            ? "cut-uel"
                            : "";
                      return (
                        <tr
                          key={`${row.pos}-${row.club}`}
                          className={`${row.fav ? "row-fav" : ""} ${cutClass}`}
                        >
                          <td className="mono tabular" style={{ fontWeight: 800 }}>
                            {row.pos}
                          </td>
                          <td>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <ClubCrest
                                src={row.logo || getClubCrestByName(row.club)}
                                name={row.club}
                                size={22}
                              />
                              <strong style={{ fontWeight: row.fav ? 900 : 700 }}>
                                {row.club}
                              </strong>
                              {row.fav && (
                                <span className="badge badge-info">MY CLUB</span>
                              )}
                            </div>
                          </td>
                          <td className="tabular" style={{ textAlign: "center" }}>{row.p}</td>
                          <td className="tabular" style={{ textAlign: "center" }}>{row.w}</td>
                          <td className="tabular" style={{ textAlign: "center" }}>{row.d}</td>
                          <td className="tabular" style={{ textAlign: "center" }}>{row.l}</td>
                          <td className="mono tabular" style={{ textAlign: "center" }}>
                            {row.gd > 0 ? `+${row.gd}` : row.gd}
                          </td>
                          <td className="mono tabular" style={{ textAlign: "center", color: "var(--fg-muted)" }}>
                            {ppg}
                          </td>
                          <td className="mono tabular" style={{ textAlign: "right", fontWeight: 900 }}>
                            {row.pts}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div
                style={{
                  padding: "10px 18px",
                  background: "var(--surface-alt)",
                  borderTop: "1px solid var(--border)",
                  fontSize: 11.5,
                  color: "var(--fg-muted)",
                }}
              >
                {leagueData.legend}
              </div>
            </div>

            {/* Right Column: Scorers, GD Bars, Key Metrics */}
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="surface-card card-pad">
                <h3 style={{ margin: "0 0 12px", fontSize: 14.5, fontWeight: 900 }}>
                  Top Scorers (Golden Boot)
                </h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {leagueData.scorers.map((s) => {
                    const maxVal = Math.max(1, leagueData.scorers[0]?.val || 1);
                    const pct = Math.round((s.val / maxVal) * 100);
                    return (
                      <div key={`${s.player}-${s.club}`}>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            fontSize: 12.5,
                            marginBottom: 4,
                          }}
                        >
                          <span>
                            <strong>{s.player}</strong>{" "}
                            <span style={{ color: "var(--fg-muted)", fontSize: 11.5 }}>
                              · {s.club}
                            </span>
                          </span>
                          <strong className="mono tabular">{s.val}</strong>
                        </div>
                        <div className="bar-track">
                          <div
                            className="bar-fill"
                            style={{
                              width: `${pct}%`,
                              background: s.fav ? "var(--accent)" : "var(--info)",
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="surface-card card-pad">
                <h3 style={{ margin: "0 0 12px", fontSize: 14.5, fontWeight: 900 }}>
                  Goal Difference Leaders
                </h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                  {gdLeaders.map((r) => {
                    const maxGd = Math.max(1, gdLeaders[0]?.gd || 1);
                    const pct = Math.max(8, Math.round((Math.max(0, r.gd) / maxGd) * 100));
                    return (
                      <div key={r.club}>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            fontSize: 12,
                            marginBottom: 3,
                          }}
                        >
                          <span style={{ fontWeight: r.fav ? 800 : 600 }}>{r.club}</span>
                          <strong className="mono tabular">
                            {r.gd > 0 ? `+${r.gd}` : r.gd}
                          </strong>
                        </div>
                        <div className="bar-track">
                          <div
                            className="bar-fill"
                            style={{
                              width: `${pct}%`,
                              background: r.fav ? "var(--accent)" : "var(--success)",
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="surface-card card-pad">
                <h3 style={{ margin: "0 0 10px", fontSize: 14.5, fontWeight: 900 }}>
                  Key League Metrics
                </h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {leagueData.metrics.map((m) => (
                    <div
                      key={m.label}
                      style={{
                        padding: "8px 10px",
                        borderRadius: 9,
                        background: "var(--surface-alt)",
                        fontSize: 12,
                      }}
                    >
                      <div style={{ fontSize: 11, color: "var(--fg-muted)" }}>
                        {m.label}
                      </div>
                      <div style={{ fontWeight: 800, marginTop: 2 }}>{m.value}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Formula 1 Telemetry & Teammate H2H View */
        <div className="panel-stack">
          <div className="grid-4">
            <div className="surface-card card-pad">
              <div style={{ fontSize: 11.5, color: "var(--fg-muted)" }}>World Champion</div>
              <div style={{ fontSize: 16, fontWeight: 900, marginTop: 3 }}>
                {f1.drivers[0]?.driver}
              </div>
              <div className="mono tabular" style={{ fontSize: 12, color: "var(--success)", fontWeight: 700, marginTop: 2 }}>
                {f1.drivers[0]?.pts} pts · {f1.drivers[0]?.wins} Wins
              </div>
            </div>
            <div className="surface-card card-pad">
              <div style={{ fontSize: 11.5, color: "var(--fg-muted)" }}>Latest GP Winner</div>
              <div style={{ fontSize: 16, fontWeight: 900, marginTop: 3 }}>
                {f1.classification[0]?.driver}
              </div>
              <div style={{ fontSize: 12, color: "var(--fg-muted)", marginTop: 2 }}>
                {f1.event.raceName}
              </div>
            </div>
            <div className="surface-card card-pad">
              <div style={{ fontSize: 11.5, color: "var(--fg-muted)" }}>Leader Pts / Round</div>
              <div className="mono tabular" style={{ fontSize: 16, fontWeight: 900, marginTop: 3 }}>
                {((f1.drivers[0]?.pts || 0) / Math.max(1, f1.event.totalRounds)).toFixed(2)} pts/GP
              </div>
              <div style={{ fontSize: 12, color: "var(--fg-muted)", marginTop: 2 }}>
                Across {f1.event.totalRounds} rounds
              </div>
            </div>
            <div className="surface-card card-pad">
              <div style={{ fontSize: 11.5, color: "var(--fg-muted)" }}>Constructors&apos; P1</div>
              <div style={{ fontSize: 16, fontWeight: 900, marginTop: 3 }}>
                {f1.constructors[0]?.team}
              </div>
              <div className="mono tabular" style={{ fontSize: 12, color: "var(--info)", fontWeight: 700, marginTop: 2 }}>
                {f1.constructors[0]?.pts} pts
              </div>
            </div>
          </div>

          <div className="grid-2">
            <div className="surface-card card-pad">
              <h3 style={{ margin: "0 0 12px", fontSize: 15, fontWeight: 900 }}>
                Teammate Points Split (Head-to-Head)
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {f1.teammateH2h.map((t) => {
                  const sum = Math.max(1, t.p1 + t.p2);
                  const pct1 = Math.round((t.p1 / sum) * 100);
                  const pct2 = 100 - pct1;
                  return (
                    <div key={t.team}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: 12,
                          marginBottom: 4,
                        }}
                      >
                        <strong>
                          {t.d1} ({t.p1})
                        </strong>
                        <span style={{ color: "var(--fg-muted)", fontWeight: 700 }}>
                          {t.team}
                        </span>
                        <strong>
                          {t.d2} ({t.p2})
                        </strong>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          height: 10,
                          borderRadius: 999,
                          overflow: "hidden",
                          background: "var(--surface-alt)",
                          gap: 2,
                        }}
                      >
                        <div style={{ width: `${pct1}%`, background: t.color }} />
                        <div
                          style={{
                            width: `${pct2}%`,
                            background: t.color,
                            opacity: 0.42,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="surface-card card-pad">
              <h3 style={{ margin: "0 0 12px", fontSize: 15, fontWeight: 900 }}>
                Driver Scoring Rate (Pts / Round)
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {f1.drivers.slice(0, 8).map((d) => {
                  const rate = d.pts / Math.max(1, f1.event.totalRounds);
                  const maxRate =
                    (f1.drivers[0]?.pts || 1) / Math.max(1, f1.event.totalRounds);
                  const pct = Math.round((rate / maxRate) * 100);
                  return (
                    <div key={d.code}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: 12,
                          marginBottom: 3,
                        }}
                      >
                        <span>
                          <strong>{d.driver}</strong>{" "}
                          <span style={{ color: "var(--fg-muted)" }}>· {d.team}</span>
                        </span>
                        <strong className="mono tabular">{rate.toFixed(2)} pts/GP</strong>
                      </div>
                      <div className="bar-track">
                        <div
                          className="bar-fill"
                          style={{ width: `${pct}%`, background: d.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
