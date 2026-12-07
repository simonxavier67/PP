"use client";

import { useMemo, useState } from "react";
import {
  CLUB_CATALOG,
  F1_DRIVERS_CATALOG,
  F1_TEAMS_CATALOG,
  getClubCatalogItem,
  getClubCrestUrl,
  MAX_CLUBS,
  MAX_F1_DRIVERS,
  MAX_F1_TEAMS,
} from "@/lib/catalog";
import type { AuthUser, LeagueId } from "@/lib/types";
import { BrandMark } from "./BrandMark";
import { ClubCrest } from "./ClubCrest";

export interface OnboardingSelection {
  clubIds: string[];
  f1TeamNames: string[];
  f1DriverCodes: string[];
}

interface WelcomeOnboardingProps {
  initialSelection: OnboardingSelection;
  user: AuthUser | null;
  isEditing: boolean;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onOpenGoogleAuth: (pendingSelection?: OnboardingSelection) => void;
  onComplete: (selection: OnboardingSelection) => void;
  onCancelEdit?: () => void;
}

const LEAGUE_FILTERS: Array<{ id: "all" | Exclude<LeagueId, "ucl">; label: string }> = [
  { id: "all", label: "All Top 5 Leagues" },
  { id: "pl", label: "Premier League" },
  { id: "laliga", label: "La Liga" },
  { id: "bundesliga", label: "Bundesliga" },
  { id: "seriea", label: "Serie A" },
  { id: "ligue1", label: "Ligue 1" },
];

