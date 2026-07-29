# Design System — Qianzhu / L Noir

## Product Context

- **What this is:** A personal knowledge, product, and systems portfolio powered by Notion.
- **Who it is for:** Collaborators, hiring teams, community peers, and readers following Qianzhu's work.
- **Project type:** Editorial personal site with portfolio and knowledge archive behavior.

## Genre

Editorial. The surface is an investigative index: visitors should be able to
scan evidence, understand the person behind it, and open a record without
waiting for the page to perform.

## Macrostructure Family

- **Marketing / home:** Index-First — identity preface, practice index, field evidence, subject profile, writing archive, statement close.
- **App / dashboard:** Workbench — function first, no atmospheric enrichment.
- **Content / article:** Long Document — reading measure, restrained marginal metadata, no scroll reveals.

## Aesthetic Direction

- **Direction:** Investigative editorial noir.
- **Decoration level:** Intentional — paper grain, evidence labels, rules, monochrome photography, and restrained vignettes.
- **Mood:** Cerebral, observant, slightly unsettling, and precise. Inspired by L's investigative posture without turning the site into character merchandise.
- **Reference:** The user-provided L poster and Hubtown's immersive interaction density.

## Typography

- **Display/Hero:** Roman condensed sans for headings. Georgia Italic is reserved for the isolated `L` wordmark only and never used as heading emphasis.
- **Body:** PingFang SC / Microsoft YaHei / system sans for durable Chinese readability.
- **UI/Labels:** System monospace for case numbers, metadata, timestamps, and controls.
- **Scale:** Wordmark 144–320px; display capped at 84px; h2 36–72px; h3 24–48px; body 16–20px; UI labels 10–12px.
- **Rule:** Display headings are always roman. The italic `L` is a logo glyph, not a heading style.

## Color

- **Approach:** Strictly restrained monochrome.
- **Ink:** `oklch(15.2% 0.004 95)`
- **Carbon:** `oklch(18.5% 0.004 95)`
- **Graphite:** `oklch(25% 0.005 95)`
- **Smoke:** `oklch(52% 0.006 95)`
- **Bone:** `oklch(80.5% 0.006 95)`
- **Paper:** `oklch(94.6% 0.006 95)`
- **White:** `oklch(98% 0.004 95)`
- Color is reserved for semantic system states outside the branded editorial surface.

## Spacing

- **Base unit:** 4px.
- **Density:** Spacious headings and section boundaries; compact metadata and evidence rows.
- **Scale:** 4, 8, 12, 18, 24, 32, 48, 64, 96, 128px.

## Layout

- **Approach:** Creative editorial within a strict evidence-grid frame.
- **Grid:** 12-column desktop, 6-column tablet, stacked mobile.
- **Max width:** 1440px for immersive sections; 980px for article reading.
- **Radius:** 0 by default. Pills are limited to unavoidable status controls.

## Motion

- **Approach:** Native scrolling and immediate content. Motion clarifies state; it does not stage reading.
- **Easing:** `--ease-out`, `--ease-in`, and `--ease-in-out` from `tokens.css`.
- **Duration:** 120ms press feedback, 220ms state changes, 420ms maximum first-visit intro.
- Every viewport uses native platform scrolling. No Lenis, scroll-jacking, parallax, drag-only navigation, or section-by-section fade-up.
- The practice ticker may move automatically and pauses on hover/focus. Case changes crossfade; metrics count once.
- Always support `prefers-reduced-motion`; the site must remain complete without canvas animation.

## Microinteractions Stance

- Success is silent; visible state change is the confirmation.
- Focus rings appear instantly and remain visible.
- Tab controls support arrow keys and keep focus without scroll jumps.
- Interactive labels remain on one line; touch targets are at least 44px.

## CTA Voice

- **Primary:** square, hairline outline, specific verb, no gradient and no pill.
- **Secondary:** typographic link with one underline and a directional arrow.

## What Pages Must Share

- `L / 千逐` wordmark and the warm monochrome palette.
- Display, body, and mono roles defined in `tokens.css`.
- Hairline dividers, square controls, native scrolling, and visible focus states.
- Anonymous evidence imagery: projects, events, diagrams, and records rather than portraits.

## What Pages May Differ On

- Home may use the supplied L poster as a low-contrast atmosphere layer.
- Article pages are typography-first and omit cinematic enrichment.
- Dashboard pages prioritize utility and may omit the wordmark-scale display moment.

## Image Treatment

