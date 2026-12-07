"use client";

import { useEffect, useState } from "react";
import type { EditorialStatTile } from "@/lib/types";

export interface ReaderItem {
  id: string;
  tag: string;
  source: string;
  meta: string;
  title: string;
  image?: string;
  url?: string;
  isLive?: boolean;
  stats?: EditorialStatTile[];
  paragraphs: string[];
  takeaways: string[];
  next?: string;
  canMarkRead: boolean;
}

interface FetchedArticle {
  ok: boolean;
  isVideo?: boolean;
  author?: string;
  image?: string;
  wordCount?: number;
  readMin?: number;
  paragraphs: string[];
  takeaways?: string[];
}

// Client-side cache so navigating Prev/Next across stories is instant
const articleCache = new Map<string, FetchedArticle>();

interface EditorialReaderModalProps {
  item: ReaderItem | null;
  currentIndex: number;
  totalCount: number;
  isSaved: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleSave: () => void;
  onMarkReadAndNext: () => void;
}

export function EditorialReaderModal({
  item,
  currentIndex,
  totalCount,
  isSaved,
  onClose,
  onPrev,
  onNext,
  onToggleSave,
  onMarkReadAndNext,
}: EditorialReaderModalProps) {
  const [fetched, setFetched] = useState<FetchedArticle | null>(null);
  const [loadingFull, setLoadingFull] = useState(false);

  useEffect(() => {
    if (!item) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") onPrev();
      else if (e.key === "ArrowRight") onNext();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [item, onClose, onPrev, onNext]);

  // Fetch full article text on demand for live RSS items
  useEffect(() => {
    if (!item?.url || !item.isLive) {
      return;
    }

    const url = item.url;
    const cached = articleCache.get(url);
    if (cached) {
      const t = window.setTimeout(() => {
        setFetched(cached);
        setLoadingFull(false);
      }, 0);
      return () => window.clearTimeout(t);
    }

    let cancelled = false;
    const startTimer = window.setTimeout(() => {
      if (!cancelled) {
        setFetched(null);
        setLoadingFull(true);
      }
    }, 0);

    (async () => {
      try {
        const res = await fetch(
          `/api/article?url=${encodeURIComponent(url)}`,
          { cache: "no-store" }
        );
        if (!res.ok) throw new Error("Failed");
        const data = (await res.json()) as FetchedArticle;
        articleCache.set(url, data);
        if (!cancelled) {
          setFetched(data);
        }
      } catch {
        if (!cancelled) {
          setFetched({ ok: false, paragraphs: [] });
        }
      } finally {
        if (!cancelled) setLoadingFull(false);
      }
    })();

    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
    };
  }, [item?.id, item?.url, item?.isLive]);

  if (!item) return null;

  const activeFetched = item.isLive ? fetched : null;
  const displayParagraphs =
    activeFetched && activeFetched.paragraphs.length > item.paragraphs.length
      ? activeFetched.paragraphs
      : item.paragraphs;
  const displayTakeaways =
    activeFetched?.takeaways && activeFetched.takeaways.length > 0
      ? activeFetched.takeaways
      : item.takeaways;
  const displayImage = activeFetched?.image || item.image;
  const displayReadMin = activeFetched?.readMin;
  const isShortOrVideo = Boolean(activeFetched?.isVideo);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reader-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-sheet">
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span className="badge badge-info">{item.tag}</span>
            <span style={{ fontSize: 12, fontWeight: 700, color: "var(--fg-muted)" }}>
              {item.source}
            </span>
            <span className="tabular" style={{ fontSize: 12, color: "var(--fg-muted)" }}>
              · {displayReadMin ? `${displayReadMin} min read` : item.meta}
            </span>
            {loadingFull && (
              <span className="badge badge-draw">Loading full article…</span>
            )}
            {!loadingFull &&
              activeFetched &&
              activeFetched.paragraphs.length > 2 && (
                <span className="badge badge-win">
                  Full Article ({activeFetched.paragraphs.length} paragraphs)
                </span>
              )}
          </div>
          <button
            type="button"
            className="btn btn-sm"
            onClick={onClose}
            aria-label="Close in-app reader"
          >
            ✕ Close
          </button>
        </div>

        <div className="modal-body">
          {displayImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={displayImage}
              alt={item.title}
              className="reader-cover"
            />
          )}

          <h2
            id="reader-modal-title"
            className="display-title"
            style={{
              margin: 0,
              fontSize: 30,
              fontWeight: 900,
              lineHeight: 1.08,
            }}
          >
            {item.title}
          </h2>

          {activeFetched?.author && (
            <div style={{ fontSize: 12, color: "var(--fg-muted)", fontWeight: 600 }}>
              By {activeFetched.author} · {item.source}
            </div>
          )}

          {item.stats && item.stats.length > 0 && (
            <div className="grid-3">
              {item.stats.map((st) => (
                <div
                  key={st.label}
                  style={{
                    background: "var(--surface-alt)",
                    border: "1px solid var(--border-soft)",
                    borderRadius: 11,
                    padding: "10px 12px",
                  }}
                >
                  <div style={{ fontSize: 11, color: "var(--fg-muted)" }}>
                    {st.label}
                  </div>
                  <div
                    className="mono tabular"
                    style={{ fontSize: 13.5, fontWeight: 900, marginTop: 2 }}
                  >
                    {st.value}
                  </div>
                </div>
              ))}
            </div>
          )}

          {isShortOrVideo && item.url && (
            <div
              style={{
                background: "var(--info-bg)",
                border: "1px solid var(--border)",
                borderRadius: 12,
                padding: "12px 14px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                flexWrap: "wrap",
                fontSize: 12.5,
              }}
            >
              <span>
                This {item.source} post is a <strong>video highlight or short clip</strong>.
              </span>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-accent btn-sm"
              >
                Watch Video on {item.source} ↗
              </a>
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
            {displayParagraphs.map((p, idx) => (
              <p
                key={idx}
                style={{
                  margin: 0,
                  fontSize: 14.5,
                  lineHeight: 1.72,
                  color: "var(--fg)",
                }}
              >
                {p}
              </p>
            ))}
          </div>

          {displayTakeaways.length > 0 && (
            <div
              style={{
                background: "var(--surface-alt)",
                border: "1px solid var(--border)",
                borderRadius: 13,
                padding: "14px 16px",
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  color: "var(--fg-muted)",
                  marginBottom: 8,
                }}
              >
                Key Takeaways
              </div>
              <ul
                style={{
                  margin: 0,
                  paddingLeft: 18,
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  fontSize: 13,
                }}
              >
                {displayTakeaways.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </div>
          )}

          {item.next && !item.isLive && (
            <div
              style={{
                border: "1px solid var(--border)",
                borderRadius: 12,
                padding: "12px 14px",
                fontSize: 12.5,
                color: "var(--fg-muted)",
              }}
            >
              <strong style={{ color: "var(--fg)" }}>What Happens Next: </strong>
              {item.next}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-sm"
              disabled={currentIndex <= 0}
              onClick={onPrev}
            >
              ← Prev
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={currentIndex >= totalCount - 1}
              onClick={onNext}
            >
              Next →
            </button>
            {item.canMarkRead && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={onToggleSave}
              >
                {isSaved ? "★ Saved" : "☆ Save"}
              </button>
            )}
            {item.url && (
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm"
              >
                Original ↗
              </a>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span className="mono tabular" style={{ fontSize: 11.5, color: "var(--fg-muted)" }}>
              {currentIndex + 1} / {totalCount} · In-App Reader
            </span>
            {item.canMarkRead ? (
              <button
                type="button"
                className="btn btn-accent btn-sm"
                onClick={onMarkReadAndNext}
              >
                ✓ Mark Read &amp; Next
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-accent btn-sm"
                onClick={onClose}
              >
                Done Reading
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
