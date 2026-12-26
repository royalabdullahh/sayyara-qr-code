/**
 * The hero image: a car seen from the front three-quarter view at night,
 * with the SAYYARAQR tag on the windscreen.
 *
 * Drawn as one SVG rather than assembled from CSS boxes, because a car
 * needs curves; stacked rectangles read as furniture. Decorative, so the
 * alt text lives on the wrapper in the hero.
 */
export function WindscreenScene({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 520 420" className={className} aria-hidden focusable="false">
      <defs>
        <linearGradient id="sq-glass" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#8fb4e6" stopOpacity="0.30" />
          <stop offset="0.45" stopColor="#3d6396" stopOpacity="0.16" />
          <stop offset="1" stopColor="#13243f" stopOpacity="0.46" />
        </linearGradient>
        <linearGradient id="sq-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a4572" />
          <stop offset="1" stopColor="#0d1a2e" />
        </linearGradient>
        <linearGradient id="sq-bonnet" x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0" stopColor="#223a62" />
          <stop offset="1" stopColor="#0b1526" />
        </linearGradient>
        <linearGradient id="sq-streak" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <clipPath id="sq-glass-clip">
          <path d="M126 52 Q258 34 394 52 L430 214 Q258 196 90 214 Z" />
        </clipPath>
      </defs>

      {/* roof line above the glass */}
      <path d="M118 56 Q258 32 402 56 L396 40 Q258 18 124 40 Z" fill="url(#sq-body)" />

      {/* the windscreen */}
      <path d="M126 52 Q258 34 394 52 L430 214 Q258 196 90 214 Z" fill="url(#sq-glass)" />
      <path
        d="M126 52 Q258 34 394 52 L430 214 Q258 196 90 214 Z"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.14"
        strokeWidth="2"
      />

      {/* light raking across the glass */}
      <g clipPath="url(#sq-glass-clip)">
        <path d="M150 30 L250 30 L140 240 L40 240 Z" fill="url(#sq-streak)" />
        <path d="M300 26 L336 26 L250 244 L214 244 Z" fill="#ffffff" opacity="0.05" />
      </g>

      {/* A-pillars */}
      <path d="M126 52 L90 214 L58 214 L104 46 Z" fill="url(#sq-body)" />
      <path d="M394 52 L430 214 L462 214 L416 46 Z" fill="url(#sq-body)" />

      {/* rear-view mirror */}
      <rect x="236" y="48" width="48" height="17" rx="7" fill="#17294a" />
      <rect x="254" y="42" width="12" height="9" rx="3" fill="#101e35" />

      {/* wipers at rest */}
      <path
        d="M120 206 L268 190"
        stroke="#060e1a"
        strokeOpacity="0.75"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M272 206 L404 192"
        stroke="#060e1a"
        strokeOpacity="0.6"
        strokeWidth="5"
        strokeLinecap="round"
      />

      {/* bonnet sweeping away from the glass */}
      <path d="M90 214 Q258 196 430 214 L472 300 Q258 272 48 300 Z" fill="url(#sq-bonnet)" />
      {/* bonnet crease, which is what makes it read as metal */}
      <path
        d="M150 232 Q258 218 372 232"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.09"
        strokeWidth="2"
      />
      <path
        d="M120 262 Q258 244 402 262"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.06"
        strokeWidth="2"
      />

      {/* front wings and the nose of the car */}
      <path
        d="M48 300 Q258 272 472 300 L486 352 Q258 324 34 352 Z"
        fill="#0a1424"
      />
      {/* headlight glow */}
      <ellipse cx="86" cy="324" rx="34" ry="11" fill="#f5d458" opacity="0.18" />
      <ellipse cx="434" cy="324" rx="34" ry="11" fill="#f5d458" opacity="0.14" />
      <ellipse cx="86" cy="324" rx="17" ry="5" fill="#f8e187" opacity="0.55" />
      <ellipse cx="434" cy="324" rx="17" ry="5" fill="#f8e187" opacity="0.45" />
    </svg>
  );
}
