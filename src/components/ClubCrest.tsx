"use client";

import { useState } from "react";

interface ClubCrestProps {
  src?: string;
  name: string;
  short?: string;
  accent?: string;
  size?: number;
}

export function ClubCrest({
  src,
  name,
  short,
  accent = "#3B82F6",
  size = 28,
}: ClubCrestProps) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={`${name} crest`}
        width={size}
        height={size}
        loading="lazy"
        onError={() => setFailed(true)}
        style={{
          width: size,
          height: size,
          objectFit: "contain",
          flexShrink: 0,
          filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.35))",
        }}
      />
    );
  }

  const label = (short || name.slice(0, 3)).slice(0, 3).toUpperCase();
  return (
    <span
      aria-label={`${name} badge`}
      className="mono"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.28),
        background: accent,
        color: "#FFFFFF",
        display: "inline-grid",
        placeItems: "center",
        fontSize: Math.max(9, Math.round(size * 0.34)),
        fontWeight: 900,
        flexShrink: 0,
        letterSpacing: "-0.04em",
      }}
    >
      {label}
    </span>
  );
}
