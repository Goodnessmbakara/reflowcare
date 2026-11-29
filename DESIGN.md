# ReflowCare DESIGN.md

Follow this file strictly. It is the design-system and screen-map for the ReflowCare revamp (Next.js, Tailwind, Lucide, Recharts, public landing + `/app` command center). Do not invent a second palette, a third font, or screens that are not in SCREEN_MAP. Do not redraw or recolor the logo. Start every implementation prompt with: “Follow DESIGN.md strictly.”

Evidence for reference-site tokens lives in `references.md`. Values below are either **locked** (existing ReflowCare logo/brand), **proposed** (this refresh), or **borrowed** from a named source. Do not treat proposed tokens as if they were scraped from Apple or Cardtonic.

---

## Product and voice

ReflowCare is a traffic-cop for hospital capacity and medical supply. It spots nurse burnout months early, moves waiting patients to sister hospitals with space, rescues near-expiry medicine and surgical kits, blocks unnecessary purchase orders, and counts money, electricity, water, and smoke saved. n8n robots email the right hospital lead a one-click approval and an official savings receipt. Anyone on the public site can pick a country and see a 15-second savings estimate with no login.

Voice: crisp, clinical-ops, calm. Write like a charge nurse handing over a shift, not like a pitch deck.

- Yes: “Ward 3 hits a wait cliff in 11 days. Move 14 patients to St. Mary’s (18 open beds).”
- No: “AI-powered next-gen hospital OS.” No hype, no “revolution,” no purple glow, no generic AI chrome.

---

## Logo (locked)

Use the existing logo assets only. The mark is a teal **R** plus a red **plus**. Do not redraw, recolor, outline, drop-shadow, or replace it with a Lucide icon or a CSS approximation. On dark teal fields, use the provided reverse lockup if one exists; otherwise keep the mark on white / mist. Clear space: at least the height of the plus on all sides (**proposed**). Nav height: 64px landing, 56px in `/app` (**proposed**; Apple’s header mark is 44px tall — we stay slightly roomier for a wordmark + plus).

Locked logo colors (do not change, they must match the asset):

- `logo-teal` `#004058`
- `logo-plus` `#D02125`

---

## Color (proposed refresh, teal stays the anchor)

**Justification.** Keep `#004058` as the UI anchor. The logo already lives there; a new hue would make the mark look pasted on. Deep teal already reads as clinical and institutional (scrubs, surgical drape, wayfinding) and is not consumer-fintech mint (Opay `#1DC99B`) or bank-purple (Wema `#981D87`). What feels generic in the current product is not the teal — it is muddy pairing, using red as a general accent, and dashboard chrome that could belong to any SaaS app. The refresh tightens neutrals toward Apple’s `#1D1D1F` / `#F5F5F7` restraint, keeps Cardtonic-level white space, and reserves color for status and savings, not decoration.

### Locked

| Token | Hex | Use |
|---|---|---|
| `reflow-teal` | `#004058` | Logo match, primary buttons, key labels, dark header bands |
| `health-red` | `#D02125` | Logo plus; critical strain; destructive / expiry-emergency only. Never a default CTA. |

### Proposed UI neutrals (evolved from `#063242` / `#F3F7F8`)

| Token | Hex | Use |
|---|---|---|
| `ink` | `#12262E` | Primary text. Cooler and more typographic than `#063242`. |
| `muted` | `#5C6C73` | Subcopy, table meta, timestamps. |
| `hairline` | `#D9E2E5` | 1px borders, dividers, input rings at rest. |
| `canvas` | `#F4F6F7` | App and landing page background (mist, slightly closer to Apple `#F5F5F7`). |
| `paper` | `#FFFFFF` | Cards, receipt documents, nav, inputs. |

### Proposed interactive and status (same teal family, quieter functional colors)

| Token | Hex | Use |
|---|---|---|
| `action` | `#0C6B80` | Links, focus rings, in-progress / “selected.” Same hue as the logo, lighter so it can sit on white as text. |
| `watch` | `#B45309` | Amber strain, burnout watch, wait cliff approaching. Quieter than `#D97706`. |
| `clear` | `#157A4B` | Spare capacity, approved, healthy. Not neon. |
| `saved` | `#0C7A6E` | Money / electricity / water / CO₂ savings figures (evolved from `#0F8A7A`). |

