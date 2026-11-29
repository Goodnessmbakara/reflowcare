# ReflowCare DESIGN.md

Follow this file strictly. It is the design-system and screen-map for ReflowCare (Next.js, Tailwind, Lucide, Recharts, public landing + `/app` command center). Do not invent a second palette, a third font family, or screens that are not in SCREEN_MAP. Do not redraw or recolor the logo. Start every implementation prompt with: “Follow DESIGN.md strictly.”

Values below are **locked** from the shipped product (`web/src/app/globals.css` + landing components) unless marked **proposed**. Evidence for earlier reference-site research lives in `references.md`; do not reintroduce Inter-only / Apple-chapter rules that conflict with this file.

---

## Product and voice

ReflowCare is a traffic-cop for hospital capacity and medical supply. It spots nurse burnout months early, moves waiting patients to sister hospitals with space, rescues near-expiry medicine and surgical kits, blocks unnecessary purchase orders, and counts money, electricity, water, and smoke saved. n8n robots email the right hospital lead a one-click approval and an official savings receipt. Anyone on the public site can pick a country and run a 15-second rescue estimate with no login.

Voice: crisp, clinical-ops, concrete. Name the hospital, the wait, the kits, the £.

- Yes: “Ward 3 hits a wait cliff in 11 days. Move 14 patients to St. Mary’s (18 open beds).”
- Yes (landing hero framing): capacity & supply co-pilot, UN SDG 12, sister-hospital rescue.
- No: vague “revolution,” purple aurora skins, or dashboard chrome that could belong to any SaaS app.

---

## Logo (locked)

Use the existing assets only via `Logo` (`/brand/reflowcare-logo-full.svg`, `reflowcare-mark.svg`, `reflowcare-logo-full-dark.svg`). The mark is a teal **R** plus a red **plus**. Do not redraw, recolor, outline, drop-shadow, or replace it with a Lucide icon or a CSS approximation.

- Landing nav: `full`, ~40px tall (`h-10`).
- Footer on eco-teal: `full-dark`.
- Clear space: at least the height of the plus on all sides.
- Locked logo colors (must match assets): `logo-teal` `#004058`, `logo-plus` `#D02125`.

UI chrome may use `health-red` `#9E2F36` (see Color); do not recolor the SVG mark to match.

---

## Color (locked from `globals.css`)

**Anchor.** `#004058` (`reflow-teal`) stays the institutional anchor. Landing also uses `eco-teal` `#0F8A7A` as the primary “connected / live / savings” accent and `health-red` `#9E2F36` for the rescue CTA and impact emphasis.

### Core tokens

| Token | Hex | Use |
|---|---|---|
| `reflow-teal` | `#004058` | Logo match, dark accents, selection, hover on primary nav CTA |
| `eco-teal` | `#0F8A7A` | Landing accent text, active nav pill, interceptor/footer fill, “Open Live Command Center” |
| `health-red` | `#9E2F36` | “Run 15-Second Rescue” CTA, impact figures, destructive / expiry emphasis |
| `electric` | `#0066FF` | Hero orbital accents, small live-sync chips (landing only) |
| `ink` | `#12262E` | Primary text (app); landing often uses `slate-900` / `slate-800` |
| `muted` | `#5C6C73` | Subcopy, meta |
| `hairline` | `#E2E8F0` | 1px borders, dividers |
| `canvas` | `#F8FAFC` | Page backdrop outside the landing stage |
| `paper` | `#FFFFFF` | Landing stage, cards, nav |
| `action` | `#0C6B80` | Links, focus rings, in-progress |
| `watch` | `#B45309` | Amber strain / burnout watch |
| `clear` | `#157A4B` | Spare capacity / approved |
| `saved` | `#0C7A6E` | Savings figures in receipts / app |

Washes (backgrounds only): `red-wash` `#FDECEC`, `amber-wash` `#FDF3E3`, `green-wash` `#E8F5EE`, `teal-wash` `#E6F2F3`, `saved-wash` `#E7F4F2`.

### Landing-stage effects (allowed, scoped)

- Soft radial hero wash: blue → violet fade (`.soft-radial-glow`) behind the centered hero only.
- Philosophy product panel may use a light indigo / purple / cyan gradient fill plus soft blur orbs — only inside that illustrative frame, never as a global skin.
- Shadows in use: soft pill (`0 2px 10px rgba(0,0,0,0.04)`), card lift, and the landing shell `shadow-2xl`. No neon glow on CTAs.

Do not introduce a new brand purple or bank-lilac as a second primary. Do not make health-red the default for every button — reserve it for rescue / waste / impact.

---

## Typography (locked)

