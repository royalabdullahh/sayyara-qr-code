/**
 * Little roads with traffic moving along them, behind the hero.
 *
 * Pure SVG and CSS: no image request, no JavaScript, and it scales to any
 * viewport. Each vehicle rides an <animateMotion> along its own path, so
 * the browser does the work on the compositor rather than in a script.
 *
 * Decorative only — aria-hidden. SMIL animation cannot be paused from CSS,
 * so under prefers-reduced-motion the vehicles are hidden entirely and the
 * roads remain as a still graphic.
 */
export function RoadTraffic({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1200 700"
      className={className}
      fill="none"
      aria-hidden
      focusable="false"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        {/* The three routes. Kept as defs so a vehicle and its road are the
            same curve and can never drift apart. */}
        <path
          id="road-a"
          d="M-60 150 C 180 150, 240 60, 430 60 S 700 190, 900 190 S 1140 120, 1270 120"
        />
        <path
          id="road-b"
          d="M-60 380 C 160 380, 220 470, 420 470 S 660 330, 880 330 S 1120 420, 1270 420"
        />
        <path
          id="road-c"
          d="M-60 600 C 220 600, 300 540, 520 540 S 820 640, 1040 640 S 1200 580, 1270 580"
        />

        <linearGradient id="road-fade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fff" stopOpacity="0" />
          <stop offset="18%" stopColor="#fff" stopOpacity="1" />
          <stop offset="82%" stopColor="#fff" stopOpacity="1" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id="road-mask">
          <rect width="1200" height="700" fill="url(#road-fade)" />
        </mask>
      </defs>

      <g mask="url(#road-mask)">
        {(['road-a', 'road-b', 'road-c'] as const).map((id) => (
          <g key={id}>
            {/* The asphalt */}
            <use
              href={`#${id}`}
              stroke="rgb(255 255 255 / .055)"
              strokeWidth="26"
              strokeLinecap="round"
            />
            {/* The centre line, dashed and crawling, so the road itself
                reads as moving even between vehicles. */}
            <use
              href={`#${id}`}
              stroke="rgb(255 255 255 / .16)"
              strokeWidth="2"
              strokeDasharray="14 20"
              strokeLinecap="round"
              className="road-dashes"
            />
          </g>
        ))}

        {/* Traffic. Durations differ so they never line up into a pattern. */}
        <Vehicle road="road-a" kind="car" tint="#f5d458" dur="26s" begin="0s" />
        <Vehicle road="road-a" kind="bike" tint="#1d9c9c" dur="19s" begin="-11s" />
        <Vehicle road="road-b" kind="van" tint="#4a7cb8" dur="31s" begin="-6s" />
        <Vehicle road="road-b" kind="car" tint="#fae08a" dur="23s" begin="-17s" />
        <Vehicle road="road-c" kind="car" tint="#2f5d96" dur="34s" begin="-3s" />
        <Vehicle road="road-c" kind="bike" tint="#f5d458" dur="27s" begin="-19s" />
      </g>
    </svg>
  );
}

/**
 * One vehicle riding one road.
 *
 * rotate="auto" turns it to face along the curve, which is what sells the
 * illusion — without it they slide sideways through the bends.
 */
function Vehicle({
  road,
  kind,
  tint,
  dur,
  begin,
}: {
  road: string;
  kind: 'car' | 'van' | 'bike';
  tint: string;
  dur: string;
  /** Negative values start it part-way along, so the road begins full. */
  begin: string;
}) {
  return (
    <g className="road-vehicle" opacity="0.9">
      <animateMotion dur={dur} begin={begin} repeatCount="indefinite" rotate="auto">
        <mpath href={`#${road}`} />
      </animateMotion>
      {kind === 'car' ? <Car tint={tint} /> : kind === 'van' ? <Van tint={tint} /> : <Bike tint={tint} />}
    </g>
  );
}

/* Drawn around 0,0 so animateMotion puts the centre on the path. */

function Car({ tint }: { tint: string }) {
  return (
    <g transform="translate(-17 -8)">
      <rect x="0" y="4" width="34" height="11" rx="4.5" fill={tint} />
      <path d="M7 4 L11 -1.5 H23 L27 4 Z" fill={tint} opacity=".75" />
      <rect x="11.5" y="-0.5" width="11" height="4" rx="1.5" fill="#0b1a2e" opacity=".45" />
      <circle cx="9" cy="15.5" r="3" fill="#0b1a2e" />
      <circle cx="25" cy="15.5" r="3" fill="#0b1a2e" />
      {/* Headlight glow, so it reads at night */}
      <circle cx="33" cy="9" r="2.5" fill="#fff" opacity=".5" />
    </g>
  );
}

function Van({ tint }: { tint: string }) {
  return (
    <g transform="translate(-21 -10)">
      <rect x="0" y="0" width="30" height="16" rx="3.5" fill={tint} />
      <path d="M30 5 H37 L41 10 V16 H30 Z" fill={tint} opacity=".8" />
      <rect x="31.5" y="6.5" width="6" height="4" rx="1" fill="#0b1a2e" opacity=".45" />
      <circle cx="9" cy="16.5" r="3.2" fill="#0b1a2e" />
      <circle cx="33" cy="16.5" r="3.2" fill="#0b1a2e" />
    </g>
  );
}

function Bike({ tint }: { tint: string }) {
  return (
    <g transform="translate(-11 -7)">
      <circle cx="4" cy="11" r="4" stroke={tint} strokeWidth="1.6" fill="none" />
      <circle cx="19" cy="11" r="4" stroke={tint} strokeWidth="1.6" fill="none" />
      <path
        d="M4 11 L10 5 H15 L19 11 M10 5 L13 11"
        stroke={tint}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <circle cx="12.5" cy="2.5" r="2.4" fill={tint} opacity=".85" />
    </g>
  );
}
