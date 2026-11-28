# ReflowCare Brand Design Guide

> Locked for the 10Alytics hackathon build + pitch.  
> Visual source of truth: `assets/brand/reflowcare-mark.svg` + `reflowcare-logo-full.svg`  
> Raster fallbacks: matching `.png` / `.jpg` · Stack: Next.js · Tailwind · **Lucide** · Recharts

---

## 1. Brand in one line

**ReflowCare** rebalances hospital capacity, medical supplies, and waste — calmly, clearly, with receipts.

Voice: crisp, clinical-ops, human. Not hypey AI. Not purple-glow startup.

---

## 2. Logo system

**Locked mark:** flowing teal **R** + **solid** red medical plus as superscript (not the hollow 4-bracket cross).

| Asset | File | Use |
|---|---|---|
| **Mark** | `assets/brand/reflowcare-mark.svg` / `.png` / `.jpg` | Favicon, app icon, avatar, watermark |
| **Wordmark** | `assets/brand/reflowcare-logo-full.svg` / `.png` / `.jpg` | Nav, pitch title slide, headers |
| **Preferred full** | `assets/brand/reflowcare-logo-preferred.svg` / `.png` / `.jpg` | Marketing / deck hero lockup |
| **Dark mark / wordmark** | `*-dark.svg` / `.png` / `.jpg` | Dark UI, night slides |

SVG fills are snapped to brand tokens only: `#004058` · `#D02125` · `#FFFFFF` (traced via vtracer from flat-quantized rasters).

### Rules
- Do **not** redraw the R or the red health-plus by hand in Figma/CSS — use the locked assets.
- The plus is a **solid** geometric medical cross (superscript on the R). Do not swap back to the hollow crosshair.
- Clear space: ≥ height of the R’s bowl on all sides.
- Minimum mark size: **24px** digital / **8mm** print.
- On dark surfaces use the dark variants (white wordmark, red plus unchanged).
- Never recolor the red plus. Never add drop shadows or gradients to the logo.

---

## 3. Color system (locked)

Sampled from the approved logo, then rounded for UI tokens.

### Core

| Token | Hex | RGB | Role |
|---|---|---|---|
| **`reflow-teal`** | `#004058` | `0, 64, 88` | Primary brand / wordmark / key CTAs |
| **`reflow-teal-deep`** | `#063242` | `6, 50, 66` | Text on light, dark surfaces |
| **`health-red`** | `#D02125` | `208, 33, 37` | Health cue, critical medical actions, logo plus |
| **`white`** | `#FFFFFF` | `255, 255, 255` | Default canvas |
| **`mist`** | `#F3F7F8` | `243, 247, 248` | App background / subtle panels |

### Supporting (product UI)

| Token | Hex | Role |
|---|---|---|
| **`eco-teal`** | `#0F8A7A` | SDG 12 / electricity·water·waste savings |
| **`signal-amber`** | `#D97706` | Watchdog warnings (burnout, wait cliff) |
| **`ok-green`** | `#15803D` | Success / approved / PO blocked successfully |
| **`slate-700`** | `#334155` | Body text |
| **`slate-500`** | `#64748B` | Secondary / captions |
| **`slate-200`** | `#E2E8F0` | Borders / dividers |
| **`slate-100`** | `#F1F5F9` | Hover / table zebra |

### Usage rules
- **Primary buttons:** `reflow-teal` fill, white text.
- **Destructive / clinical risk:** `health-red` — sparingly (expiry &lt; 7 days, unauthorized role, crash clock).
- **Eco ledger numbers:** `eco-teal`.
- **Never** use purple/violet as a brand color (avoid generic “AI startup” look; also distance from Qventus purple).
- Charts: teal family + amber + eco-teal; max 1 red series for risk.

### CSS variables

See `assets/brand/tokens.css` — import once in the app root.

---

## 4. Typography

