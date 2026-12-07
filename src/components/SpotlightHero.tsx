"use client";

import type { F1ApiResponse, MainTabId, MyClubProfile } from "@/lib/types";
import { ClubCrest } from "./ClubCrest";

interface SpotlightHeroProps {
  f1: F1ApiResponse;
  clubs: MyClubProfile[];
  favoriteF1Teams: string[];
  favoriteF1Drivers: string[];
  onNavigateTab: (tab: MainTabId) => void;
  onOpenTopStory: () => void;
  onJumpToClub: (clubId: string) => void;
}

export function SpotlightHero({
  f1,
  clubs,
  favoriteF1Teams,
  favoriteF1Drivers,
  onNavigateTab,
  onOpenTopStory,
  onJumpToClub,
}: SpotlightHeroProps) {
  const { event, classification } = f1;
  const isCompleted = event.status === "completed";
  const topThree = classification.slice(0, 3);

  const favDriverObj =
    f1.drivers.find((d) => favoriteF1Drivers.includes(d.code)) || f1.drivers[0];
  const favTeamObj =
    f1.constructors.find((c) => favoriteF1Teams.includes(c.team)) ||
    f1.constructors[0];

  return (
    <section className="media-hero" aria-label="Race and Matchday Spotlight">
      <div className="hero-top-accent" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/hero-f1-night.jpg"
        alt="Formula 1 night race under floodlights"
        className="media-hero-bg"
      />
      <div className="media-hero-scrim" />

      <div className="media-hero-inner">
        <div className="hero-grid">
          <div>
            <div className="hero-kicker">
              <span className={`badge ${isCompleted ? "badge-win" : "badge-info"}`}>
                {isCompleted ? "OFFICIAL RESULT" : "NEXT GRAND PRIX"}
              </span>
              <span className="badge badge-overlay mono">
                {event.season} · {event.round}
              </span>
              <span
                className="tabular"
                style={{
                  fontSize: 12,
                  color: "rgba(241,245,249,0.78)",
                  fontWeight: 600,
                }}
              >
                {event.dateLabel}
              </span>
            </div>

            <h2 className="hero-headline">{event.headline}</h2>
            <p className="hero-desc">{event.subline}</p>

            <div className="hero-actions">
              <button
                type="button"
                className="btn btn-accent"
                onClick={onOpenTopStory}
              >
                Read Full Report In-App
              </button>
              <button
                type="button"
                className="btn btn-glass"
                onClick={() => onNavigateTab("f1")}
              >
                F1 Pit Wall &amp; Simulator
              </button>
              <button
                type="button"
                className="btn btn-glass"
                onClick={() => onNavigateTab("leagues")}
              >
                League Tables &amp; Stats
              </button>
            </div>
          </div>

          {/* Frosted Glass Circuit & Podium Telemetry Box */}
          <div className="circuit-glass-box">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 8,
              }}
            >
              <div>
                <div style={{ fontSize: 13, fontWeight: 800 }}>
                  {event.raceName}
                </div>
                <div style={{ fontSize: 11, color: "rgba(226,232,240,0.72)" }}>
                  {event.circuit}
                </div>
              </div>
              <span className="badge badge-overlay mono">
                {f1.sourceMode === "live" ? "LIVE F1 API" : "FINAL 2026"}
              </span>
            </div>

            <svg
              viewBox="0 0 260 110"
              width="100%"
              height="88"
              role="img"
              aria-label="Formula 1 circuit trace"
              style={{ display: "block", marginBottom: 8 }}
            >
              <path
                d="M 28 84 L 96 84 C 110 84 114 68 128 66 L 164 64 C 176 62 178 46 196 44 L 228 42 C 242 42 246 24 230 22 L 138 22 C 122 22 118 42 104 42 L 42 42 C 22 42 16 62 28 84 Z"
                fill="none"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                className="circuit-trace"
                d="M 28 84 L 96 84 C 110 84 114 68 128 66 L 164 64 C 176 62 178 46 196 44 L 228 42 C 242 42 246 24 230 22 L 138 22 C 122 22 118 42 104 42 L 42 42 C 22 42 16 62 28 84 Z"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="28" cy="84" r="4.5" fill="var(--accent)" />
              <circle cx="230" cy="22" r="3.5" fill="#ffffff" />
            </svg>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: 6,
              }}
            >
              {topThree.map((row) => (
                <div
                  key={row.code}
                  style={{
                    background: "rgba(8, 11, 18, 0.72)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderTop: `3px solid ${row.color}`,
                    borderRadius: 9,
                    padding: "6px 8px",
                  }}
                >
                  <div
                    className="mono"
                    style={{
                      fontSize: 10,
                      color: "rgba(226,232,240,0.7)",
                      fontWeight: 700,
                    }}
                  >
                    P{row.pos} · {row.code}
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {row.driver.split(" ").pop()}
                  </div>
                  <div
                    className="mono tabular"
                    style={{ fontSize: 10.5, color: "rgba(226,232,240,0.72)" }}
                  >
                    {row.time}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Club Crest & Favorite F1 Dock */}
        <div className="quick-clubs-dock">
          {clubs.map((club) => {
            const nextMatch = club.upcoming[0];
            const lastMatch = club.recent[0];
            return (
              <button
                key={club.id}
                type="button"
                className="quick-club-btn"
                style={{ "--club-accent": club.accent } as React.CSSProperties}
                onClick={() => onJumpToClub(club.id)}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                  <ClubCrest
                    src={club.logo}
                    name={club.name}
                    short={club.short}
                    accent={club.accent}
                    size={28}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 6,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 12.5,
                          fontWeight: 800,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {club.name}
                      </span>
                      {club.form.length > 0 && (
                        <span className="form-dots" title={`Form: ${club.form.join("-")}`}>
                          {club.form.map((r, i) => (
                            <span
                              key={i}
                              className={`form-dot ${r.toLowerCase()}`}
                            />
                          ))}
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: "rgba(226,232,240,0.72)",
                        marginTop: 2,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {nextMatch
                        ? `Next: ${nextMatch.opp} · ${nextMatch.date}`
                        : lastMatch
                          ? `Last: ${lastMatch.score} vs ${lastMatch.opp}`
                          : club.standing}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}

          <button
            type="button"
            className="quick-club-btn"
            style={
              {
                "--club-accent": favDriverObj?.color || "#0D9488",
              } as React.CSSProperties
            }
            onClick={() => onNavigateTab("f1")}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
              <span
                className="mono"
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  background: favDriverObj?.color || "#0D9488",
                  color: "#090C14",
                  display: "grid",
                  placeItems: "center",
                  fontSize: 11,
                  fontWeight: 900,
                  flexShrink: 0,
                }}
              >
                #{favDriverObj?.num ?? 1}
              </span>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 6,
                  }}
                >
                  <span style={{ fontSize: 12.5, fontWeight: 800 }}>
                    {favDriverObj?.driver ?? "Kimi Antonelli"}
                  </span>
                  <span className="badge badge-overlay mono">
                    P{favDriverObj?.pos ?? 1}
                  </span>
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: "rgba(226,232,240,0.72)",
                    marginTop: 2,
                  }}
                >
                  {favDriverObj?.pts ?? 0} WDC · {favTeamObj?.team ?? "Mercedes"} (
                  {favTeamObj?.pts ?? 0})
                </div>
              </div>
            </div>
          </button>
        </div>
      </div>
    </section>
  );
}