Washes (backgrounds only, never text): `red-wash` `#FDECEC`, `amber-wash` `#FDF3E3`, `green-wash` `#E8F5EE`, `teal-wash` `#E6F2F3`, `saved-wash` `#E7F4F2`.

A screen may use ink + teal + one status color. Do not stack red, amber, and mint decorations on the same card. No gradients except a flat wash fill. No glow.

---

## Typography

**One family: Inter.** It appears on Wema and Opay; it is web-licensed; it holds up in data tables. It is the open stand-in for Apple’s SF Pro / Opay’s Graphik / Cardtonic’s Eina. Do not ship SF Pro, Graphik, Eina, Nohemi, Baloo Thambi 2, or Digital Numbers. Do not add a second display face.

Weights: **400 and 600 only** (Apple’s typography classes on apple.com are almost entirely 400/600). No 500/700/800 in UI. Dashboard figures use `font-variant-numeric: tabular-nums` (and `lining-nums`) instead of a novelty number font.

Proposed scale (informed by Apple’s 80/48/32/17/14/12 and Cardtonic’s 64/16, then cut for clinical use — these are ReflowCare tokens, not copied pixels):

| Token | Size / line-height / weight / letter-spacing | Where |
|---|---|---|
| `display` | 56px / 1.05 / 600 / -0.02em | Landing hero only. 40px ≤1068px, 32px ≤734px (same breakpoints Apple uses). Max ~8 words. |
| `title` | 32px / 1.15 / 600 / -0.015em | Landing section titles, receipt headline. 28px on tablet, 24px on small. |
| `subtitle` | 20px / 1.3 / 600 / -0.01em | Card titles, step names (Spot / Move / Rescue / Prove). |
| `body` | 16px / 1.5 / 400 / 0 | Landing body, form labels’ helper text, empty states. |
| `ui` | 14px / 1.4 / 400 / 0 | Dashboard default, tables, nav, buttons, decision-card body. |
| `caption` | 12px / 1.33 / 400 / 0 | Timestamps, axis labels, legal, “Licensed / method” lines. |

Headlines are left-aligned. No centered walls of text. No full-justification. Sentence case, not Title Case, in body and buttons (“Approve move”, not “Approve Move”), except proper nouns and the four step names.

---

## Spacing, layout, radius, shadow

**8px spacing scale** (Opay Firecrawl `baseUnit` 8; Cardtonic padding also clusters on 8/16). Allowed: 4, 8, 16, 24, 32, 48, 64, 80, 96, 120. If a value is not on that list, it is wrong. Landing section padding: 96–120px vertical. Dashboard card padding: 24px. Inbox row padding: 16px. Gutter: 24px.

**Max width:** landing content 1120px (Cardtonic CSS uses `70rem` often; Wema has `1120px` / `1280px`). Dashboard main column: fluid, max 1280px (Opay CSS includes `1280px`). Nav is full bleed; content is not.

**Radius**

- Controls and dashboard cards: `8px` (frequent on Opay and Wema CSS; Apple iPhone branding also reported 8px).
- Landing product / receipt cards: `16px` (Cardtonic system radius).
- Landing primary CTA only: `9999px` pill (Apple `980px`, Cardtonic `500px`, Wema `9999px`). Dashboard buttons stay `8px` — pills feel like consumer fintech in a command center.
- Avatars / map dots: 50%.

**Border and shadow**

- Default: `1px solid hairline`, **no shadow** (Apple CTAs are `shadow: none`).
- Optional elevation, used only on the floating receipt or a dragged card: `0 1px 2px rgba(18,38,46,0.06), 0 8px 24px rgba(18,38,46,0.06)` (**proposed**, in the spirit of Cardtonic `--shadow-soft: #1018280d`). Never colored or glowing shadows. No Wema-style pink shadow.

---

## Components

**Buttons.** One primary per view. Landing primary: pill, `reflow-teal` fill, white label, 16px/600, height 48px, horizontal padding 32px. Secondary: paper fill, ink label, 1px hairline, same height; on landing this may also be a pill. Dashboard primary: 8px radius, height 40px, `ui` 14px/600, teal fill. Destructive: `health-red` fill or red-wash + red text, never the default approve style. Disabled: 40% opacity, no pointer. Focus: 2px `action` ring, 2px offset. No gradient, no shadow, no icon-only primary actions without a text label.