| Role | Font | Weight | Notes |
|---|---|---|---|
| **Display / headings** | [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans) | 600–700 | Marketing + page heroes (`font-display`) |
| **UI / product** | [DM Sans](https://fonts.google.com/specimen/DM+Sans) | 400–600 | Body, nav, forms, metrics (`font-sans`) |
| **Code only** | [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono) | 400–600 | `code` / `pre` — not marketing eyebrows |
| **Logo wordmark** | Locked in logo asset | — | Do not recreate “Reflowcare” in live type for the logo |

Apple-inspired rules: **sentence case** everywhere; body **17px**; large display with tight tracking. Avoid uppercase micro-labels and mono “eyebrow” chrome.

**Type scale:**
- Marketing display: `text-5xl`–`text-7xl` semibold  
- App page title: `text-3xl`/`text-4xl` semibold  
- Section: `text-2xl`/`text-3xl`  
- Body: `17px` / relaxed  
- Caption / footnote: `13px` `slate-500`  
- Metric: large tabular nums in `font-sans` (`.metric-num`)

---

## 4b. Apple-inspired UI discipline (hackathon refresh)

- **Nav:** thin translucent bar, text links, underline/weight for active — no floating glass pill bars or chip-pill nav.
- **Layout:** full-bleed section bands + hairline separators; default away from bordered card grids.
- **Controls:** segmented controls (rect in mist track), list rows + chevrons, filled teal primary + ghost secondary.
- **Depth:** almost no shadows; soft blur only on sticky chrome.
- **Data layers:** L1/L2 as footnotes / one page legend — not badge wallpaper.
- **Primitives:** `web/src/components/ui/` — `PageHero`, `Section`, `SegmentedControl`, `ListRow`, `Metric`, `Footnote`, buttons.

**Blacklist:** uppercase micro-KPI labels, pill clusters, indigo status chips, dashed empty states, multi-shadow, `highlight-skew`, equal KPI wallpaper, “01 · Module” marketing tiles.

---

## 5. Iconography — where it comes from

**Primary library: [Lucide](https://lucide.dev)**  
Already specified in `AGENT_HANDOFF.md` for the Next.js app. Use Lucide for **all product UI icons**.

| Need | Lucide examples |
|---|---|
| Capacity / beds | `bed-double`, `building-2`, `layout-grid` |
| Flow / rebalance | `arrow-left-right`, `git-compare`, `route` |
| Supply / pharmacy | `package`, `pill`, `shopping-cart` |
| Expiry / risk | `timer`, `triangle-alert`, `shield-alert` |
| Eco / SDG 12 | `leaf`, `droplets`, `zap`, `recycle` |
| Autopilot / alerts | `bot`, `bell`, `message-circle` (WhatsApp path) |
| Roles / audit | `user-cog`, `scroll-text`, `badge-check` |

### Icon rules
- Stroke **1.75–2px**, rounded caps (Lucide defaults).
- Default color: `reflow-teal` or `slate-700`.
- `health-red` icons only for clinical/expiry danger.
- Do **not** mix Phosphor / Heroicons / Font Awesome in the product — one system.
- Custom brand mark (R + solid plus) is **logo only**, not a repeating UI glyph.

### Optional pitch / deck icons
If Lucide feels too thin on slides, use the same metaphors as **duotone Lucide** or simple custom SVGs in teal/red — still no random icon packs.

---

## 6. UI shape language

- Radius: **full** for primary CTAs; **10–12px** for segmented thumbs; avoid pill-everything elsewhere.
- Borders: hairline `rgb(0 64 88 / 12%)`. Prefer whitespace over boxes.
- Shadows: none on content; soft blur on sticky nav only.
- Charts: Recharts with brand palette; muted axes, no dashed grids, more whitespace.
- Motion: scroll fade/rise, number ticks, opacity hover — 150–550ms. No confetti.

---

## 7. Layout & product UX cues (from brief)

- First viewport / voter path: brand + one headline + one action (**Run Rescue**) — no dashboard clutter.
- Role lives in session menu (not a persistent three-pill switcher).
- Data layers: footnote / legend — never blend unlabeled.
- Receipts: typography-led certificate (label/value pairs), not KPI tile grids.
- Canvas: white default; mist only for rare inset wells.

---

## 8. Do / Don’t

| Do | Don’t |
|---|---|
| Teal + white + solid red plus accent | Purple AI gradients |
| Lucide icons consistently | Mixing icon libraries |
| Locked logo files | Recreating R in Canva by eye |
| Eco metrics in `eco-teal` | Rainbow chart junk |
| Crisp, sparse sections | Card stacks in the hero |

---

## 9. Inspiration vs differentiation

Inspired by Access (clarity), BD (health cue), Qventus (ops AI), Bluesight (pharmacy ops) — but our system is:

**Deep teal + health-red solid plus + Lucide · not purple · not cyan-only · not hardware-vendor green.**

---

## 10. Handoff checklist for designers / frontend

- [ ] Import `assets/brand/tokens.css`
- [ ] Load Plus Jakarta Sans + DM Sans + JetBrains Mono via `next/font` (see `web/src/app/layout.tsx`)
- [ ] Nav: `reflowcare-logo-full` (light) / dark variant
- [ ] Favicon: `reflowcare-mark`
- [ ] Icons: Lucide only
- [ ] Primary CTA: `bg-reflow-teal`
- [ ] Critical: `text/bg-health-red` sparingly
