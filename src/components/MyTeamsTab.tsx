"use client";

import { useMemo, useState } from "react";
import { PREDICTOR_MATCHES } from "@/lib/fallbackData";
import type {
  F1ApiResponse,
  MyClubProfile,
  PredictorMatch,
} from "@/lib/types";
import { ClubCrest } from "./ClubCrest";

interface MyTeamsTabProps {
  clubs: MyClubProfile[];
  f1: F1ApiResponse;
  favoriteF1Teams: string[];
  favoriteF1Drivers: string[];
  predictions: Record<string, string>;
  onSelectPrediction: (matchId: string, pick: string) => void;
  highlightedClubId?: string | null;
}

export function MyTeamsTab({
  clubs,
  f1,
  favoriteF1Teams,
  favoriteF1Drivers,
  predictions,
  onSelectPrediction,
  highlightedClubId,
}: MyTeamsTabProps) {
  const [filter, setFilter] = useState<string>(highlightedClubId || "all");

  const activeFilter =
    filter === "all" || filter === "f1" || clubs.some((c) => c.id === filter)
      ? filter
      : "all";

  const visibleClubs =
    activeFilter === "all"
      ? clubs
      : activeFilter === "f1"
        ? []
        : clubs.filter((c) => c.id === activeFilter);

  const showF1 = activeFilter === "all" || activeFilter === "f1";

  // Build Matchday Predictor cards dynamically from user's chosen clubs' next fixtures
  const dynamicPredictorMatches: PredictorMatch[] = useMemo(() => {
    const built: PredictorMatch[] = [];
    for (const club of clubs) {
      const next = club.upcoming[0];
      if (!next) continue;
      const oppClean = next.opp.replace(/\s*\([HA]\)\s*$/, "").trim();
      built.push({
        id: `pred-${club.id}-${next.date}`,
        tag: `${next.comp} · ${next.date}`,
        title: `${club.short} vs ${oppClean}`,
        options: [`${club.short} Win`, "Draw", `${oppClean} Win`],
      });
    }
    return built.length > 0 ? built.slice(0, 4) : PREDICTOR_MATCHES;
  }, [clubs]);

  return (
    <div className="panel-stack">
      <div className="section-header">
        <div>
          <h2 className="section-title">My Teams &amp; Formula 1 Tracker</h2>
          <p className="section-sub">
            Live fixtures, recent results, and form for your{" "}
            {clubs.length > 0
              ? clubs.map((c) => c.name).join(", ")
              : "selected clubs"}{" "}
            plus Formula 1.
          </p>
        </div>

        <div className="pill-row">
          <button
            type="button"
            className={`pill-btn ${activeFilter === "all" ? "active" : ""}`}
            onClick={() => setFilter("all")}
          >
            All My Teams
          </button>
          <button
            type="button"
            className={`pill-btn ${activeFilter === "f1" ? "active" : ""}`}
            onClick={() => setFilter("f1")}
          >
            Formula 1
          </button>
          {clubs.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`pill-btn ${activeFilter === c.id ? "active" : ""}`}
              onClick={() => setFilter(c.id)}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {/* Dynamic Matchday Predictor */}
      <div className="surface-card card-pad">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            marginBottom: 12,
            flexWrap: "wrap",
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 900 }}>
              Matchday Predictor
            </h3>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: "var(--fg-muted)" }}>
              Lock in your calls for your supported clubs&apos; upcoming matches (saved to your account).
            </p>
          </div>
          <span className="badge badge-info mono">
            {
              dynamicPredictorMatches.filter((m) => Boolean(predictions[m.id]))
                .length
            }
            /{dynamicPredictorMatches.length} Locked
          </span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: 12,
          }}
        >
          {dynamicPredictorMatches.map((m) => {
            const pick = predictions[m.id];
            return (
              <div
                key={m.id}
                style={{
                  background: "var(--surface-alt)",
                  border: "1px solid var(--border-soft)",
                  borderRadius: 12,
                  padding: 12,
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700, color: "var(--fg-muted)" }}>
                  {m.tag}
                </div>
                <div style={{ fontSize: 13.5, fontWeight: 800 }}>{m.title}</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                  {m.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      className={`btn btn-sm ${pick === opt ? "btn-accent" : ""}`}
                      style={{ justifyContent: "space-between" }}
                      onClick={() => onSelectPrediction(m.id, opt)}
                    >
                      <span>{opt}</span>
                      {pick === opt && <span>✓</span>}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Formula 1 Official Race Classification & Recent Results */}
      {showF1 && (
        <div className="surface-card card-pad">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              flexWrap: "wrap",
              paddingBottom: 12,
              borderBottom: "1px solid var(--border-soft)",
              marginBottom: 14,
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>
                  Formula 1 — {f1.event.raceName}
                </h3>
                <span
                  className={`badge ${
                    f1.event.status === "completed" ? "badge-win" : "badge-info"
                  }`}
                >
                  {f1.event.status === "completed" ? "OFFICIAL RESULT" : "UPCOMING"}
                </span>
              </div>
              <p style={{ margin: "3px 0 0", fontSize: 12, color: "var(--fg-muted)" }}>
                {f1.event.circuit} · {f1.event.dateLabel}
                {f1.event.fastestLap ? ` · Fastest Lap: ${f1.event.fastestLap}` : ""}
              </p>
            </div>
            {f1.event.nextRaceName && (
              <span className="badge badge-neutral">
                Next: {f1.event.nextRaceName} ({f1.event.nextRaceDate})
              </span>
            )}
          </div>

          <div className="grid-2">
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
                Top 10 Classification
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {f1.classification.slice(0, 10).map((r) => {
                  const isMyDriver = favoriteF1Drivers.includes(r.code);
                  const isMyTeam = favoriteF1Teams.some((t) =>
                    r.team.toLowerCase().includes(t.toLowerCase())
                  );
                  return (
                    <div
                      key={`${r.pos}-${r.code}`}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                        padding: "7px 10px",
                        borderRadius: 9,
                        background:
                          isMyDriver || isMyTeam
                            ? "var(--accent-soft)"
                            : "var(--surface-alt)",
                        borderLeft: `3px solid ${r.color}`,
                        fontSize: 12.5,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                        <span className="mono tabular" style={{ fontWeight: 800, width: 22 }}>
                          P{r.pos}
                        </span>
                        <span style={{ fontWeight: 700 }}>{r.driver}</span>
                        <span style={{ fontSize: 11, color: "var(--fg-muted)" }}>
                          {r.team}
                        </span>
                        {isMyDriver && (
                          <span className="badge badge-win">MY DRIVER</span>
                        )}
                        {!isMyDriver && isMyTeam && (
                          <span className="badge badge-info">MY TEAM</span>
                        )}
                      </div>
                      <span className="mono tabular" style={{ fontSize: 11.5, fontWeight: 700 }}>
                        {r.time}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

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
                Recent Grand Prix Results
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {f1.recentRaces.map((race) => (
                  <div
                    key={`${race.round}-${race.gp}`}
                    style={{
                      padding: "11px 13px",
                      borderRadius: 11,
                      background: "var(--surface-alt)",
                      border: "1px solid var(--border-soft)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                      }}
                    >
                      <strong style={{ fontSize: 13 }}>{race.gp}</strong>
                      <span className="mono" style={{ fontSize: 11, color: "var(--fg-muted)" }}>
                        {race.round} · {race.date}
                      </span>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 6,
                        marginTop: 6,
                      }}
                    >
                      {race.podium.map((p) => (
                        <span key={p} className="badge badge-neutral">
                          {p}
                        </span>
                      ))}
                    </div>
                    <div
                      style={{
                        fontSize: 11.5,
                        color: "var(--fg-muted)",
                        marginTop: 6,
                      }}
                    >
                      {race.note}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dynamic Football Club Cards (1 to 5 supported clubs) */}
      {visibleClubs.length > 0 && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              visibleClubs.length === 1
                ? "minmax(0, 1fr)"
                : "repeat(auto-fit, minmax(310px, 1fr))",
            gap: 16,
          }}
        >
          {visibleClubs.map((club) => (
            <div
              key={club.id}
              className="surface-card card-pad"
              style={{
                borderTop: `4px solid ${club.accent}`,
                display: "flex",
                flexDirection: "column",
                gap: 14,
              }}
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <ClubCrest
                      src={club.logo}
                      name={club.name}
                      short={club.short}
                      accent={club.accent}
                      size={32}
                    />
                    <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 900 }}>
                      {club.name}
                    </h3>
                  </div>
                  <div style={{ display: "flex", gap: 4 }}>
                    {club.form.map((f, idx) => (
                      <span
                        key={`${club.id}-f-${idx}`}
                        className={`badge ${
                          f === "W"
                            ? "badge-win"
                            : f === "D"
                              ? "badge-draw"
                              : "badge-loss"
                        }`}
                      >
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
                <div style={{ fontSize: 12, color: "var(--fg-muted)", marginTop: 4 }}>
                  {club.standing}
                </div>
                <div style={{ fontSize: 11.5, fontWeight: 600, marginTop: 3 }}>
                  {club.topScorer}
                </div>
              </div>

              <div>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                    color: "var(--fg-muted)",
                    marginBottom: 6,
                  }}
                >
                  Recent Results
                </div>
                {club.recent.length === 0 ? (
                  <div style={{ fontSize: 12, color: "var(--fg-muted)" }}>
                    Syncing recent results…
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {club.recent.map((m, idx) => (
                      <div
                        key={`${club.id}-r-${idx}`}
                        style={{
                          padding: "8px 10px",
                          borderRadius: 9,
                          background: "var(--surface-alt)",
                          fontSize: 12,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 6,
                          }}
                        >
                          <span style={{ fontWeight: 700 }}>{m.opp}</span>
                          <span
                            className={`badge tabular ${
                              m.res === "W"
                                ? "badge-win"
                                : m.res === "D"
                                  ? "badge-draw"
                                  : "badge-loss"
                            }`}
                          >
                            {m.score}
                          </span>
                        </div>
                        <div
                          style={{
                            fontSize: 11,
                            color: "var(--fg-muted)",
                            marginTop: 2,
                          }}
                        >
                          {m.comp} · {m.date} · {m.detail}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                    color: "var(--fg-muted)",
                    marginBottom: 6,
                  }}
                >
                  Upcoming Fixtures
                </div>
                {club.upcoming.length === 0 ? (
                  <div style={{ fontSize: 12, color: "var(--fg-muted)" }}>
                    Syncing upcoming fixtures…
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {club.upcoming.map((u, idx) => (
                      <div
                        key={`${club.id}-u-${idx}`}
                        style={{
                          padding: "8px 10px",
                          borderRadius: 9,
                          border: "1px solid var(--border-soft)",
                          fontSize: 12,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 6,
                          }}
                        >
                          <strong style={{ fontSize: 12.5 }}>{u.opp}</strong>
                          <span className="badge badge-info">{u.comp}</span>
                        </div>
                        <div
                          className="tabular"
                          style={{
                            fontSize: 11,
                            color: "var(--fg-muted)",
                            marginTop: 2,
                          }}
                        >
                          {u.date} · {u.time} · {u.venue}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
