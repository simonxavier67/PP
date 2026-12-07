"use client";

import { useMemo, useState } from "react";
import type { TransferDispatch, TransferStatus } from "@/lib/types";

interface TransfersTabProps {
  transfers: TransferDispatch[];
  selectedClubNames: string[];
  onOpenTransfer: (item: TransferDispatch, list: TransferDispatch[]) => void;
}

export function TransfersTab({
  transfers,
  selectedClubNames,
  onOpenTransfer,
}: TransfersTabProps) {
  const filters: Array<{ id: "all" | "my-clubs" | TransferStatus; label: string }> = [
    { id: "all", label: "All Updates" },
    {
      id: "my-clubs",
      label:
        selectedClubNames.length > 0
          ? `My Clubs (${selectedClubNames.length})`
          : "My Clubs",
    },
    { id: "here-we-go", label: "Here We Go / Imminent" },
    { id: "talks", label: "Active Talks" },
    { id: "contract", label: "Contract / Stay" },
    { id: "denied", label: "Clarified / Denied" },
  ];
  const [filter, setFilter] = useState<"all" | "my-clubs" | TransferStatus>("all");

  const visible = useMemo(() => {
    return transfers.filter((t) => {
      if (filter === "all") return true;
      if (filter === "my-clubs") return t.myClub;
      return t.status === filter;
    });
  }, [transfers, filter]);

  return (
    <div className="panel-stack">
      <section className="media-hero">
        <div className="hero-top-accent" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/news-transfer-tunnel.jpg"
          alt="European stadium tunnel at night"
          className="media-hero-bg"
        />
        <div className="media-hero-scrim" />
        <div
          className="media-hero-inner"
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: 14,
            flexWrap: "wrap",
          }}
        >
          <div>
            <div className="hero-kicker">
              <span className="badge badge-info">TIER 1 VERIFIED</span>
              <span className="badge badge-overlay">NO TABLOID CLICKBAIT</span>
            </div>
            <h2 className="hero-headline" style={{ fontSize: 36, marginBottom: 6 }}>
              Fabrizio Romano — Transfer Wire
            </h2>
            <p className="hero-desc" style={{ marginBottom: 0 }}>
              Confirmed talks, contract extensions, and &ldquo;Here We Go&rdquo; alerts — click any card to read the complete Transfer Dossier right inside the app.
            </p>
          </div>
          <a
            href="https://www.youtube.com/@FabrizioRomano"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-glass"
          >
            Official YouTube ↗
          </a>
        </div>
      </section>

      <div className="pill-row">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`pill-btn ${filter === f.id ? "active" : ""}`}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="grid-2">
        {visible.map((t) => {
          const statusClass =
            t.status === "here-we-go"
              ? "badge-win"
              : t.status === "denied"
                ? "badge-loss"
                : t.status === "contract"
                  ? "badge-info"
                  : "badge-draw";

          return (
            <article
              key={t.id}
              className="surface-card card-pad"
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 10,
              }}
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    flexWrap: "wrap",
                  }}
                >
                  <span className={`badge ${statusClass}`}>{t.statusLabel}</span>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    {t.myClub && (
                      <span className="badge badge-neutral">
                        {t.clubTags?.join(" · ") || "My Club"}
                      </span>
                    )}
                    <span style={{ fontSize: 11.5, color: "var(--fg-muted)" }}>
                      {t.date}
                    </span>
                  </div>
                </div>

                <h3
                  style={{
                    margin: "8px 0 3px",
                    fontSize: 16,
                    fontWeight: 900,
                    cursor: "pointer",
                  }}
                  onClick={() => onOpenTransfer(t, visible)}
                >
                  {t.player}
                </h3>
                <div style={{ fontSize: 12, color: "var(--fg-muted)", fontWeight: 600 }}>
                  {t.from} → {t.to}
                </div>

                {/* 4-Stage Deal Meter */}
                <div className="deal-meter" aria-label={`Deal stage ${t.stage} of 4`}>
                  {[1, 2, 3, 4].map((step) => {
                    const active = step <= t.stage;
                    let cls = "deal-step";
                    if (active) {
                      cls +=
                        t.status === "here-we-go"
                          ? " filled-hwg"
                          : t.status === "denied"
                            ? " filled-denied"
                            : " filled";
                    }
                    return <div key={step} className={cls} />;
                  })}
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 10.5,
                    color: "var(--fg-muted)",
                    marginBottom: 8,
                  }}
                >
                  <span>1. Link</span>
                  <span>2. Talks</span>
                  <span>3. Imminent</span>
                  <span>4. Here We Go</span>
                </div>

                <p style={{ margin: "0 0 6px", fontSize: 12.5, lineHeight: 1.5 }}>
                  {t.quote}
                </p>
                <p style={{ margin: 0, fontSize: 12, color: "var(--fg-muted)" }}>
                  {t.detail}
                </p>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingTop: 10,
                  borderTop: "1px solid var(--border-soft)",
                }}
              >
                <span style={{ fontSize: 11.5, color: "var(--fg-muted)" }}>
                  {t.source}
                </span>
                <button
                  type="button"
                  className="btn btn-accent btn-sm"
                  onClick={() => onOpenTransfer(t, visible)}
                >
                  Open Transfer Dossier
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <div className="surface-card card-pad" style={{ fontSize: 12, color: "var(--fg-muted)" }}>
        <strong style={{ color: "var(--fg)" }}>Source Hygiene Guarantee:</strong>{" "}
        Tracks Fabrizio Romano&apos;s official YouTube Atom feed, X dispatches, and Tier-1 corroborations (Sky Sports, BBC Sport, RMC Sport). Clickbait rumour aggregators are excluded.
      </div>
    </div>
  );
}
