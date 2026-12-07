"use client";

import { useMemo, useState } from "react";
import { getStoryCoverImage } from "@/lib/catalog";
import { DAILY_QUIZ } from "@/lib/fallbackData";
import type { BriefingStory, MyClubProfile } from "@/lib/types";
import { ClubCrest } from "./ClubCrest";

interface BriefingTabProps {
  stories: BriefingStory[];
  clubs: MyClubProfile[];
  readIds: Set<string>;
  savedIds: Set<string>;
  onToggleRead: (id: string) => void;
  onToggleSave: (id: string) => void;
  onMarkAllRead: () => void;
  onOpenStory: (story: BriefingStory, visibleList: BriefingStory[]) => void;
  onJumpToMyTeams: () => void;
}

const CATEGORIES = [
  { id: "all", label: "All Briefing" },
  { id: "my-teams", label: "My Clubs & F1" },
  { id: "F1", label: "Formula 1" },
  { id: "Premier League", label: "Premier League" },
  { id: "La Liga", label: "La Liga" },
  { id: "Bundesliga", label: "Bundesliga" },
  { id: "Serie A", label: "Serie A" },
  { id: "Ligue 1", label: "Ligue 1" },
  { id: "Champions League", label: "Champions League" },
];

export function BriefingTab({
  stories,
  clubs,
  readIds,
  savedIds,
  onToggleRead,
  onToggleSave,
  onMarkAllRead,
  onOpenStory,
  onJumpToMyTeams,
}: BriefingTabProps) {
  const [category, setCategory] = useState("all");
  const [viewMode, setViewMode] = useState<"all" | "unread" | "saved">("all");
  const [search, setSearch] = useState("");
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stories.filter((story) => {
      if (category === "my-teams" && !story.myTeam) return false;
      if (
        category !== "all" &&
        category !== "my-teams" &&
        story.category !== category
      ) {
        return false;
      }
      if (viewMode === "unread" && readIds.has(story.id)) return false;
      if (viewMode === "saved" && !savedIds.has(story.id)) return false;
      if (q) {
        const hay = `${story.title} ${story.summary} ${story.clubTag} ${story.source}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [stories, category, viewMode, search, readIds, savedIds]);

  const gameweekMatches = useMemo(() => {
    const items: Array<{
      id: string;
      comp: string;
      clubName: string;
      clubShort: string;
      clubLogo?: string;
      clubAccent: string;
      oppName: string;
      oppLogo?: string;
      date: string;
      time: string;
      venue: string;
    }> = [];
    for (const c of clubs) {
      const next = c.upcoming[0];
      if (!next) continue;
      items.push({
        id: `${c.id}-${next.date}`,
        comp: next.comp,
        clubName: c.name,
        clubShort: c.short,
        clubLogo: c.logo,
        clubAccent: c.accent,
        oppName: next.opp.replace(/\s*\([HA]\)\s*$/, ""),
        oppLogo: next.oppLogo,
        date: next.date,
        time: next.time,
        venue: next.venue,
      });
    }
    return items.slice(0, 4);
  }, [clubs]);

  const quizScore = DAILY_QUIZ.filter(
    (q) => quizAnswers[q.id] === q.correct
  ).length;
  const quizAnswered = Object.keys(quizAnswers).length;
  const allCaughtUp =
    stories.length > 0 && stories.every((s) => readIds.has(s.id));

  const featuredLead = filtered[0];
  const compactTopFour = filtered.slice(1, 5);
  const gridStories = filtered.slice(5);

  return (
    <div className="panel-stack">
      {/* Broadcast Filter Bar */}
      <div
        className="surface-card card-pad"
        style={{ display: "flex", flexDirection: "column", gap: 12 }}
      >
        <div className="pill-row">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`pill-btn ${category === c.id ? "active" : ""}`}
              onClick={() => setCategory(c.id)}
            >
              {c.label}
            </button>
          ))}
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
          <input
            type="search"
            className="input-control"
            style={{ flex: "1 1 240px", maxWidth: 380 }}
            placeholder="Search headlines, clubs, drivers, sources..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search sports briefing"
          />

          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            {(["all", "unread", "saved"] as const).map((m) => (
              <button
                key={m}
                type="button"
                className={`btn btn-sm ${viewMode === m ? "btn-accent" : ""}`}
                onClick={() => setViewMode(m)}
              >
                {m === "all"
                  ? `All (${stories.length})`
                  : m === "unread"
                    ? `Unread (${stories.filter((s) => !readIds.has(s.id)).length})`
                    : `Saved (${stories.filter((s) => savedIds.has(s.id)).length})`}
              </button>
            ))}
            <button
              type="button"
              className="btn btn-sm"
              onClick={onMarkAllRead}
            >
              Mark Edition Read
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div
          className="surface-card card-pad"
          style={{ textAlign: "center", padding: "40px 20px" }}
        >
          <div style={{ fontSize: 16, fontWeight: 800 }}>No matching stories</div>
          <p style={{ fontSize: 13, color: "var(--fg-muted)", margin: "6px 0 14px" }}>
            Try switching back to All Briefing or clearing your search filter.
          </p>
          <button
            type="button"
            className="btn btn-accent"
            onClick={() => {
              setCategory("all");
              setViewMode("all");
              setSearch("");
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          {/* TOP BROADCAST SPLIT: Featured Cinema Photo Story + 4 Thumbnail Highlights */}
          <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div className="section-header">
              <div>
                <h2 className="section-title">Featured Desk &amp; Top Stories</h2>
                <p className="section-sub">
                  Click any card to read the complete editorial summary inside Paddock &amp; Pitch.
                </p>
              </div>
              <span className="badge badge-info mono">
                {filtered.length} CURATED BRIEFINGS
              </span>
            </div>

            <div className="broadcast-split">
              {featuredLead && (
                <article
                  className="featured-story-card"
                  onClick={() => onOpenStory(featuredLead, filtered)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      featuredLead.image ||
                      getStoryCoverImage(featuredLead.category, 0)
                    }
                    alt={featuredLead.title}
                    className="featured-story-img"
                  />
                  <div className="featured-story-scrim" />
                  <div className="featured-story-body">
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 7,
                        flexWrap: "wrap",
                        marginBottom: 8,
                      }}
                    >
                      <span
                        className="badge"
                        style={{
                          background: featuredLead.accent,
                          color: "#ffffff",
                        }}
                      >
                        {featuredLead.clubTag}
                      </span>
                      {featuredLead.isLive && (
                        <span className="badge badge-win">LIVE FEED</span>
                      )}
                      <span
                        className="tabular"
                        style={{ fontSize: 11.5, color: "rgba(226,232,240,0.8)" }}
                      >
                        {featuredLead.source} · {featuredLead.time} ·{" "}
                        {featuredLead.readMin} min read
                      </span>
                    </div>

                    <h3
                      className="display-title"
                      style={{ margin: "0 0 8px", fontSize: 30, fontWeight: 900 }}
                    >
                      {featuredLead.title}
                    </h3>
                    <p
                      style={{
                        margin: "0 0 14px",
                        fontSize: 13,
                        color: "rgba(226,232,240,0.86)",
                        lineHeight: 1.52,
                      }}
                    >
                      {featuredLead.summary}
                    </p>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        flexWrap: "wrap",
                      }}
                    >
                      <button
                        type="button"
                        className="btn btn-accent btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenStory(featuredLead, filtered);
                        }}
                      >
                        Read Full Report In-App
                      </button>
                      <button
                        type="button"
                        className="btn btn-glass btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleSave(featuredLead.id);
                        }}
                      >
                        {savedIds.has(featuredLead.id) ? "★ Saved" : "☆ Save"}
                      </button>
                    </div>
                  </div>
                </article>
              )}

              {/* Compact Right Thumbnail Stack (Just Like Reference Broadcast Panel) */}
              <div className="compact-story-stack">
                {compactTopFour.map((story, idx) => {
                  const isRead = readIds.has(story.id);
                  return (
                    <article
                      key={story.id}
                      className="compact-story-row"
                      style={{ opacity: isRead ? 0.68 : 1 }}
                      onClick={() => onOpenStory(story, filtered)}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={
                          story.image ||
                          getStoryCoverImage(story.category, idx + 1)
                        }
                        alt={story.title}
                        className="compact-story-thumb"
                        loading="lazy"
                      />
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                            fontSize: 11,
                            color: "var(--fg-muted)",
                            marginBottom: 4,
                          }}
                        >
                          <span
                            style={{
                              width: 7,
                              height: 7,
                              borderRadius: 99,
                              background: story.accent,
                              display: "inline-block",
                            }}
                          />
                          <strong style={{ color: "var(--fg)" }}>
                            {story.clubTag}
                          </strong>
                          <span>·</span>
                          <span>{story.time}</span>
                        </div>
                        <div
                          style={{
                            fontSize: 13,
                            fontWeight: 800,
                            lineHeight: 1.3,
                            display: "-webkit-box",
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical",
                            overflow: "hidden",
                          }}
                        >
                          {story.title}
                        </div>
                        <div
                          style={{
                            fontSize: 11,
                            color: "var(--fg-muted)",
                            marginTop: 4,
                          }}
                        >
                          {story.source} · {story.readMin}m read
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>

          {/* GAMEWEEK MATCHDAY GRID (Visual Crest-vs-Crest Cards like Reference Image) */}
          {gameweekMatches.length > 0 && (
            <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="section-header">
                <div>
                  <h2 className="section-title">Upcoming Matchday</h2>
                  <p className="section-sub">
                    Next scheduled fixtures for your supported clubs — click to open the full Matchday Predictor.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={onJumpToMyTeams}
                >
                  All Fixtures &amp; Predictor →
                </button>
              </div>

              <div className="gameweek-grid">
                {gameweekMatches.map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`match-tile ${idx === 0 ? "featured" : ""}`}
                    onClick={onJumpToMyTeams}
                  >
                    <span
                      className={`badge ${idx === 0 ? "badge-overlay" : "badge-neutral"}`}
                    >
                      {m.comp}
                    </span>

                    <div className="match-tile-vs">
                      <div className="match-team-col">
                        <ClubCrest
                          src={m.clubLogo}
                          name={m.clubName}
                          short={m.clubShort}
                          accent={m.clubAccent}
                          size={38}
                        />
                        <span style={{ fontSize: 12, fontWeight: 800 }}>
                          {m.clubShort}
                        </span>
                      </div>

                      <span
                        className="display-title"
                        style={{ fontSize: 22, fontWeight: 900, opacity: 0.85 }}
                      >
                        VS
                      </span>

                      <div className="match-team-col">
                        <ClubCrest
                          src={m.oppLogo}
                          name={m.oppName}
                          short={m.oppName.slice(0, 3)}
                          accent="#334155"
                          size={38}
                        />
                        <span
                          style={{
                            fontSize: 12,
                            fontWeight: 800,
                            maxWidth: 92,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {m.oppName}
                        </span>
                      </div>
                    </div>

                    <div
                      className="mono tabular"
                      style={{
                        fontSize: 11.5,
                        fontWeight: 700,
                        opacity: idx === 0 ? 0.92 : 0.72,
                      }}
                    >
                      {m.date} · {m.time}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* LATEST NEWS 3-COLUMN PHOTO CARD GRID */}
          {gridStories.length > 0 && (
            <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="section-header">
                <div>
                  <h2 className="section-title">Latest News</h2>
                  <p className="section-sub">
                    Curated reports from Formula 1, Europe&apos;s Top 5 leagues, and UEFA competitions.
                  </p>
                </div>
              </div>

              <div className="news-photo-grid">
                {gridStories.map((story, idx) => {
                  const isRead = readIds.has(story.id);
                  const isSaved = savedIds.has(story.id);
                  return (
                    <article
                      key={story.id}
                      className={`news-photo-card ${isRead ? "is-read" : ""}`}
                    >
                      <div
                        className="news-photo-media"
                        onClick={() => onOpenStory(story, filtered)}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={
                            story.image ||
                            getStoryCoverImage(story.category, idx + 2)
                          }
                          alt={story.title}
                          loading="lazy"
                        />
                        <div className="news-photo-overlay-badges">
                          <span
                            className="badge"
                            style={{
                              background: story.accent,
                              color: "#ffffff",
                            }}
                          >
                            {story.clubTag}
                          </span>
                          <span className="badge badge-overlay mono">
                            {story.readMin}m
                          </span>
                        </div>
                      </div>

                      <div className="news-photo-body">
                        <div
                          className="tabular"
                          style={{
                            fontSize: 11,
                            color: "var(--fg-muted)",
                            display: "flex",
                            justifyContent: "space-between",
                            gap: 8,
                          }}
                        >
                          <span>{story.source}</span>
                          <span>{story.time}</span>
                        </div>

                        <h3
                          className="story-title"
                          onClick={() => onOpenStory(story, filtered)}
                        >
                          {story.title}
                        </h3>
                        <p className="story-summary">{story.summary}</p>

                        <div className="story-actions">
                          <button
                            type="button"
                            className="btn btn-accent btn-sm"
                            onClick={() => onOpenStory(story, filtered)}
                          >
                            Read In-App
                          </button>
                          <div style={{ display: "flex", gap: 5 }}>
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() => onToggleSave(story.id)}
                            >
                              {isSaved ? "★" : "☆"}
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() => onToggleRead(story.id)}
                            >
                              {isRead ? "✓" : "Read"}
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}

      {/* Bottom Interactive Row: Daily 3-Question Quiz + Anti-Doomscroll Finish Line */}
      <div className="grid-2" style={{ alignItems: "stretch" }}>
        <section
          className="surface-card card-pad"
          style={{ display: "flex", flexDirection: "column", gap: 14 }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: "1px solid var(--border-soft)",
              paddingBottom: 10,
            }}
          >
            <div>
              <h3 className="display-title" style={{ margin: 0, fontSize: 22 }}>
                Daily Paddock &amp; Pitch Trivia
              </h3>
              <p style={{ margin: "2px 0 0", fontSize: 12, color: "var(--fg-muted)" }}>
                Test your F1 &amp; European football knowledge in 30 seconds.
              </p>
            </div>
            <span className="badge badge-info mono">
              {quizScore}/{DAILY_QUIZ.length}
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {DAILY_QUIZ.map((q) => {
              const chosen = quizAnswers[q.id];
              const answered = chosen !== undefined;
              return (
                <div
                  key={q.id}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                    paddingBottom: 10,
                    borderBottom: "1px solid var(--border-soft)",
                  }}
                >
                  <div style={{ fontSize: 12.5, fontWeight: 700 }}>
                    <span className="badge badge-neutral" style={{ marginRight: 6 }}>
                      {q.tag}
                    </span>
                    {q.question}
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 6 }}>
                    {q.options.map((opt, idx) => {
                      let cls = "quiz-option";
                      if (answered) {
                        if (idx === q.correct) cls += " correct";
                        else if (idx === chosen) cls += " wrong";
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          className={cls}
                          disabled={answered}
                          onClick={() =>
                            setQuizAnswers((prev) => ({ ...prev, [q.id]: idx }))
                          }
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {answered && (
                    <div style={{ fontSize: 11.5, color: "var(--fg-muted)" }}>
                      {chosen === q.correct ? "Spot on — " : "Answer: "}
                      {q.fact}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {quizAnswered === DAILY_QUIZ.length && (
            <button
              type="button"
              className="btn btn-sm"
              style={{ alignSelf: "flex-start" }}
              onClick={() => setQuizAnswers({})}
            >
              Play Quiz Again
            </button>
          )}
        </section>

        {/* Anti-Doomscroll Finish Line Visual Banner */}
        <section
          className="media-hero"
          style={{ display: "flex", alignItems: "center" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/news-football-match.jpg"
            alt="Champions League match ball in floodlit rain"
            className="media-hero-bg"
          />
          <div className="media-hero-scrim" />
          <div className="media-hero-inner" style={{ width: "100%" }}>
            <span className={`badge ${allCaughtUp ? "badge-win" : "badge-overlay"}`}>
              {allCaughtUp ? "EDITION COMPLETE" : "ANTI-DOOMSCROLL FINISH LINE"}
            </span>
            <h3
              className="display-title"
              style={{ margin: "10px 0 8px", fontSize: 32, fontWeight: 900 }}
            >
              {allCaughtUp
                ? "You Are All Caught Up"
                : "No Infinite Scroll. Just Verified Sport."}
            </h3>
            <p className="hero-desc" style={{ marginBottom: 14 }}>
              That is your complete finite briefing across Formula 1, Europe&apos;s
              Top 5 leagues, and the Champions League. Close the tab whenever
              you&apos;re done — auto-refresh will quietly sync the next wave of
              news when matches kick off.
            </p>
            <button
              type="button"
              className="btn btn-accent"
              onClick={onMarkAllRead}
            >
              ✓ Mark Full Edition Read
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