**Cards.** Paper on canvas, 1px hairline, 8px (app) or 16px (landing) radius. Decision cards always follow **from → to → why → savings**. Status is a 8px label + wash, not a fat colored border on all four sides. Do not put a chart and a form and a table in one card.

**Nav.** Landing: sticky, paper, 1px bottom hairline, logo left (existing asset), links in `ui` ink, one teal pill CTA right (“See your country’s savings”). `/app`: compact sidebar or top bar, Today first, then Radar, Moves, Rescue, Receipts, Activity. Current item: teal text + teal-wash, not a neon bar. No mega-menus.

**Forms.** Labels 12px/600 muted above the field. Inputs: paper, 8px radius, 1px hairline, 40px height in the app, 16px padding. Focus: `action` border + ring. Errors: `health-red` text and border, one line under the field. Country selector on the public simulator is a single control, not a multi-step wizard.

**Tables.** `ui` 14px, tabular nums, row height 48px, hairline row dividers, no vertical rules, sticky header on canvas. Numeric columns right-aligned. Row hover: teal-wash at 50%. Do not zebra-stripe.

**Charts (Recharts only where a forecast must be seen).** Strain radar’s 6-month burnout line and wait-cliff are the only default charts. Line weight 2px, `action` or `watch`, no area glow, no rainbow series, axis in caption 12px muted, no 3D, no donuts for decoration. If a number can be a big figure plus a caption, do not make a chart.

**Status.** Red / amber / green must always include a word (“Critical”, “Watch”, “Clear”), not color alone. Red is scarce.

**Receipt document.** Looks like official paper, not a dashboard widget: institution name, document id, timestamp, approver, four totals (money, electricity, water, CO₂/smoke), a short method line, and a quiet stamp/state (“Issued”). Export / print. This is how Opay’s “Licensed by CBN and Insured by NDIC” idea translates: proof you can hold, not a badge sticker.

**Icons.** Lucide only, 16 or 20px, 1.5–1.75 stroke, ink or muted. No emoji, no duotone, no custom illustrated icon set.

---

## Motion

**Libraries (implementation choice, not what the reference sites ship):**

- Public landing: **Lenis** for smooth scrolling + **GSAP ScrollTrigger** for pinned / scrubbed sequences (Apple’s own pages do this with custom JS — we found no GSAP in their CSS; do not fake their engine, do use this stack to get the same *kind* of scroll-linked storytelling).
- Command center: **Framer Motion** for list and receipt transitions only. No scroll theater in `/app`.
- UI kit: **shadcn/ui + Tailwind**. Do not hand-roll a second button or dialog.

**Rules.** Honor `prefers-reduced-motion` (Apple’s typography CSS references it repeatedly): skip pins, play static start/end frames, show the finished receipt immediately. Default easing: 200–400ms, ease-out. Scroll sequences may last as long as the user is scrolling; they must not autoplay a 30-second movie. No bounce, no infinite pulse on critical red, no parallax on text, no scroll-jacking beyond one pinned scene at a time.

---

## UX rules

Opay’s marketing site is useful because every step is short, concrete, and trusted — not because of Graphik. Apply that here:

1. Write each journey as numbered steps and cut one step before building (public: pick country → press one button → read receipt; ops: open Today → approve → receive receipt).
2. Every screen has loading, empty, and error states. Empty Today: “No approvals waiting. Radar is clear.” Error: what failed, Retry, no blame.
3. One-click approve is literal: one control, no confirm modal unless the action is irreversible destruction. Show a toast + the receipt.
4. The public simulator never asks for an account.
5. n8n email is part of the product, not a footer footnote: the Activity timeline must show “alert sent”, “approved”, “receipt issued.”
6. Savings are always four quantities together: money, electricity, water, CO₂/smoke. Do not hide three of them behind a chart tab.
7. Prefer decision cards over dashboards-of-dashboards. If a lead cannot act in one click, the screen is wrong.

---

## Banned

