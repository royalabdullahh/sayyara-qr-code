# SAYYARAQR Code — Design System

Derived from `docs/reference/homepage-design.png` by sampling the real pixels.
Arabic is the default language, so every rule below is written right-to-left
first and mirrored for English.

## 1. Colour

| Token | Hex | Use |
|---|---|---|
| `--navy-950` | `#081423` | Deepest navy, footer base |
| `--navy-900` | `#0C1B2F` | Hero background |
| `--navy-800` | `#12203A` | Footer bar, dark cards |
| `--navy-700` | `#17294A` | Dark card hover |
| `--navy-600` | `#1E3A6B` | Icon navy |
| `--navy-500` | `#2B4E8C` | Links on light |
| `--gold-500` | `#F5D458` | Primary action, headline accent |
| `--gold-600` | `#DDB844` | Pressed / hover |
| `--gold-400` | `#F8E187` | Soft gold fill |
| `--gold-100` | `#FEF7DF` | Gold tint background |
| `--page` | `#FCFBFD` | Page background |
| `--surface` | `#F3F4FC` | Cards, soft panels |
| `--surface-2` | `#E8EAEC` | Chips, image frames |
| `--ink` | `#0C1B2F` | Body text |
| `--ink-muted` | `#5A6477` | Secondary text |
| `--line` | `#E3E6EF` | Borders, dividers |
| `--success` | `#25D366` | WhatsApp green |
| `--danger` | `#D64545` | Errors, emergency |

Rule: **gold is only ever an action or an accent.** Never gold body text on
white — it fails contrast. Gold text appears only on navy.

## 2. Type

Arabic: **IBM Plex Sans Arabic**. Latin: **Plus Jakarta Sans**.
Both are variable, self-hosted via `next/font`, so there is no layout shift.

| Step | Size / line | Weight | Use |
|---|---|---|---|
| `display` | 56 / 1.05 | 800 | Hero headline (desktop) |
| `h1` | 40 / 1.1 | 800 | Section titles |
| `h2` | 30 / 1.2 | 700 | Sub-sections |
| `h3` | 22 / 1.3 | 700 | Card titles |
| `body-lg` | 18 / 1.6 | 400 | Hero subtitle |
| `body` | 16 / 1.65 | 400 | Default |
| `small` | 14 / 1.5 | 400 | Captions, meta |
| `label` | 13 / 1.4 | 600 | Form labels, chips |

Mobile steps down one level: `display` becomes 34, `h1` 28, `h2` 22.
Arabic runs ~8% larger at the same step because the script needs the height.

## 3. Spacing and shape

- Spacing scale: 4, 8, 12, 16, 20, 24, 32, 40, 56, 72, 96, 128.
- Section vertical rhythm: 72 mobile, 112 desktop.
- Radius: `sm` 10, `md` 16, `lg` 22, `xl` 28, `pill` 999.
  Cards are `lg`. Buttons are `pill`. Images inside cards are `md`.
- Container: max 1200, side padding 20 mobile / 32 desktop.
- Shadow: one soft elevation only —
  `0 6px 24px -8px rgb(12 27 47 / 0.12)`, and a stronger
  `0 18px 48px -12px rgb(12 27 47 / 0.22)` for the hero card and modals.

## 4. Components

Buttons (`pill`, 48 tall, 52 on hero):
- **primary** — gold bg, navy text, no border.
- **secondary** — navy bg, white text.
- **ghost** — transparent, navy text, 1px `--line` border.
- **link** — navy text, underline on hover.
Each has `:hover` (−6% lightness), `:active` (scale .98) and a 2px gold
focus ring offset by 2px. The arrow in a button flips direction in Arabic.

Other components: Card, StatCard, Badge, Chip, Input, Textarea, Select,
PhoneInput (Saudi `+966`, shows `5X XXX XXXX`), PlateInput (3 Arabic or
Latin letters + up to 4 digits, both scripts side by side as on a real
Saudi plate), QuantityStepper, Accordion, Tabs, Dialog, Sheet, Toast,
Carousel, DataTable (server mode: sort, filter and page in the database),
Empty, Loading skeleton, and Error states.

## 5. Right-to-left

- `dir` is set on `<html>` from the locale; it is never hard-coded.
- Use logical properties only: `ps-*`/`pe-*`, `ms-*`/`me-*`, `start-*`/`end-*`.
  A physical `pl-*` or `left-*` in a commit is a bug.
- Icons that imply direction (arrows, chevrons, carousel controls) are
  mirrored with `rtl:-scale-x-100`. Logos, QR codes, play buttons and
  product photos are **not** mirrored.
- Numbers, prices, phone numbers and plates stay left-to-right inside an
  Arabic sentence, wrapped so they do not reorder.
- Prices read `49 ر.س` in Arabic and `SAR 49` in English.

## 6. Depth, gradient and glass

The page sits on warm paper (`bg-paper`): the cream ground plus a gold
bloom top-right and a cool one on the left. Sections alternate between
that paper and a deep navy block, each with its own radial blooms, so the
page reads as layers rather than a stack of boxes.

- `glass` — frosted white panel over the paper (trust bar, accordion).
- `glass-dark` — frosted panel over navy (hero chips, privacy tiles).
- `ring-gradient` — a hairline gradient border, gold fading to navy.
- `bg-dots` — the faint dot grid behind the flow section.
- `text-gradient` — gold gradient fill, for the hero's second line.

Cards carry a soft category tint (`from-[#eef3fc] to-white` and friends)
rather than flat white, and lift on hover with `--shadow-lift`.

## 7. Motion

Durations 150ms (hover), 300ms (enter), 500ms (card and section).
Easing `--ease-out-soft`, or `--ease-spring` for a reply arriving.

- `reveal` — content fades and lifts as it scrolls in. It is **visible by
  default**: the hiding class is applied only once JavaScript has armed
  it, so a failed script never leaves the page blank.
- `float` — the hero car and the tag drift gently.
- `pulse-ring` — an expanding ring on live nodes.
- `draw` / `stroke-dashoffset` — the flow line grows as the section
  scrolls past, and each node lights when the line reaches it.

Everything respects `prefers-reduced-motion: reduce`, which forces
revealed content visible and drops transforms.

## 8. The flow section

"How it works" is a vertical S-curve. The spine is an SVG path with a
gold → navy → teal gradient, drawn by shortening `stroke-dashoffset`
against scroll progress. Cards alternate sides on desktop; on a phone the
spine is straight and every card sits to one side, because a curve has no
room at 390px. The whole thing mirrors with the writing direction.

## 9. Accessibility floor

- Text contrast ≥ 4.5:1, large text ≥ 3:1. Gold on navy passes; gold on
  white does not and is never used for text.
- Every interactive element reaches 44×44 on touch.
- Focus is always visible. Tab order follows reading order in both
  directions.
- Every image has a real alt in the active language; decorative art is
  `alt=""`.
