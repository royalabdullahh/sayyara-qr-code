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
    d: 'M-80 128 C 120 128, 180 36, 360 36 S 620 196, 790 196 S 1020 84, 1280 84',
    traffic: [
      { kind: 'taxi', dur: 41, begin: 0 },
      { kind: 'bike', dur: 29, begin: -9 },
    ],
  },
  {
    id: 'r2',
    d: 'M-80 338 C 90 338, 150 240, 330 240 S 540 404, 700 404 S 900 282, 1060 282 S 1210 358, 1280 358',
    traffic: [
      { kind: 'van', dur: 51, begin: -5 },
      { kind: 'car', dur: 36, begin: -14 },
    ],
  },
  {
    id: 'r3',
    d: 'M-80 530 C 160 530, 240 628, 450 628 S 700 486, 900 486 S 1120 584, 1280 584',
    traffic: [
      { kind: 'car', dur: 46, begin: -3 },
      { kind: 'taxi', dur: 32, begin: -12 },
    ],
  },
  {
    id: 'r4',
    d: 'M-80 700 C 200 700, 300 772, 540 772 S 840 682, 1050 682 S 1220 726, 1280 726',
    traffic: [{ kind: 'van', dur: 56, begin: -17 }],
  },
  // Two vertical connectors, so it reads as a network rather than stripes.
  {
    id: 'r5',
    d: 'M250 -40 C 250 80, 210 140, 210 260 S 265 400, 265 520 S 230 640, 230 760',
    traffic: [{ kind: 'bike', dur: 39, begin: -7 }],
  },
  {
    id: 'r6',
    d: 'M940 -40 C 940 90, 985 150, 985 280 S 930 420, 930 560 S 970 680, 970 780',
    traffic: [{ kind: 'car', dur: 49, begin: -15 }],
  },
] as const;

export function RoadTraffic({
  className,
  /**
   * A narrower window on the same network.
   *
   * The viewBox is wide, and `slice` crops it hard on a phone — only one
   * road survived, at a scale far too large. A narrower window keeps
   * three or four of them and shrinks everything to suit the screen.
   */
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <svg
      viewBox={compact ? '120 0 900 740' : '0 0 1200 740'}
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
            {/*
             * Asphalt in a soft blue rather than grey, so it belongs to
             * the palette instead of reading as a neutral smudge. The
             * kerb underneath is a deeper shade of the same blue.
             */}
            <use href={`#${r.id}`} stroke="#2f5d96" strokeWidth="30" strokeLinecap="round" opacity=".085" />
            <use href={`#${r.id}`} stroke="#4a7cb8" strokeWidth="24" strokeLinecap="round" opacity=".10" />
            {/* The dashed centre line, crawling. */}
            <use
              href={`#${r.id}`}
              stroke="#2f5d96"
              strokeWidth="2.5"
              strokeDasharray="16 22"
              strokeLinecap="round"
              opacity=".22"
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
    <g transform="translate(-21 -11)">
      {/* Shadow on the road, so it sits in the scene. */}
      <ellipse cx="21" cy="21" rx="19" ry="3" fill="#0b1a2e" opacity=".14" />
      {/* Lower body */}
      <path
        d="M1 13 Q1 8 6 7.5 L13 7 L17 1.5 Q18 0 20 0 H28 Q30 0 31 1.5 L35 7 L39 8 Q42 8.5 42 13 V17 Q42 19 40 19 H3 Q1 19 1 17 Z"
        fill="#59c9a5"
      />
      {/* Cabin glass */}
      <path d="M14 7 L17.5 2.5 H28 L31 7 Z" fill="#dff5ee" opacity=".92" />
      <path d="M21.5 2.5 V7" stroke="#59c9a5" strokeWidth=".7" />
      {/* Side crease, which is what makes a flat shape read as a car. */}
      <path d="M3 12.5 H40" stroke="#3faa88" strokeWidth=".8" opacity=".7" />
      {/* Wheels with hubs */}
      <circle cx="11" cy="19" r="3.8" fill="#16243a" />
      <circle cx="11" cy="19" r="1.5" fill="#9fb4cc" />
      <circle cx="32" cy="19" r="3.8" fill="#16243a" />
      <circle cx="32" cy="19" r="1.5" fill="#9fb4cc" />
      {/* Lamps */}
      <rect x="39.5" y="10.5" width="3" height="2.6" rx="1.3" fill="#fff3c4" />
      <rect x="0.6" y="10.5" width="2.4" height="2.4" rx="1.2" fill="#e8705f" />
    </g>
  );
}