- Redrawing or recoloring the logo
- Purple, lilac glow, AI aurora, or Wema `#981D87` / Opay `#210F60` as a skin
- Gradients on buttons or heroes; glassmorphism; heavy drop shadows
- Emoji icons, icon-font soups, illustrated stock hospitals as the hero background
- More than two font weights; a second font family; SF Pro without a license
- Centered paragraphs, walls of feature text, hypey AI copy
- Health-red as the primary CTA or as a general highlight
- Auto-playing sound or looping “critical” pulses
- Chart-first Today page; more than one primary button per view
- Generic SaaS sidebar decorations, notification dots with no count, empty avatars as design
- Skipping `prefers-reduced-motion`

---

## SCREEN_MAP

Redesign around these nine screens. Do not keep a generic “features + screenshots + pricing” landing if it hides the traffic-cop story. Build one screen (or one landing section) at a time, screenshot it, and compare to this map before starting the next.

### Public landing

**P1 — Hero: two-hospital flow**

- **Purpose.** Make the problem and the fix visible in one scroll: one hospital is overloaded, a sister hospital has space and ageing stock, and ReflowCare moves patients and medicine between them.
- **Primary action.** Pill CTA: “See what your country could save” (jumps to P3). No second competing button. A text link “How it works” may sit beside it.
- **Layout.** Left: `display` headline (≤8 words, e.g. “Move patients. Rescue the medicine.”), 16px muted subline in one sentence, then the CTA. Right (stacked below on small screens): a diagram of two hospitals, not a screenshot collage. Left node = overloaded (watch/critical wash, a short queue of patient tokens, a wait-cliff caption). Right node = spare capacity (clear wash, empty beds, shelf of kits with expiry). 96–120px vertical whitespace. Logo in the sticky nav, never redrawn.
- **Key components.** Sticky landing nav, headline, subline, one pill, hospital diagram, tiny caption legend (Patient / Kit).
- **Motion.** Pin the diagram with ScrollTrigger. As the user scrolls, patient tokens travel overloaded → spare; kit tokens travel spare → busy. At the end both nodes sit in a calmer state and a small “saved” tally ticks up. `prefers-reduced-motion`: show the end state immediately, no pin.

**P2 — How it works: Spot / Move / Rescue / Prove**

- **Purpose.** Name the four jobs, one idea at a time. This is the product story, not a four-column icon grid.
- **Primary action.** None required. Optional “Open a sample decision” deep-links a static decision card.
- **Layout.** Sticky step rail (Spot, Move, Rescue, Prove) on the left at desktop; horizontal step ticks on small screens. The right (or below) stage is a single scene per step:
  1. **Spot** — burnout forecast 6 months out + a wait-cliff warning on one hospital.
  2. **Move** — a patient decision card: from → to → why → beds freed.
  3. **Rescue** — a medicine card: from (days to expiry) → to (busy ward) → why → purchase order blocked.
  4. **Prove** — an official receipt with money, electricity, water, CO₂.
- **Key components.** Step rail, stage, one sample decision card, one sample receipt.
- **Motion.** The rail scrubs with scroll (Apple-style pinned chapters). The stage crossfades. Reduced motion: a static four-section page, no pin.

**P3 — 15-second country simulator → savings receipt**

- **Purpose.** Public proof without login. Anyone picks a country, presses one button, and can hold a receipt.
- **Primary action.** “Estimate savings” (one button). Country is a single select with a sensible default.
- **Layout.** Quiet block on canvas: title, one sentence of method honesty (“A modelled estimate, not a bill.”), country control, one pill. The result is a **receipt card** (not a dashboard): four lined totals (money, electricity, water, CO₂/smoke), country, timestamp, “Estimate” stamp. Below: “Hospital leads approve the real thing in one click.” No account wall.
- **Key components.** Select, primary pill, receipt document, caption/method line, loading and error states (timeout, no data for that country).
- **Motion.** The run lasts **15 seconds or less**. Progress is a calm line, not a spinner circus; figures tick up; a quiet stamp lands. Reduced motion: render the completed receipt immediately.

### Command center (`/app`)

**A4 — Today: approvals inbox**

