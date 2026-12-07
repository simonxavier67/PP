"use client";

import { useRef, useState } from "react";
import type { AuthUser } from "@/lib/types";

interface AuthModalProps {
  open: boolean;
  user: AuthUser | null;
  readCount: number;
  savedCount: number;
  refreshLabel: string;
  onClose: () => void;
  onGoogleLogin: (user: AuthUser) => void;
  onLocalLogin: (name: string, email: string) => void;
  onSignOut: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (cfg: {
            client_id: string;
            callback: (resp: { credential?: string }) => void;
          }) => void;
          renderButton: (
            el: HTMLElement,
            opts: Record<string, string | number>
          ) => void;
        };
      };
    };
  }
}

export function AuthModal({
  open,
  user,
  readCount,
  savedCount,
  refreshLabel,
  onClose,
  onGoogleLogin,
  onLocalLogin,
  onSignOut,
  onExportJson,
  onImportJson,
}: AuthModalProps) {
  const envClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";
  const [clientIdInput, setClientIdInput] = useState(envClientId);
  const [gisStatus, setGisStatus] = useState(
    envClientId
      ? "Google OAuth Client ID detected from environment — click below to sign in."
      : "Set NEXT_PUBLIC_GOOGLE_CLIENT_ID in .env.local or paste your Google OAuth Web Client ID below."
  );
  const [localName, setLocalName] = useState("");
  const [localEmail, setLocalEmail] = useState("");
  const gisButtonRef = useRef<HTMLDivElement>(null);

  async function initGoogleButton() {
    const cid = clientIdInput.trim();
    if (!cid || !cid.includes(".apps.googleusercontent.com")) {
      setGisStatus(
        "Please enter a valid Google OAuth Web Client ID ending in .apps.googleusercontent.com."
      );
      return;
    }

    setGisStatus("Loading Google Identity Services…");

    const loadScript = (): Promise<void> =>
      new Promise((resolve, reject) => {
        if (window.google?.accounts?.id) {
          resolve();
          return;
        }
        const existing = document.getElementById("google-gis-sdk");
        if (existing) {
          existing.addEventListener("load", () => resolve(), { once: true });
          return;
        }
        const script = document.createElement("script");
        script.id = "google-gis-sdk";
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.defer = true;
        script.onload = () => resolve();
        script.onerror = () =>
          reject(new Error("Could not load accounts.google.com/gsi/client"));
        document.head.appendChild(script);
      });

    try {
      await loadScript();
      if (!window.google?.accounts?.id || !gisButtonRef.current) {
        throw new Error("Google Identity Services unavailable.");
      }

      gisButtonRef.current.innerHTML = "";
      window.google.accounts.id.initialize({
        client_id: cid,
        callback: async (response) => {
          if (!response.credential) {
            setGisStatus("Google sign-in did not return an ID token.");
            return;
          }
          setGisStatus("Verifying Google token securely on server…");
          const res = await fetch("/api/auth/google", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              credential: response.credential,
              clientId: cid,
            }),
          });
          const data = await res.json();
          if (!res.ok || !data.user) {
            setGisStatus(data.error || "Token verification failed.");
            return;
          }
          onGoogleLogin(data.user as AuthUser);
          onClose();
        },
      });

      window.google.accounts.id.renderButton(gisButtonRef.current, {
        theme: "outline",
        size: "large",
        width: 340,
        text: "continue_with",
        shape: "pill",
      });
      setGisStatus("Click the official Google button above to sign in.");
    } catch (err) {
      setGisStatus(
        err instanceof Error
          ? err.message
          : "Unable to load Google Identity Services."
      );
    }
  }

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-sheet modal-sheet-sm">
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            <h2 id="auth-modal-title" style={{ margin: 0, fontSize: 15.5, fontWeight: 900 }}>
              Google Sign-In &amp; Profile
            </h2>
          </div>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            ✕ Close
          </button>
        </div>

        {!user ? (
          <div className="modal-body">
            <p style={{ margin: 0, fontSize: 12.5, color: "var(--fg-muted)" }}>
              Sign in with Google OAuth (verified server-side with an HttpOnly session cookie) or create a local profile to scope your read history, saved briefings, predictions, club mood, and auto-refresh speed.
            </p>

            <div
              style={{
                padding: 14,
                borderRadius: 12,
                background: "var(--surface-alt)",
                border: "1px solid var(--border)",
                display: "flex",
                flexDirection: "column",
                gap: 9,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ fontSize: 12.5 }}>Google Identity Services (OAuth 2.0)</strong>
                <span className="badge badge-info">Server Verified</span>
              </div>
              <input
                type="text"
                className="input-control mono"
                placeholder="1234567890-abc.apps.googleusercontent.com"
                value={clientIdInput}
                onChange={(e) => setClientIdInput(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-accent"
                onClick={initGoogleButton}
              >
                Load Official Google Sign-In Button
              </button>
              <div
                ref={gisButtonRef}
                style={{ display: "flex", justifyContent: "center" }}
              />
              <div style={{ fontSize: 11.5, color: "var(--fg-muted)" }}>
                {gisStatus}
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                fontSize: 11.5,
                color: "var(--fg-muted)",
              }}
            >
              <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
              <span>or use an instant local profile</span>
              <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
            </div>

            <form
              style={{ display: "flex", flexDirection: "column", gap: 8 }}
              onSubmit={(e) => {
                e.preventDefault();
                if (!localName.trim() || !localEmail.trim()) return;
                onLocalLogin(localName.trim(), localEmail.trim());
                onClose();
              }}
            >
              <div className="grid-2">
                <input
                  type="text"
                  required
                  className="input-control"
                  placeholder="Your name"
                  value={localName}
                  onChange={(e) => setLocalName(e.target.value)}
                />
                <input
                  type="email"
                  required
                  className="input-control"
                  placeholder="you@gmail.com"
                  value={localEmail}
                  onChange={(e) => setLocalEmail(e.target.value)}
                />
              </div>
              <button type="submit" className="btn">
                Create Local Profile (No Client ID Needed)
              </button>
            </form>
          </div>
        ) : (
          <div className="modal-body">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: 14,
                borderRadius: 12,
                background: "var(--surface-alt)",
                border: "1px solid var(--border)",
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: "50%",
                  background: "var(--accent)",
                  color: "var(--accent-fg)",
                  display: "grid",
                  placeItems: "center",
                  fontWeight: 900,
                  overflow: "hidden",
                  flexShrink: 0,
                }}
              >
                {user.picture ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.picture}
                    alt={user.name}
                    width={44}
                    height={44}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                ) : (
                  user.name.slice(0, 2).toUpperCase()
                )}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <strong style={{ fontSize: 14.5 }}>{user.name}</strong>
                  <span className="badge badge-win">
                    {user.provider === "google" ? "Google OAuth" : "Local Profile"}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: "var(--fg-muted)" }}>
                  {user.email}
                </div>
              </div>
            </div>

            <div className="grid-3">
              <div
                style={{
                  textAlign: "center",
                  padding: 10,
                  borderRadius: 10,
                  background: "var(--surface-alt)",
                }}
              >
                <div className="mono tabular" style={{ fontSize: 17, fontWeight: 900 }}>
                  {readCount}
                </div>
                <div style={{ fontSize: 11.5, color: "var(--fg-muted)" }}>Read</div>
              </div>
              <div
                style={{
                  textAlign: "center",
                  padding: 10,
                  borderRadius: 10,
                  background: "var(--surface-alt)",
                }}
              >
                <div className="mono tabular" style={{ fontSize: 17, fontWeight: 900 }}>
                  {savedCount}
                </div>
                <div style={{ fontSize: 11.5, color: "var(--fg-muted)" }}>Saved</div>
              </div>
              <div
                style={{
                  textAlign: "center",
                  padding: 10,
                  borderRadius: 10,
                  background: "var(--surface-alt)",
                }}
              >
                <div className="mono tabular" style={{ fontSize: 17, fontWeight: 900 }}>
                  {refreshLabel}
                </div>
                <div style={{ fontSize: 11.5, color: "var(--fg-muted)" }}>Auto-Sync</div>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
                flexWrap: "wrap",
                paddingTop: 10,
                borderTop: "1px solid var(--border-soft)",
              }}
            >
              <div style={{ display: "flex", gap: 6 }}>
                <button type="button" className="btn btn-sm" onClick={onExportJson}>
                  Export JSON
                </button>
                <label className="btn btn-sm" style={{ cursor: "pointer" }}>
                  Import JSON
                  <input
                    type="file"
                    accept="application/json"
                    style={{ display: "none" }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onImportJson(f);
                    }}
                  />
                </label>
              </div>
              <button
                type="button"
                className="btn btn-sm"
                style={{
                  background: "var(--danger-bg)",
                  color: "var(--danger)",
                  borderColor: "transparent",
                }}
                onClick={() => {
                  onSignOut();
                  onClose();
                }}
              >
                Sign out
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