export function WelcomeOnboarding({
  initialSelection,
  user,
  isEditing,
  theme,
  onToggleTheme,
  onOpenGoogleAuth,
  onComplete,
  onCancelEdit,
}: WelcomeOnboardingProps) {
  const [clubIds, setClubIds] = useState<string[]>(initialSelection.clubIds);
  const [f1TeamNames, setF1TeamNames] = useState<string[]>(
    initialSelection.f1TeamNames
  );
  const [f1DriverCodes, setF1DriverCodes] = useState<string[]>(
    initialSelection.f1DriverCodes
  );

  const [leagueFilter, setLeagueFilter] = useState<
    "all" | Exclude<LeagueId, "ucl">
  >("all");
  const [clubSearch, setClubSearch] = useState("");
  const [driverSearch, setDriverSearch] = useState("");
  const [limitNotice, setLimitNotice] = useState<string>("");

  const filteredClubs = useMemo(() => {
    const q = clubSearch.trim().toLowerCase();
    return CLUB_CATALOG.filter((c) => {
      if (leagueFilter !== "all" && c.leagueId !== leagueFilter) return false;
      if (q) {
        const hay = `${c.name} ${c.short} ${c.leagueLabel} ${c.keywords.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [leagueFilter, clubSearch]);

  const filteredDrivers = useMemo(() => {
    const q = driverSearch.trim().toLowerCase();
    if (!q) return F1_DRIVERS_CATALOG;
    return F1_DRIVERS_CATALOG.filter((d) =>
      `${d.name} ${d.code} ${d.team} ${d.nat} #${d.num}`
        .toLowerCase()
        .includes(q)
    );
  }, [driverSearch]);

  function toggleClub(id: string) {
    setLimitNotice("");
    setClubIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX_CLUBS) {
        setLimitNotice(
          `You can follow up to ${MAX_CLUBS} football clubs. Deselect one to pick another.`
        );
        return prev;
      }
      return [...prev, id];
    });
  }

  function toggleF1Team(name: string) {
    setLimitNotice("");
    setF1TeamNames((prev) => {
      if (prev.includes(name)) return prev.filter((x) => x !== name);
      if (prev.length >= MAX_F1_TEAMS) {
        setLimitNotice(
          `You can follow up to ${MAX_F1_TEAMS} Formula 1 teams. Deselect one to swap.`
        );
        return prev;
      }
      return [...prev, name];
    });
  }

  function toggleF1Driver(code: string) {
    setLimitNotice("");
    setF1DriverCodes((prev) => {
      if (prev.includes(code)) return prev.filter((x) => x !== code);
      if (prev.length >= MAX_F1_DRIVERS) {
        setLimitNotice(
          `You can follow up to ${MAX_F1_DRIVERS} Formula 1 drivers. Deselect one to swap.`
        );
        return prev;
      }
      return [...prev, code];
    });
  }

  const totalPicked = clubIds.length + f1TeamNames.length + f1DriverCodes.length;
  const currentSelection: OnboardingSelection = {
    clubIds,
    f1TeamNames,
    f1DriverCodes,
  };

  return (
    <div className="welcome-shell">
      {/* Top Bar */}
      <header className="top-header">
        <div className="app-container">
          <div className="header-bar">
            <div className="brand-group">
              <BrandMark />
              <div>
                <h1 className="brand-title">Paddock &amp; Pitch</h1>
                <div className="brand-sub">
                  <span>Personalized Anti-Doomscroll Sports Desk</span>
                </div>
              </div>
            </div>

            <div className="header-controls">
              <button
                type="button"
                className="btn btn-sm"
                onClick={onToggleTheme}
              >
                {theme === "dark" ? "☀ Light" : "☾ Dark"}
              </button>

              {isEditing && onCancelEdit ? (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={onCancelEdit}
                >
                  ← Back to Desk
                </button>
              ) : user ? (
                <span className="badge badge-win">
                  Signed in: {user.name.split(" ")[0]}
                </span>
              ) : (
                <button
                  type="button"
                  className="btn btn-sm btn-accent"
                  onClick={() => onOpenGoogleAuth(undefined)}
                >
                  Returning User? Sign in with Google
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="app-container welcome-main">
        {/* Cinematic Photo Welcome Hero */}
        <section className="media-hero">
          <div className="hero-top-accent" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/hero-football-stadium.jpg"
            alt="Floodlit European football stadium at night"
            className="media-hero-bg"
          />
          <div className="media-hero-scrim" />

          <div className="media-hero-inner">
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: 18,
                flexWrap: "wrap",
              }}
            >
              <div style={{ maxWidth: 680 }}>
                <div className="hero-kicker">
                  <span className="badge badge-info">
                    {isEditing
                      ? "CUSTOMIZE YOUR DESK"
                      : "WELCOME TO PADDOCK & PITCH"}
                  </span>
                  <span className="badge badge-overlay">
                    Top 5 European Leagues · UCL · All of Formula 1
                  </span>
                </div>
                <h2 className="hero-headline" style={{ fontSize: 42 }}>
                  {isEditing
                    ? "Update Your Clubs, F1 Teams & Drivers"
                    : "Your Broadcast Sports Desk — Zero Doomscrolling"}
                </h2>
                <p className="hero-desc" style={{ marginBottom: 0 }}>
                  Pick up to <strong>{MAX_CLUBS} European football clubs</strong>
                  , <strong>{MAX_F1_TEAMS} Formula 1 teams</strong>, and{" "}
                  <strong>{MAX_F1_DRIVERS} F1 drivers</strong>. Every matchday
                  fixture, live table highlight, F1 Pit Wall row, Fabrizio Romano
                  transfer alert, and photo briefing adapts to your picks. Sign
                  in with Google once and we&apos;ll remember everything forever.
                </p>
              </div>

              {!user && !isEditing && (
                <div
                  className="circuit-glass-box"
                  style={{
                    maxWidth: 295,
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 800 }}>
                    Already saved your teams?
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      color: "rgba(226,232,240,0.78)",
                    }}
                  >
                    Log in with Google to instantly restore your saved clubs, F1
                    teams, and drivers without re-entering.
                  </div>
                  <button
                    type="button"
                    className="btn btn-accent btn-sm"
                    onClick={() => onOpenGoogleAuth(undefined)}
                  >
                    Continue with Google
                  </button>
                </div>
              )}
            </div>

            {/* Live Selection Chips Summary */}
            <div className="selection-tray">
              <div className="selection-counters">
                <span
                  className={`badge ${
                    clubIds.length > 0 ? "badge-win" : "badge-overlay"
                  } mono`}
                >
                  Clubs: {clubIds.length}/{MAX_CLUBS}
                </span>
                <span
                  className={`badge ${
                    f1TeamNames.length > 0 ? "badge-info" : "badge-overlay"
                  } mono`}
                >
                  F1 Teams: {f1TeamNames.length}/{MAX_F1_TEAMS}
                </span>
                <span
                  className={`badge ${
                    f1DriverCodes.length > 0 ? "badge-draw" : "badge-overlay"
                  } mono`}
                >
                  F1 Drivers: {f1DriverCodes.length}/{MAX_F1_DRIVERS}
                </span>
              </div>

              {totalPicked > 0 && (
                <div className="selection-chips">
                  {clubIds.map((id) => {
                    const club = getClubCatalogItem(id);
                    if (!club) return null;
                    return (
                      <button
                        key={`chip-c-${id}`}
                        type="button"
                        className="selected-chip"
                        style={{ borderLeft: `3px solid ${club.accent}` }}
                        onClick={() => toggleClub(id)}
                        title="Click to remove"
                      >
                        <ClubCrest
                          src={getClubCrestUrl(club.espnTeamId)}
                          name={club.name}
                          short={club.short}
                          accent={club.accent}
                          size={18}
                        />
                        <span>{club.name}</span>
                        <span aria-hidden="true">×</span>
                      </button>
                    );
                  })}
                  {f1TeamNames.map((name) => {
                    const t = F1_TEAMS_CATALOG.find((x) => x.name === name);
                    return (
                      <button
                        key={`chip-t-${name}`}
                        type="button"
                        className="selected-chip"
                        style={{
                          borderLeft: `3px solid ${t?.color || "#0D9488"}`,
                        }}
                        onClick={() => toggleF1Team(name)}
                        title="Click to remove"
                      >
                        <span>{name}</span>
                        <span aria-hidden="true">×</span>
                      </button>
                    );
                  })}
                  {f1DriverCodes.map((code) => {
                    const d = F1_DRIVERS_CATALOG.find((x) => x.code === code);
                    if (!d) return null;
                    return (
                      <button
                        key={`chip-d-${code}`}
                        type="button"
                        className="selected-chip"
                        style={{ borderLeft: `3px solid ${d.color}` }}
                        onClick={() => toggleF1Driver(code)}
                        title="Click to remove"
                      >
                        <span>
                          #{d.num} {d.name}
                        </span>
                        <span aria-hidden="true">×</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {limitNotice && (
                <div
                  role="status"
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#FBBF24",
                  }}
                >
                  {limitNotice}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* STEP 1: FOOTBALL CLUBS (MAX 5) */}
        <section
          className="surface-card card-pad"
          style={{ display: "flex", flexDirection: "column", gap: 14 }}
        >
          <div className="section-header">
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span className="badge badge-info mono">STEP 1</span>
                <h3 className="section-title" style={{ fontSize: 24 }}>
                  Choose Your Football Clubs
                </h3>
              </div>
              <p className="section-sub">
                Select up to {MAX_CLUBS} clubs across Europe&apos;s Top 5 leagues for live fixtures, results, table highlights, and transfer alerts.
              </p>
            </div>
            <span
              className={`badge mono ${
                clubIds.length >= MAX_CLUBS ? "badge-draw" : "badge-neutral"
              }`}
            >
              {clubIds.length} / {MAX_CLUBS} Selected
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            <div className="pill-row">
              {LEAGUE_FILTERS.map((lf) => (
                <button
                  key={lf.id}
                  type="button"
                  className={`pill-btn ${leagueFilter === lf.id ? "active" : ""}`}
                  onClick={() => setLeagueFilter(lf.id)}
                >
                  {lf.label}
                </button>
              ))}
            </div>
            <input
              type="search"
              className="input-control"
              style={{ width: 240, maxWidth: "100%" }}
              placeholder="Search club (e.g. Arsenal, Milan)…"
              value={clubSearch}
              onChange={(e) => setClubSearch(e.target.value)}
            />
          </div>

          <div className="picker-grid">
            {filteredClubs.map((club) => {
              const selected = clubIds.includes(club.id);
              const maxedOut = !selected && clubIds.length >= MAX_CLUBS;
              return (
                <button
                  key={club.id}
                  type="button"
                  className={`pick-card ${selected ? "selected" : ""} ${
                    maxedOut ? "maxed" : ""
                  }`}
                  style={{ "--pick-color": club.accent } as React.CSSProperties}
                  onClick={() => toggleClub(club.id)}
                  aria-pressed={selected}
                >
                  <div className="pick-card-top">
                    <ClubCrest
                      src={getClubCrestUrl(club.espnTeamId)}
                      name={club.name}
                      short={club.short}
                      accent={club.accent}
                      size={30}
                    />
                    <span className="pick-check">{selected ? "✓" : "+"}</span>
                  </div>
                  <div className="pick-name">{club.name}</div>
                  <div className="pick-sub">
                    {club.leagueLabel} · {club.short}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* STEP 2: FORMULA 1 TEAMS (MAX 3) */}
        <section className="surface-card card-pad" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="section-header">
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span className="badge badge-info mono">STEP 2</span>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 900 }}>
                  Choose Your Formula 1 Teams
                </h3>
              </div>
              <p className="section-sub">
                Select up to {MAX_F1_TEAMS} F1 constructors to pin across the Pit Wall standings, briefing feed, and teammate analytics.
              </p>
            </div>
            <span
              className={`badge mono ${
                f1TeamNames.length >= MAX_F1_TEAMS ? "badge-draw" : "badge-neutral"
              }`}
            >
              {f1TeamNames.length} / {MAX_F1_TEAMS} Selected
            </span>
          </div>

          <div className="picker-grid">
            {F1_TEAMS_CATALOG.map((team) => {
              const selected = f1TeamNames.includes(team.name);
              const maxedOut = !selected && f1TeamNames.length >= MAX_F1_TEAMS;
              return (
                <button
                  key={team.name}
                  type="button"
                  className={`pick-card ${selected ? "selected" : ""} ${
                    maxedOut ? "maxed" : ""
                  }`}
                  style={{ "--pick-color": team.color } as React.CSSProperties}
                  onClick={() => toggleF1Team(team.name)}
                  aria-pressed={selected}
                >
                  <div className="pick-card-top">
                    <span className="mono pick-code">{team.short}</span>
                    <span className="pick-check">{selected ? "✓" : "+"}</span>
                  </div>
                  <div className="pick-name">{team.name}</div>
                  <div className="pick-sub">{team.drivers}</div>
                </button>
              );
            })}
          </div>
        </section>

        {/* STEP 3: FORMULA 1 DRIVERS (MAX 2) */}
        <section className="surface-card card-pad" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="section-header">
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span className="badge badge-info mono">STEP 3</span>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 900 }}>
                  Choose Your Formula 1 Drivers
                </h3>
              </div>
              <p className="section-sub">
                Select up to {MAX_F1_DRIVERS} drivers to highlight on the race leaderboard, WDC standings, and Versus Lab.
              </p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <input
                type="search"
                className="input-control"
                style={{ width: 200 }}
                placeholder="Filter driver…"
                value={driverSearch}
                onChange={(e) => setDriverSearch(e.target.value)}
              />
              <span
                className={`badge mono ${
                  f1DriverCodes.length >= MAX_F1_DRIVERS
                    ? "badge-draw"
                    : "badge-neutral"
                }`}
              >
                {f1DriverCodes.length} / {MAX_F1_DRIVERS} Selected
              </span>
            </div>
          </div>

          <div className="picker-grid">
            {filteredDrivers.map((drv) => {
              const selected = f1DriverCodes.includes(drv.code);
              const maxedOut =
                !selected && f1DriverCodes.length >= MAX_F1_DRIVERS;
              return (
                <button
                  key={drv.code}
                  type="button"
                  className={`pick-card ${selected ? "selected" : ""} ${
                    maxedOut ? "maxed" : ""
                  }`}
                  style={{ "--pick-color": drv.color } as React.CSSProperties}
                  onClick={() => toggleF1Driver(drv.code)}
                  aria-pressed={selected}
                >
                  <div className="pick-card-top">
                    <span className="mono pick-code">
                      #{drv.num} {drv.code}
                    </span>
                    <span className="pick-check">{selected ? "✓" : "+"}</span>
                  </div>
                  <div className="pick-name">{drv.name}</div>
                  <div className="pick-sub">
                    {drv.team} · {drv.nat}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      {/* Sticky Bottom Save & Launch Bar */}
      <div className="welcome-sticky-bar">
        <div className="app-container welcome-sticky-inner">
          <div style={{ fontSize: 12.5 }}>
            <strong>Your Lineup:</strong>{" "}
            <span className="mono tabular">
              {clubIds.length}/{MAX_CLUBS} Clubs · {f1TeamNames.length}/
              {MAX_F1_TEAMS} F1 Teams · {f1DriverCodes.length}/{MAX_F1_DRIVERS}{" "}
              Drivers
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            {user ? (
              <button
                type="button"
                className="btn btn-accent"
                disabled={totalPicked === 0}
                onClick={() => onComplete(currentSelection)}
              >
                {user.provider === "google"
                  ? "Save to Google Account & Enter Desk →"
                  : "Save Profile & Enter Desk →"}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="btn"
                  disabled={totalPicked === 0}
                  onClick={() => onComplete(currentSelection)}
                >
                  Continue as Guest
                </button>
                <button
                  type="button"
                  className="btn btn-accent"
                  disabled={totalPicked === 0}
                  onClick={() => onOpenGoogleAuth(currentSelection)}
                >
                  Sign in with Google &amp; Save Forever →
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
