"use client";

export function BrandMark() {
  return (
    <div
      className="brand-emblem"
      aria-label="Paddock & Pitch emblem: Formula 1 and Football"
      title="Paddock & Pitch — Formula 1 & European Football"
    >
      <svg
        viewBox="0 0 116 44"
        width="104"
        height="40"
        role="img"
        aria-hidden="true"
        style={{ display: "block" }}
      >
        <defs>
          <clipPath id="ppEmblemClip">
            <rect x="0.75" y="0.75" width="114.5" height="42.5" rx="11" />
          </clipPath>
          <linearGradient id="ppPaddockGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E10600" />
            <stop offset="100%" stopColor="#991B1B" />
          </linearGradient>
          <linearGradient id="ppPitchGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#16A34A" />
            <stop offset="100%" stopColor="#065F46" />
          </linearGradient>
        </defs>

        <g clipPath="url(#ppEmblemClip)">
          {/* Left Paddock Racing Red */}
          <polygon points="0,0 68,0 50,44 0,44" fill="url(#ppPaddockGrad)" />
          {/* Right Pitch Emerald Green */}
          <polygon points="68,0 116,0 116,44 50,44" fill="url(#ppPitchGrad)" />
          {/* Diagonal Carbon Seam */}
          <polygon
            points="63,0 71,0 53,44 45,44"
            fill="#0F172A"
            opacity="0.9"
          />

          {/* Subtle Checkered Flag Accent (Top Left) */}
          <g fill="#FFFFFF" opacity="0.2">
            <rect x="4" y="4" width="4" height="4" />
            <rect x="12" y="4" width="4" height="4" />
            <rect x="8" y="8" width="4" height="4" />
            <rect x="16" y="8" width="4" height="4" />
          </g>

          {/* Subtle Pitch Halfway Arc (Bottom Right) */}
          <circle
            cx="108"
            cy="39"
            r="13"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.2"
            opacity="0.22"
          />
          <line
            x1="88"
            y1="0"
            x2="88"
            y2="44"
            stroke="#FFFFFF"
            strokeWidth="1"
            opacity="0.14"
          />
        </g>

        {/* Crisp Emblem Border */}
        <rect
          x="0.75"
          y="0.75"
          width="114.5"
          height="42.5"
          rx="11"
          fill="none"
          stroke="rgba(15, 23, 42, 0.28)"
          strokeWidth="1.5"
        />

        {/* LEFT OF &: Stylized F1 Racing Symbol */}
        <g transform="translate(8, 12)">
          {/* Upper Aerodynamic Wing of F */}
          <path
            d="M3.2 8.2 C7.2 2.4 13.2 0.6 22.8 0.6 L30.2 0.6 L27.6 5.2 L21.2 5.2 C15.2 5.2 12.2 6.6 9.8 10.2 L3.2 8.2 Z"
            fill="#FFFFFF"
          />
          {/* Lower Speed Bar of F */}
          <path
            d="M1.2 16.4 C4.6 11.8 9.2 10.2 16.6 10.2 L24.2 10.2 L21.6 14.6 L15.2 14.6 C11.2 14.6 8.8 16.0 6.8 19.6 L0.2 19.6 L1.2 16.4 Z"
            fill="#FFFFFF"
          />
          {/* Slanted Racing '1' Fin */}
          <polygon
            points="32.4,0.6 38.2,0.6 27.6,19.6 21.8,19.6"
            fill="#FFFFFF"
          />
          {/* Speed Trailing Accent Dash */}
          <polygon
            points="0.8,5.8 5.2,5.8 3.8,8.0 -0.4,8.0"
            fill="#FDE047"
            opacity="0.92"
          />
        </g>

        {/* CENTER: Bold Motorsport-Crest Ampersand */}
        <circle
          cx="58"
          cy="22"
          r="10.2"
          fill="#0F172A"
          stroke="rgba(255,255,255,0.4)"
          strokeWidth="1.3"
        />
        <text
          x="58"
          y="27"
          textAnchor="middle"
          fill="#FDE047"
          fontFamily="system-ui, -apple-system, BlinkMacSystemFont, sans-serif"
          fontSize="15.5"
          fontWeight="900"
        >
          &amp;
        </text>

        {/* RIGHT OF &: Crisp Detailed Football (Soccer Ball) */}
        <g transform="translate(91, 22)">
          <circle
            cx="0"
            cy="0"
            r="13.4"
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth="1.6"
          />
          {/* Soft Highlight Arc */}
          <path
            d="M-8 -7.5 A10.5 10.5 0 0 1 4 -10"
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* Central Pentagon */}
          <polygon
            points="0,-5.4 5.1,-1.7 3.2,4.3 -3.2,4.3 -5.1,-1.7"
            fill="#0F172A"
          />
          {/* Panel Seams */}
          <line x1="0" y1="-5.4" x2="0" y2="-10.2" stroke="#0F172A" strokeWidth="1.25" />
          <line x1="5.1" y1="-1.7" x2="9.6" y2="-3.4" stroke="#0F172A" strokeWidth="1.25" />
          <line x1="3.2" y1="4.3" x2="6.4" y2="8.8" stroke="#0F172A" strokeWidth="1.25" />
          <line x1="-3.2" y1="4.3" x2="-6.4" y2="8.8" stroke="#0F172A" strokeWidth="1.25" />
          <line x1="-5.1" y1="-1.7" x2="-9.6" y2="-3.4" stroke="#0F172A" strokeWidth="1.25" />
          {/* Outer Pentagon Facets */}
          <polygon points="-3.4,-13 3.4,-13 0,-10" fill="#0F172A" />
          <polygon points="12.2,-6.1 13.3,-0.4 9.5,-3.4" fill="#0F172A" />
          <polygon points="9.6,9.2 4.1,12.8 6.4,8.6" fill="#0F172A" />
          <polygon points="-9.6,9.2 -4.1,12.8 -6.4,8.6" fill="#0F172A" />
          <polygon points="-12.2,-6.1 -13.3,-0.4 -9.5,-3.4" fill="#0F172A" />
        </g>
      </svg>
    </div>
  );
}