- Grayscale, elevated contrast, dark edge falloff, evidence labels.
- The public personal profile is anonymous by default: use typographic identity cards, project artifacts, event graphics, and open-source evidence instead of identifiable portraits.
- Article covers never introduce brand color.
- The supplied L poster is a hero atmosphere layer, not primary content.

## Decisions Log

| Date       | Decision              | Rationale                                                                                                  |
| ---------- | --------------------- | ---------------------------------------------------------------------------------------------------------- |
| 2026-07-29 | Created L Noir system | Translate the requested Death Note L association into a maintainable, distinctive personal brand language. |
| 2026-07-29 | Light motion and anonymous profile | Remove drag-dependent navigation, keep native touch scrolling, shorten desktop damping, and replace identifiable portraits with public-work evidence. |
| 2026-07-29 | Hallmark Index-First pass | Remove hidden scroll reveals, Lenis damping, decorative orbit loops, and repeated section eyebrows; make content immediate and controls keyboard-complete. |

## Exports

`tokens.css` at the project root is the source of truth and is imported by
`pages/_app.js`.

### tokens.css

```css
:root {
  --color-paper: oklch(94.6% 0.006 95);
  --color-paper-2: oklch(90.8% 0.007 95);
  --color-ink: oklch(15.2% 0.004 95);
  --color-carbon: oklch(18.5% 0.004 95);
  --color-rule: oklch(74% 0.006 95);
  --color-smoke: oklch(52% 0.006 95);
  --color-accent: oklch(67% 0.012 95);
  --color-focus: oklch(82% 0.025 95);
  --font-display: "Noto Sans SC", "Arial Narrow", sans-serif;
  --font-body: "Noto Sans SC", "PingFang SC", sans-serif;
  --font-outlier: ui-monospace, "SFMono-Regular", monospace;
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-in: cubic-bezier(0.7, 0, 0.84, 0);
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
  --dur-micro: 120ms;
  --dur-short: 220ms;
  --dur-long: 420ms;
}
```

### Tailwind v4 `@theme`

```css
@theme {
  --color-paper: oklch(94.6% 0.006 95);
  --color-paper-2: oklch(90.8% 0.007 95);
  --color-ink: oklch(15.2% 0.004 95);
  --color-carbon: oklch(18.5% 0.004 95);
  --color-rule: oklch(74% 0.006 95);
  --color-smoke: oklch(52% 0.006 95);
  --color-accent: oklch(67% 0.012 95);
  --color-focus: oklch(82% 0.025 95);
  --font-display: "Noto Sans SC", "Arial Narrow", sans-serif;
  --font-body: "Noto Sans SC", "PingFang SC", sans-serif;
  --font-outlier: ui-monospace, "SFMono-Regular", monospace;
  --spacing-md: 1rem;
  --spacing-xl: 2.5rem;
  --text-md: 1.25rem;
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
}
```

### DTCG `tokens.json`

```json
{
  "$schema": "https://design-tokens.github.io/community-group/format/",
  "color": {
    "paper": { "$value": "oklch(94.6% 0.006 95)", "$type": "color" },
    "ink": { "$value": "oklch(15.2% 0.004 95)", "$type": "color" },
    "rule": { "$value": "oklch(74% 0.006 95)", "$type": "color" },
    "accent": { "$value": "oklch(67% 0.012 95)", "$type": "color" },
    "focus": { "$value": "oklch(82% 0.025 95)", "$type": "color" }
  },
  "font": {
    "display": { "$value": "Noto Sans SC, Arial Narrow, sans-serif", "$type": "fontFamily" },
    "body": { "$value": "Noto Sans SC, PingFang SC, sans-serif", "$type": "fontFamily" },
    "outlier": { "$value": "ui-monospace, SFMono-Regular, monospace", "$type": "fontFamily" }
  },
  "duration": {
    "micro": { "$value": "120ms", "$type": "duration" },
    "short": { "$value": "220ms", "$type": "duration" },
    "long": { "$value": "420ms", "$type": "duration" }
  }
}
```

### shadcn/ui CSS variables

```css
:root {
  --background: 94.6% 0.006 95;
  --foreground: 15.2% 0.004 95;
  --card: 90.8% 0.007 95;
  --card-foreground: 15.2% 0.004 95;
  --primary: 67% 0.012 95;
  --primary-foreground: 15.2% 0.004 95;
  --secondary: 90.8% 0.007 95;
  --secondary-foreground: 25% 0.005 95;
  --muted: 74% 0.006 95;
  --muted-foreground: 52% 0.006 95;
  --border: 74% 0.006 95;
  --input: 74% 0.006 95;
  --ring: 82% 0.025 95;
  --radius: 0;
}
```