**Families:** **Roboto** (UI + marketing) and **Roboto Mono** (figures, ledger lines, partner of mono captions). Self-hosted via `@fontsource/roboto` + `@fontsource/roboto-mono`. Do not switch back to Inter, SF Pro, Graphik, or a novelty display face.

**Weights in use on the landing:** 400 (body), 500–600 (nav / chips), 700–800 / `extrabold` (section titles), 900 / `black` (hero display and large impact numbers). Prefer 400 + 700 for new app UI; landing may keep the heavier display weights already shipped.

| Token | Size / weight | Where |
|---|---|---|
| `display` | ~54px / extrabold / tight tracking | Landing hero H1 (scales 4xl → 5xl → 54px) |
| `title` | 30–36px / extrabold | Philosophy, impact, interceptor, pilot headings |
| `body` | 14–16px / 400 | Landing subcopy |
| `ui` | 12–14px / 500–600 | Nav, pills, buttons |
| `caption` | 10–11px / 500–700 | Eyebrows, impact captions, footer mono lines |

Landing hero and impact sections are **centered**. App and receipt documents stay left-aligned. Sentence case in body; uppercase only for small eyebrows (SDG badge, “VERIFIED FINANCIAL & GREEN IMPACT”).

---

## Spacing, layout, radius, shadow

**Landing shell (locked).** Outer page: `canvas` `#F8FAFC`. Inner stage: max-width **1440px**, white `paper`, `border-x` hairline, `shadow-2xl`, `overflow-hidden`. All public sections live inside this stage.

**Spacing.** Prefer 8px multiples. Section padding on landing is typically `py-16`–`py-24` with `px-6`–`px-16`. Partner bar is compact (`py-6`).

**Radius**

- Pills / primary CTAs / country select: `9999px` (`rounded-full`).
- Product cards / receipt / interceptor panel: `16px`–`24px` (`rounded-2xl` / `rounded-3xl`).
- App controls and dashboard cards: `8px`.

**Max widths.** Stage 1440px. Hero copy ~ `max-w-3xl`. Simulator receipt ~ `max-w-xl`. Impact cluster ~ `max-w-4xl`. Philosophy uses a 12-column grid inside 1440px.

---

## Components (landing + shared)

**Buttons**

- Hero primary: pill, `health-red` fill, white label — **“Run 15-Second Rescue”**. Hover may shift to `reflow-teal`.
- Command-center / pilot primary: pill, `eco-teal` fill — **“Open Live Command Center”** / **“Open Command Center”**.
- Secondary: slate/paper fill, hairline border — **“Sign In by Hospital Role”** / **“Hospital Sign In”**.
- One clear primary action per cluster. Focus: 2px `action` ring.

**Nav (locked).** Sticky, white / blur, bottom hairline. Logo left. Center: pill rail with links (Home, How it works, Bed capacity, Supply Rescue, Live Alerts) — active state uses eco-teal wash + dot. Right: Hospital Sign In + dark slate pill CTA to `/app`. Mobile: sheet menu (Lucide).

**Partner bar (locked).** Label “Benchmarked Against / Public Data From” + official logos (not text placeholders) from `/public/partners/`:

1. NHS England RTT — `nhs-england.svg`
2. The King’s Fund — `kings-fund.svg`
3. National Pharmacy Association — `npa.svg`
4. OECD Health — `oecd.svg`
5. WHO GHO — `who-logo.svg`
6. 10Alytics — `10alytics.svg`

Logos sit grayscale at rest; full color on bar hover. Link each mark to its public source. Do not invent fake partner marks.

**Receipt document.** Shared `ReceiptDocument`: institution, document id, timestamp, four totals (money, electricity, water, CO₂), method line, “Estimate” or “Issued” stamp, L1/L2 layer note. Paper look, not a KPI tile.

**Icons.** Lucide for UI chrome (16–20px). Hero orbital may use small brand/SVG ornaments. No emoji as the primary brand system (a single globe glyph in the country chip is acceptable if already shipped).

---

## Motion

- Honor `prefers-reduced-motion` globally (see `globals.css`): skip ticking estimates, show the finished receipt immediately, no ping on critical controls when reduced.
- Hero estimate: ~15s or less; figures may tick up over ~24 frames when motion is allowed.
- Interceptor demo: short state change (idle → running → done), no multi-minute theater.
- Soft hover lifts on philosophy cards are fine; no scroll-jacking pins required on the current homepage.
- Stack note: Lenis / GSAP remain available for future scroll stories; the **shipped** homepage does not depend on pinned Apple-style chapters.

---

## UX rules