- **Purpose.** The home screen for a hospital lead. Not a chart mural. What needs a decision *today*.
- **Primary action.** **Approve** (one click). Secondary: Reject or Snooze, visually quieter.
- **Layout.** Page title “Today”, count of waiting items, list of decision rows/cards. Each row: type (Patient move / Medicine rescue / Block PO), from → to, why in one line, savings preview (money + at least one utility), Approve. Keyboard: J/K to move, Enter to approve the focused row (**proposed**).
- **Key components.** Inbox list, decision row, Approve button, toast, link to the issued receipt. States: skeleton loading; empty “No approvals waiting. Radar is clear.”; error with Retry.
- **Motion.** Approved row eases out; receipt id appears in a toast. No confetti.

**A5 — Strain radar**

- **Purpose.** See which hospitals are critical / watch / clear, where nurse burnout is heading in the next six months, and where a wait cliff is forming.
- **Primary action.** Select a hospital to filter Today / Moves / Rescue for that site.
- **Layout.** Main: hospital list or simple map of sister sites, each with a labelled status chip (not color alone). Detail panel: 6-month burnout sparkline (Recharts), wait-cliff date, counts of pending moves and expiring kits. No more than one chart in the panel.
- **Key components.** Status chips, hospital list/map, burnout line, wait-cliff callout, empty/error.
- **Motion.** No pulsing red. The forecast line draws once on first view. Reduced motion: static line.

**A6 — Patient moves**

- **Purpose.** Decide patient transfers on a dedicated board.
- **Primary action.** Approve move.
- **Layout.** Filter by hospital / urgency. Cards or a table of cards, each strictly **from → to → why → savings** (beds freed, wait time avoided). Why must name the clinical-ops reason (wait cliff, burnout load), not “AI recommended.”
- **Key components.** Decision card, filters, Approve, link to receipt.
- **Motion.** Same as Today: the card leaves the queue on approve.

**A7 — Medicine rescue**

- **Purpose.** Rescue near-expiry medicine and kits, and block unnecessary purchase orders.
- **Primary action.** Approve rescue, or Approve PO block.
- **Layout.** Same decision-card pattern as A6: **from** (shelf, days to expiry) → **to** (busy hospital) → **why** → **savings** (money not spent, plus electricity / water / smoke not wasted on new stock or incineration). PO-block cards show the would-be order and the neighbour stock that replaces it.
- **Key components.** Decision card, expiry caption, Approve, receipt link.
- **Motion.** Same as A6. Expiry is typography and a watch/critical chip, not a blinking icon.

**A8 — Receipts**

- **Purpose.** Official savings documents, auditable, exportable. This is Prove for operators.
- **Primary action.** Open / print / export a receipt.
- **Layout.** Filterable list (date, hospital, type) on the left or top; document preview on paper in the main pane. Each receipt: document id, issued at, approver, n8n alert reference, line items for money, electricity, water, CO₂/smoke, and the originating decision (from → to). Looks like a certificate, not a KPI tile.
- **Key components.** Document list, receipt paper, export, empty “No receipts issued yet.”
- **Motion.** None required. Page transitions only.

**A9 — Robot activity timeline**

- **Purpose.** Show the n8n robots at work: email alert sent, reminder, approval received, receipt issued, failure to deliver.
- **Primary action.** Open the related decision or resend an alert if delivery failed.
- **Layout.** Vertical timeline, newest first, filterable by hospital and by robot/event type. Each event: time, hospital, event label, short payload (e.g. “Alert to Director of Nursing — 14-patient move”), status. Failed sends are watch/critical and have Resend.
- **Key components.** Timeline, event row, filters, Resend, deep link to A4/A6/A7/A8. States: loading, empty “No robot activity in this period.”, error.
- **Motion.** Subtle insert of new events if live; no marquee, no matrix rain.

---

## Implementation order

Build in this order, screenshot each, and only then continue: P1 → P2 → P3 → `/app` shell → A4 → A5 → A6 → A7 → A8 → A9. Never prompt “rebuild the whole site.” For each section, compare the screenshot to this file and list the diffs before changing code.

Stack to name in prompts: Next.js, Tailwind, shadcn/ui, Lucide, Recharts, Lenis, GSAP ScrollTrigger (landing only), Framer Motion (app only). Existing logo assets. Follow DESIGN.md strictly.
