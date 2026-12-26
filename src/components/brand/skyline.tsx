/**
 * The Riyadh skyline, with the Kingdom Centre's opening and the Al Faisaliah
 * spire recognisable in outline. Decorative, so it carries no alt text; it
 * sits behind the hero as a silhouette and must never be mirrored.
 */
export function Skyline({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1440 240"
      preserveAspectRatio="none"
      className={className}
      aria-hidden
      focusable="false"
    >
      <g fill="currentColor">
        {/* left cluster */}
        <rect x="0" y="150" width="70" height="90" />
        <rect x="74" y="120" width="46" height="120" />
        <rect x="124" y="168" width="58" height="72" />
        <rect x="186" y="104" width="38" height="136" />
        <rect x="228" y="150" width="64" height="90" />
        <rect x="296" y="132" width="42" height="108" />

        {/* Al Faisaliah: tapered tower with a ball near the top */}
        <path d="M372 240 L386 86 L402 86 L416 240 Z" />
        <circle cx="394" cy="78" r="13" />
        <rect x="392" y="40" width="4" height="30" />

        <rect x="432" y="158" width="54" height="82" />
        <rect x="492" y="126" width="40" height="114" />
        <rect x="538" y="170" width="66" height="70" />

        {/* Kingdom Centre: two legs joined by a bridge, with the opening */}
        <path d="M648 240 L660 54 L688 54 L688 240 Z" />
        <path d="M740 240 L740 54 L768 54 L780 240 Z" />
        <path d="M660 54 Q714 6 768 54 L768 78 Q714 34 660 78 Z" />

        <rect x="806" y="140" width="48" height="100" />
        <rect x="860" y="176" width="70" height="64" />
        <rect x="936" y="112" width="36" height="128" />
        <rect x="978" y="156" width="58" height="84" />
        <rect x="1042" y="134" width="44" height="106" />
        <rect x="1092" y="180" width="76" height="60" />
        <rect x="1174" y="144" width="40" height="96" />
        <rect x="1220" y="118" width="52" height="122" />
        <rect x="1278" y="164" width="68" height="76" />
        <rect x="1352" y="138" width="88" height="102" />
      </g>
    </svg>
  );
}