1. Public path: pick country → **Run 15-Second Rescue** → read receipt. No account wall.
2. Command-center entry: pick a **hospital network** from the Track 1 dataset (`/api/systems`) → enter dashboard. **Not role-gated** — no Ward Ops / Pharmacist / CFO forced sandbox.
3. Every interactive block needs idle, loading, error, and done (hero simulator already does).
4. Savings are always money + electricity + water + CO₂ together on the receipt.
5. Keep L1 synthetic vs L2 cited sources separate (footer + receipt layer note + partner bar).
6. One-click approve in `/app` stays literal. Approvals act as the ticket’s required role automatically.
7. Prefer decision cards (from → to → why → savings) in the command center.

---

## Banned

- Redrawing or recoloring logo SVGs
- Replacing Roboto with Inter / SF Pro / a second marketing family
- Making purple/lilac the global brand skin (scoped philosophy panel wash is the exception)
- Glassmorphism everywhere; neon CTA glows; rainbow dashboard charts
- Removing the partner logo bar or swapping logos for unlabeled text
- Health-red as the only button color across the whole site
- Hiding L1/L2 disclosure
- Skipping `prefers-reduced-motion`
- Chart-first Today page; more than one primary button in the same CTA cluster

---

## SCREEN_MAP

### Public landing (shipped order)

Build and edit in this order. Do not resurrect a separate “pinned two-hospital ScrollTrigger hero” unless PRODUCT explicitly reopens that track — the live homepage is the source of truth.

**P1 — Hero + 15-second simulator** (`LandingHero`)

- **Purpose.** State the product and let anyone run a country estimate without login.
- **Layout.** Centered column on the white stage: SDG / “SMART HOSPITAL CAPACITY & MEDICINE RESCUE” pill → display headline (“World’s First AI-Powered Hospital **Capacity & Supply Co-Pilot**” with eco-teal span) → one supporting paragraph → orbital network graphic → country pill select + **Run 15-Second Rescue**.
- **Result.** `#simulator` below: empty “Your receipt will land here”, error + Retry, or `ReceiptDocument` with share link.
- **Primary action.** Run 15-Second Rescue (`health-red` pill).

**P2 — Partner / source bar** (`PartnerBar`)

- **Purpose.** Prove L2 citations visually.
- **Layout.** Left label + six official logos (see Components). Compact horizontal band with hairline borders.

**P3 — Philosophy / connected loop** (`PhilosophySection`, `#philosophy`)

- **Purpose.** Explain the beds + supplies + energy loop in plain language.
- **Layout.** Two columns: copy + stat chips (32 countries, 212 networks, 6-month burnout alert) | illustrative product frame (wait-time card, sister-hospital stock swap, soft gradient panel).
- **Primary action.** None required (scroll / understand).

**P4 — Impact metrics** (`ImpactMetrics`, `#impact`)

- **Purpose.** Show verified £ / bed-day / kWh·L impact claims.
- **Layout.** Centered eyebrow + title; pill rows for rows preserved, >£480M waste prevented, supply pools, £562+ bed-day, 40 kWh · 400L.

**P5 — Interceptor demo** (`InterceptorDemo`, `#interceptor`)

- **Purpose.** Let the visitor “try to waste £75,000” and watch the PO get intercepted.
- **Layout.** Full-bleed eco-teal rounded panel, centered copy, test-order pill, four step outcomes (Burnout Watchdog → Expiry Radar → Order Guardrail → 1-Click Sign-Off).

**P6 — Pilot CTA** (`PilotCTA`, `#pilot`)

- **Purpose.** Route into the live product.
- **Primary actions.** Open Live Command Center (`/app`, eco-teal) + Sign In by Hospital Role (`/login`, secondary).

**P7 — Footer** (`LandingFooter`)

- Eco-teal full-width footer inside the stage: dark logo, mesh / governance links, dual L1 + L2 disclosure, © line.

### Command center (`/app`)

Keep these operator screens. Visual language follows the same tokens; density is higher; pills are rarer (prefer 8px controls).

**A4 — Today / home approvals** — decision inbox, one-click Approve.  
**A5 — Radar** — strain / burnout / wait cliff by site.  
**A6 — Moves** — patient transfer decisions (from → to → why → savings).  
**A7 — Rescue** — medicine / kit rescue and PO blocks.  
**A8 — Receipts** — issued documents, export/print.  
**A9 — Activity** — n8n robot timeline.

---

## Implementation notes

- Stack: Next.js, Tailwind v4 (`@theme` tokens in `globals.css`), shadcn/ui primitives, Lucide, Recharts where forecasts must be seen, Framer Motion sparingly in `/app`.
- CSS variables and `@theme` colors are the source of truth for hex values — update both CSS and this file together.
- Landing entry: `web/src/app/page.tsx` composes Nav → Hero → PartnerBar → Philosophy → Impact → Interceptor → Pilot → Footer.
- For each change: screenshot the section, diff against this SCREEN_MAP, then edit. Never “rebuild the whole site” in one prompt.

Follow DESIGN.md strictly.
