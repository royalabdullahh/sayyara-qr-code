/**
 * A city road network with traffic, filling the hero.
 *
 * Modelled on the reference: thick grey roads winding across the whole
 * area with dashed centre lines, and small flat-illustration vehicles
 * driving along them.
 *
 * Pure SVG and SMIL. No image request, no JavaScript, and the browser
 * runs the motion on the compositor. Decorative, so aria-hidden; the
 * vehicles are hidden entirely under prefers-reduced-motion, because SMIL
 * cannot be paused from CSS.
 */

/** Each road, and the traffic on it. */
const ROADS = [
  {
    id: 'r1',
    d: 'M-80 108 C 120 108, 180 24, 360 24 S 620 170, 790 170 S 1020 70, 1280 70',
    traffic: [
      { kind: 'taxi', dur: 24, begin: 0 },
      { kind: 'bike', dur: 17, begin: -9 },
    ],
  },
  {
    id: 'r2',
    d: 'M-80 300 C 90 300, 150 210, 330 210 S 540 360, 700 360 S 900 250, 1060 250 S 1210 320, 1280 320',
    traffic: [
      { kind: 'van', dur: 30, begin: -5 },
      { kind: 'car', dur: 21, begin: -14 },
    ],
  },
  {
    id: 'r3',
    d: 'M-80 470 C 160 470, 240 560, 450 560 S 700 430, 900 430 S 1120 520, 1280 520',
    traffic: [
      { kind: 'car', dur: 27, begin: -3 },
      { kind: 'taxi', dur: 19, begin: -12 },
    ],
  },
  {
    id: 'r4',
    d: 'M-80 640 C 200 640, 300 700, 540 700 S 840 620, 1050 620 S 1220 660, 1280 660',
    traffic: [{ kind: 'van', dur: 33, begin: -17 }],
  },
  // Two vertical connectors, so it reads as a network rather than stripes.
  {
    id: 'r5',
    d: 'M250 -40 C 250 80, 210 140, 210 260 S 265 400, 265 520 S 230 640, 230 760',
    traffic: [{ kind: 'bike', dur: 23, begin: -7 }],
  },
  {
    id: 'r6',
    d: 'M940 -40 C 940 90, 985 150, 985 280 S 930 420, 930 560 S 970 680, 970 780',
    traffic: [{ kind: 'car', dur: 29, begin: -15 }],
  },
] as const;

export function RoadTraffic({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1200 740"
      className={className}
      fill="none"
      aria-hidden
      focusable="false"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        {ROADS.map((r) => (
          <path key={r.id} id={r.id} d={r.d} />
        ))}

        {/* Fades the network out at the edges, so roads do not stop dead. */}
        <radialGradient id="rt-fade" cx="50%" cy="46%" r="72%">
          <stop offset="0%" stopColor="#fff" stopOpacity="1" />
          <stop offset="62%" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id="rt-mask">
          <rect width="1200" height="740" fill="url(#rt-fade)" />
        </mask>
      </defs>

      <g mask="url(#rt-mask)">
        {ROADS.map((r) => (
          <g key={r.id}>
            {/* Asphalt: a wide stroke, with a darker edge under it so the
                road has a kerb rather than floating. */}
            <use href={`#${r.id}`} stroke="#0a1526" strokeWidth="30" strokeLinecap="round" />
            <use href={`#${r.id}`} stroke="#8e97a8" strokeWidth="24" strokeLinecap="round" opacity=".30" />
            {/* The dashed centre line, crawling. */}
            <use
              href={`#${r.id}`}
              stroke="#e8eefb"
              strokeWidth="2.5"
              strokeDasharray="16 22"
              strokeLinecap="round"
              opacity=".55"
              className="road-dashes"
            />
          </g>
        ))}

        {ROADS.flatMap((r) =>
          r.traffic.map((t, i) => (
            <g key={`${r.id}-${i}`} className="road-vehicle">
              <animateMotion
                dur={`${t.dur}s`}
                begin={`${t.begin}s`}
                repeatCount="indefinite"
                rotate="auto"
              >
                <mpath href={`#${r.id}`} />
              </animateMotion>
              <Vehicle kind={t.kind} />
            </g>
          )),
        )}
      </g>
    </svg>
  );
}

function Vehicle({ kind }: { kind: 'car' | 'taxi' | 'van' | 'bike' }) {
  if (kind === 'taxi') return <Taxi />;
  if (kind === 'van') return <Van />;
  if (kind === 'bike') return <Bike />;
  return <Car />;
}

/*
 * Drawn around 0,0 so animateMotion centres them on the path, and facing
 * +x so rotate="auto" points them along it.
 */

function Car() {
  return (
    <g transform="translate(-19 -10)">
      <rect x="0" y="6" width="38" height="13" rx="5" fill="#59c9a5" />
      <path d="M8 6 L13 -1 H27 L32 6 Z" fill="#7fd9bc" />
      <rect x="14" y="0.5" width="12" height="5" rx="1.5" fill="#eaf4f1" />
      <circle cx="10" cy="19" r="3.4" fill="#111c2e" />
      <circle cx="28" cy="19" r="3.4" fill="#111c2e" />
      <rect x="34" y="10" width="4" height="3" rx="1.5" fill="#fde9a8" />
    </g>
  );
}

function Taxi() {
  return (
    <g transform="translate(-19 -11)">
      <rect x="0" y="7" width="38" height="13" rx="5" fill="#f5d458" />
      <path d="M8 7 L13 0 H27 L32 7 Z" fill="#fae08a" />
      <rect x="14" y="1.5" width="12" height="5" rx="1.5" fill="#fffaf0" />
      {/* The roof sign: what makes it read as a taxi at this size. */}
      <rect x="15" y="-3.5" width="9" height="4" rx="1.5" fill="#0b1a2e" />
      <circle cx="10" cy="20" r="3.4" fill="#111c2e" />
      <circle cx="28" cy="20" r="3.4" fill="#111c2e" />
      <rect x="34" y="11" width="4" height="3" rx="1.5" fill="#fff6d9" />
    </g>
  );
}

function Van() {
  return (
    <g transform="translate(-23 -11)">
      <rect x="0" y="0" width="30" height="19" rx="4" fill="#d9734a" />
      <path d="M30 6 H38 L44 12 V19 H30 Z" fill="#e58a63" />
      <rect x="32" y="7.5" width="7" height="5" rx="1.5" fill="#fdf1ea" />
      <rect x="3" y="3" width="24" height="3" rx="1.5" fill="#fdf1ea" opacity=".55" />
      <circle cx="10" cy="19.5" r="3.6" fill="#111c2e" />
      <circle cx="36" cy="19.5" r="3.6" fill="#111c2e" />
    </g>
  );
}

function Bike() {
  return (
    <g transform="translate(-13 -8)">
      <circle cx="5" cy="13" r="4.6" stroke="#4a7cb8" strokeWidth="2" fill="none" />
      <circle cx="22" cy="13" r="4.6" stroke="#4a7cb8" strokeWidth="2" fill="none" />
      <path
        d="M5 13 L12 6 H17 L22 13 M12 6 L15.5 13"
        stroke="#4a7cb8"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <circle cx="14.5" cy="2.5" r="2.8" fill="#4a7cb8" />
    </g>
  );
}