function Taxi() {
  return (
    <g transform="translate(-21 -13)">
      <ellipse cx="21" cy="23" rx="19" ry="3" fill="#0b1a2e" opacity=".14" />
      <path
        d="M1 15 Q1 10 6 9.5 L13 9 L17 3.5 Q18 2 20 2 H28 Q30 2 31 3.5 L35 9 L39 9.5 Q42 10 42 15 V19 Q42 21 40 21 H3 Q1 21 1 19 Z"
        fill="#f5d458"
      />
      <path d="M14 9 L17.5 4.5 H28 L31 9 Z" fill="#fffaf0" opacity=".95" />
      <path d="M21.5 4.5 V9" stroke="#f5d458" strokeWidth=".7" />
      {/* Roof sign and chequer band: what says "taxi" at this size. */}
      <rect x="17" y="-0.5" width="9" height="3.4" rx="1.4" fill="#0b1a2e" />
      <g fill="#0b1a2e" opacity=".85">
        <rect x="6" y="13" width="2.6" height="2" />
        <rect x="11.2" y="13" width="2.6" height="2" />
        <rect x="16.4" y="13" width="2.6" height="2" />
        <rect x="21.6" y="13" width="2.6" height="2" />
        <rect x="26.8" y="13" width="2.6" height="2" />
        <rect x="32" y="13" width="2.6" height="2" />
      </g>
      <circle cx="11" cy="21" r="3.8" fill="#16243a" />
      <circle cx="11" cy="21" r="1.5" fill="#9fb4cc" />
      <circle cx="32" cy="21" r="3.8" fill="#16243a" />
      <circle cx="32" cy="21" r="1.5" fill="#9fb4cc" />
      <rect x="39.5" y="12.5" width="3" height="2.6" rx="1.3" fill="#fff8de" />
    </g>
  );
}

function Van() {
  return (
    <g transform="translate(-25 -12)">
      <ellipse cx="25" cy="23" rx="22" ry="3" fill="#0b1a2e" opacity=".14" />
      {/* Box body */}
      <rect x="1" y="2" width="31" height="19" rx="3" fill="#d9734a" />
      {/* Cab */}
      <path d="M32 8 H40 Q42 8 43 9.5 L46 14 Q47 15 47 17 V21 H32 Z" fill="#e58a63" />
      <path d="M33.5 9.5 H39.5 L43 14 H33.5 Z" fill="#fdeee6" opacity=".92" />
      {/* A band across the box, where a livery would go. */}
      <rect x="3" y="7" width="27" height="3.4" rx="1.7" fill="#fdf1ea" opacity=".6" />
      <rect x="3" y="12.5" width="18" height="2.2" rx="1.1" fill="#fdf1ea" opacity=".35" />
      <circle cx="11" cy="21" r="4" fill="#16243a" />
      <circle cx="11" cy="21" r="1.6" fill="#9fb4cc" />
      <circle cx="39" cy="21" r="4" fill="#16243a" />
      <circle cx="39" cy="21" r="1.6" fill="#9fb4cc" />
      <rect x="44.6" y="15" width="2.6" height="2.4" rx="1.2" fill="#fff3c4" />
    </g>
  );
}

function Bike() {
  return (
    <g transform="translate(-15 -10)">
      <ellipse cx="15" cy="19" rx="12" ry="2.2" fill="#0b1a2e" opacity=".12" />
      {/* Wheels */}
      <circle cx="5.5" cy="15" r="4.8" stroke="#4a7cb8" strokeWidth="1.8" fill="none" />
      <circle cx="24.5" cy="15" r="4.8" stroke="#4a7cb8" strokeWidth="1.8" fill="none" />
      <circle cx="5.5" cy="15" r="1.2" fill="#4a7cb8" />
      <circle cx="24.5" cy="15" r="1.2" fill="#4a7cb8" />
      {/* Frame, fairing and bars */}
      <path
        d="M5.5 15 L12 8 H18 L24.5 15 M12 8 L16 15 M18 8 L21 4.5"
        stroke="#4a7cb8"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <path d="M17 7 Q22 6 23 10 L20 11 Z" fill="#4a7cb8" opacity=".55" />
      {/* Rider */}
      <circle cx="14.5" cy="3" r="2.9" fill="#1a3154" />
      <path d="M14.5 6 Q13 9 15 11" stroke="#1a3154" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    </g>
  );
}
