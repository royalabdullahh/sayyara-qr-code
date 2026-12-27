/**
 * Tag-type glyphs, drawn inline.
 *
 * The shared Icon component pulls in the whole lucide set, which this page
 * cannot afford. These are the five shapes the scan page can ever need,
 * drawn once, at about 400 bytes each.
 */

const PATHS: Record<string, string> = {
  car: 'M5 11l1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11m-14 0h14m-14 0a2 2 0 0 0-2 2v3h2m14-5a2 2 0 0 1 2 2v3h-2m-14 0v2h2v-2m0 0h10m0 0v2h2v-2M7.5 13.5h.01M16.5 13.5h.01',
  bike: 'M5.5 18.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm13 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-13-3h5l3-7m0 0h3.5l1.5 3m-5-3L9 8m5.5 7.5-2-5',
  door: 'M4 20h16M6 20V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v15M14 12.5h.01',
  key: 'M14.5 4a5.5 5.5 0 1 0 2.9 10.2L19 16h2v2h2v3h-4.5l-1.5-1.5A5.5 5.5 0 0 0 14.5 4Zm-1 4.5h.01',
  paw: 'M8 6.5a1.6 2.2 0 1 0 0 4.4 1.6 2.2 0 0 0 0-4.4Zm8 0a1.6 2.2 0 1 0 0 4.4 1.6 2.2 0 0 0 0-4.4ZM4.5 11.5a1.5 2 0 1 0 0 4 1.5 2 0 0 0 0-4Zm15 0a1.5 2 0 1 0 0 4 1.5 2 0 0 0 0-4ZM12 12.5c-2.5 0-4.5 2-4.5 4A2.5 2.5 0 0 0 10 19h4a2.5 2.5 0 0 0 2.5-2.5c0-2-2-4-4.5-4Z',
  tag: 'M3.5 12.5 11 5h8v8l-7.5 7.5a1.5 1.5 0 0 1-2.1 0l-5.9-5.9a1.5 1.5 0 0 1 0-2.1ZM15.5 8.5h.01',
};

export function Glyph({ name, className }: { name: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable="false"
    >
      <path d={PATHS[name] ?? PATHS.tag} />
    </svg>
  );
}

/**
 * The small picture beside each reason button.
 *
 * Reasons come from the database, so an unknown key has to render as
 * something — the dot is that something, rather than a missing box.
 */
const REASON_PATHS: Record<string, string> = {
  ban: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-6 15L18 6',
  lightbulb: 'M9 18h6m-5 3h4m-5-6a6 6 0 1 1 6 0c-.6.5-1 1.2-1 2H10c0-.8-.4-1.5-1-2Z',
  window: 'M4 4h16v16H4zM12 4v16M4 12h16',
  'door-open': 'M4 20h16M15 20V4.8a1 1 0 0 0-1.2-1l-6 1.3a1 1 0 0 0-.8 1V20M11 12.5h.01',
  tyre: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-5v5m0 8v5M3 12h5m8 0h5',
  droplet: 'M12 3.5 7.6 9a6 6 0 1 0 8.8 0L12 3.5Z',
  alert: 'M12 3.8 2.9 19.5h18.2L12 3.8Zm0 5.4v5m0 2.8h.01',
  truck: 'M3 6h11v10H3zM14 9h4l3 3v4h-7zM7 19.5a1.8 1.8 0 1 0 0-3.5 1.8 1.8 0 0 0 0 3.5Zm10 0a1.8 1.8 0 1 0 0-3.5 1.8 1.8 0 0 0 0 3.5Z',
  package: 'M12 3 3.5 7.5v9L12 21l8.5-4.5v-9L12 3Zm0 0v18m8.5-13.5L12 12 3.5 7.5',
  user: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4.5 20a7.5 7.5 0 0 1 15 0',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm5 12 4 4',
  message: 'M4 5h16v11H9l-5 4V5Z',
  siren: 'M12 3a5 5 0 0 0-5 5v5h10V8a5 5 0 0 0-5-5ZM4 16h16v4H4zM12 3V1M4.5 6 3 4.8M19.5 6 21 4.8',
};

export function ReasonGlyph({ name, className }: { name: string; className?: string }) {
  const d = REASON_PATHS[name];
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable="false"
    >
      {d ? <path d={d} /> : <circle cx="12" cy="12" r="3.5" />}
    </svg>
  );
}
