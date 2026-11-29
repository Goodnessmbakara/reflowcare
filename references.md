# Reference extraction: Apple, Cardtonic, Wema, ALAT, Opay

Captured 29 Nov 2026 (Africa/Lagos). Live HTML/CSS via curl, plus Firecrawl scrapes (`branding`, markdown, html, screenshot requested) of the rendered pages. **Only values actually found are stated as found.** Firecrawl branding sizes are computed/observed styles and can disagree with authored CSS; when both exist, CSS wins and the Firecrawl figure is labelled. Inferred notes are marked **inferred**.

No site returned a hard block (all primary URLs were HTTP 200). Limitations are listed per site.

Sources used:
- `https://www.apple.com/`
- `https://www.apple.com/iphone/`
- `https://www.apple.com/macbook-pro/`
- `https://cardtonic.com/`
- `https://www.wemabank.com/` (and CSS `https://www.wemabank.com/assets/index-MzzQh6bR.css`)
- `https://alat.ng/` (Wema’s digital bank, Next.js CSS chunks)
- `https://www.opayweb.com/` (and CSS under `https://gstatic.opayweb.com/website-ng/css/`)

Raw captures live in `/workspace/reflow-design/raw/`.

---

## 1. Apple

**Pages:** `https://www.apple.com/`, `https://www.apple.com/iphone/`, `https://www.apple.com/macbook-pro/`

**Fetch notes:** HTML and product CSS downloaded successfully. `https://www.apple.com/wss/fonts?families=SF+Pro,v3|SF+Pro+Icons,v3` returned an empty body via curl (0 bytes), so font files themselves were not retrieved. Font stacks were taken from page CSS instead.

### Typography (from CSS, found)

Font stacks in footer/product CSS:

- Headlines: `"SF Pro Display", "Myriad Set Pro", "SF Pro Icons", "Apple Legacy Chevron", "Helvetica Neue", "Helvetica", "Arial", sans-serif`
- Body/footer: `"SF Pro Text", "Myriad Set Pro", "SF Pro Icons", "Apple Legacy Chevron", "Helvetica Neue", "Helvetica", "Arial", sans-serif`

Authored type styles from `…/iphone/home/cl/built/styles/overview.built.css`, `…/homepage/a/styles/main.built.css`, and `…/macbook-pro/b/built/styles/overview.built.css` (English/default rules):

| Class | Default (desktop) | max-width 1068px | max-width 734px |
|---|---|---|---|
| `typography-page-header-title` | 80px / 1.05 / 600 / ls -0.015em | 64px / 1.0625 / 600 / ls -0.009em | 48px / 1.0834933333 / 600 / ls -0.003em |
| `typography-headline`, `typography-index-headline`, `typography-section-header-headline` | 48px / 1.0834933333 / 600 / ls ~-0.002 to -0.003em | 40px / 1.1 / 600 / ls 0 | 32px / 1.125 / 600 / ls ~0.002–0.004em |
| `typography-callout` | 32px / 1.125 / 600 / ls 0.002em | 28px / 1.1428571429 / 600 / ls 0.007em | 24px / 1.1666666667 / 600 / ls 0.009em |
| `typography-product-tile-headline` | 28px / 1.1428571429 / 600 / ls 0.007em | 24px / 1.1666666667 / 600 | 21px / 1.1904761905 / 600 |
| `typography-feature-card-body`, tile positioning, banner copy | 17px / ~1.235 / 400 or 600 / ls -0.022em | 14px at some breakpoints | 14px / ~1.286 / ls -0.016em |
| `typography-product-tile-price` | 14px / 1.2857742857 / 400 / ls -0.016em | — | 12px |
| `typography-caption`, `typography-tout-copy` | 12px / 1.3333733333 / 400 / ls -0.01em | — | — |

Headline family in these rules is `SF Pro Display, SF Pro Icons, Helvetica Neue, Helvetica, Arial, sans-serif`. Body/copy classes use `SF Pro Text` in the same stack (Firecrawl branding and footer CSS). Dominant weights in these typography classes: **400 and 600**. Tight negative letter-spacing on large Display sizes.

Firecrawl branding (computed, secondary): homepage reported h1 34px / h2 12px / body 28px (likely nav or mixed nodes, **not** the product hero). iPhone page branding reported h1 **80px**, which matches `typography-page-header-title`.

### Color (found)

Firecrawl branding:

- Primary / primary button: `#0071E3`
- Secondary / link: `#0066CC`
- Accent (homepage branding): `#2997FF`
- Background: `#FFFFFF`
- Text: `#1D1D1F`
- Secondary button fill (homepage branding): `#F5F5F7`
- Input text (iPhone branding): `#333336`
- Global header logo fill on dark: `rgba(255,255,255,0.8)`; on light: `rgba(0,0,0,0.8)`

### Buttons, radius, shadow (found)

- Primary button: background `#0071E3`, text `#FFFFFF`, **border-radius `980px`**, shadow `none`
- Secondary (homepage): background `#F5F5F7`, text `#0066CC`, radius `980px`, shadow `none`
- Secondary (iPhone branding): background `transparent`, text/border `#0066CC`, radius `980px`, shadow `none`
- Firecrawl spacing: `baseUnit` 4; `borderRadius` reported as `1px` (homepage) and `8px` (iPhone). Treat the button radius `980px` as the actual CTA shape; the 1px figure is not a useful system radius.
- Nav logo SVG: `height=44` `width=14` (global header mark).

### Layout and motion (found)

- Product typography CSS includes `position:sticky` (3 hits in the iPhone overview CSS) and `prefers-reduced-motion` (8 hits), plus `will-change` (8) and many `transform` rules.
- **No GSAP, ScrollTrigger, Lenis, or Framer Motion** strings in the iPhone overview CSS. Scripts are Apple’s own (`inline-media.built.js`, `overview/main.built.js`, `homepage.built.js`, campaign/video “ac-films” modal). **Inferred:** scroll-linked product storytelling is custom, not a public animation library.
- Framework (Firecrawl): `custom`.

### UX / content patterns (from page text, found)

- Very short product headlines; shop / Learn more style pill CTAs; dense global nav; product tiles with price and positioning line; footer in SF Pro Text. Homepage and product pages lead with photography and a few words, not long feature copy.

---

## 2. Cardtonic

**Page:** `https://cardtonic.com/` (Next.js). CSS: `/_next/static/css/9ba1e4e1366d89c0.css` and four smaller CSS chunks.

### Typography (from CSS, found)

Self-hosted `@font-face` (woff2) and CSS variables:

- `--font-family`: `"einaRegular","einaRegular Fallback",sans-serif` (fallback `local("Arial")`)
- `--font-family-bold` / `--font-family-SemiBold`: Eina Bold / SemiBold
- Also shipped: Relaxe (cursive display), Alumni Light/Bold (condensed), **Nohemi** (Regular, Light, Medium, SemiBold, ExtraBold), **Gilroy** (Light, Regular, Medium, Bold)

Firecrawl branding used “Eina” as the primary family and reported h1/h2 **64px** (matches authored `4rem` = 64px if root is 16px) and body **16px** (`1rem` is the most frequent font-size in CSS, 32 hits). Other frequent sizes: `12px`, `.875rem` (14px), `1.125rem` (18px), `1.3125rem` (21px), `2.5rem` (40px), `3rem` (48px). Font-weights in CSS: 400 (56), 600 (12), 700 (8), plus a few 500/800/900.

### Color (from CSS custom properties, found)

- `--color-primary: #002444`
- `--color-secondary: #38c2d6`
- `--color-accent: #7580ef`
- `--color-accent-cyan: #00cede` / alt `#00cdde`
- `--color-secondary-tint: #ccf9fb`
- `--color-white: #ffffff` / `--color-black: #000000`
- Text: `--text-body: #1b507e`, `--text-strong: #2f3133`, `--text-strongest: #1c1d1f`, `--text-secondary: #5f6166`, `--text-muted: #868a90`, plus a long grey scale through `#bebfc4` / `#b5bac2`
- Surfaces: `#f8f8f9`, `#f8f9fb`, `#f7f7f7`, `#f7f7f8`, `#f0f0f0`, `#f0f2f5`
- Borders: `#d8dce2`, `#ebeef2`, `#d0d5dd`, `#e4e4e4`
- Success: `#22c55e`, `#01983e`, `#086c30`
- Error: `#ef4444`, `#ff0000`, `#8b0023`
- Shadows as hex: `--shadow-soft: #1018280d`, `--shadow-soft-alt: #1018280f`
- Soft washes/gradients are defined (`--wash-peach`, `--wash-ice`, lilac, mint, etc.). These exist in the stylesheet; the homepage still reads as a mostly white, navy-led marketing site.

Firecrawl branding agreed on `#01983E` (they called it primary; CSS calls `#002444` primary and `#01983e` a success token), `#1B507E`, `#002444`, `#FFFFFF`.

### Buttons, radius, shadow, layout (found)

Firecrawl components:

- Primary button: `#002444` on `#FFFFFF` text, **radius `500px`**, shadow `none`
- Secondary: `#FFFFFF` text `#1B507E`, border `#F8F8F9`, radius `30px`, shadow `none`
- Spacing `baseUnit` 4; component `borderRadius` 16px

CSS border-radius frequency: `999px` (9), `8px` (9), `3.125rem` / `3.12rem` (~50px, 12 combined), `16px` (5), plus `31.25rem` (3, effectively pill). Box-shadows authored: `0 15px 20px 5px rgba(0,0,0,.05)`, `0 4px 8px rgba(0,0,0,.2)`, and `none`. Container-ish `max-width: 70rem` appears often in media queries (70rem = 1120px at 16px root, **inferred** as a content cap). Padding/gap cluster on `1rem`, `.5rem`, `1.5rem`, `2.5rem`, `16px`, `8px`.

### Motion and UX (found)

Keyframes in CSS: `dash4`, `fadeIn`, `moveUp`, `pulse-x`, `reveal_hero`, `rotate4`, `scroll-testimony`, `shimmer`, `twinkle`.

Page structure: sticky marketing nav (Products, Resources, Just Gadgets) with a **Get started** CTA; hero “Explore virtual dollar cards, gift cards and digital payment solutions”; product blocks (USD Wallet, Sell/Buy gift cards, Virtual Dollar Cards, eSIM, bills, gadgets) each with short copy, a text link, and a large product/phone image; “FEATURED ON” press logos; testimonials; app-store / Play / Web Sign Up. QR in the header for getting started. This is a clear, low-hype landing: one product idea per block, navy pill CTA, lots of white space.

Framework (Firecrawl): `custom` (it is a Next.js app from response headers and `/_next/` assets).

---

## 3. Wema Bank

**Page:** `https://www.wemabank.com/`

**Fetch notes:** curl HTML is a Vite SPA shell only (1923 bytes) that loads `/assets/index-oK55U7-M.js` and `/assets/index-MzzQh6bR.css`. Tokens below come from that CSS plus the Firecrawl **rendered** scrape. The shell itself has almost no design tokens.

### Typography (from CSS, found)

`@import` at the top of `index-MzzQh6bR.css`:

- `https://fonts.googleapis.com/css2?family=Baloo+Thambi+2:wght@400..800&display=swap`
- `https://fonts.googleapis.com/css2?family=Open+Sans:wght@400..800&display=swap`
- `https://fonts.cdnfonts.com/css/digital-numbers`

Self-hosted `@font-face`: **Outfit** weight 400. Other `font-family` declarations in the same CSS: `Inter`, `Inter Tight`, `"Baloo Thambi 2",sans-serif`, `Digital Numbers,sans-serif`, `open-sans,sans-serif`, `Outfit,sans-serif`, `Roboto,sans-serif`.

Firecrawl branding listed **Inter** as primary and sizes h1 16px / h2 **56px** / body 16px (the 16px h1 is almost certainly a mis-tagged node; 56px appears as an authored `56px` font-size in CSS, 2 hits). Other authored sizes include `4.5rem` (72px), `3.75rem` (60px), `3rem` (48px), `48px`, `42px`, `36px`, `34px`, `32px`, `28px`, `24px`, `18px`, `14px`, `.875rem`.

This mix — rounded display (Baloo Thambi 2), a “cash register” face (Digital Numbers), plus Inter/Outfit/Open Sans — is the distinctive typographic identity, not a single-family system.

### Color (found)

Most frequent non-transparent hex in CSS: **`#981D87`** (14 hits). Related purples: `#B11892`, `#B1128D`, `#AD1E9B`, plus gradient from `#980B80` / `#981D87`. Neutrals: `#F7F7F8`, `#D1D5DB`, `#111928`, `#858A8B`, `#FAFAFA`. Error-ish: `#E8323E`. Tailwind ring uses `rgb(152 29 135 / …)` (same purple). Firecrawl branding: primary `#981C87` / accent `#981D87`, secondary/text `#2E323D`, background `#D4D4D4` (this last value is a weak computed guess — CSS clearly uses white and `#F7F7F8` surfaces more than a `#D4D4D4` page background), link `#565D77`.

Do not copy this purple into ReflowCare (see DESIGN.md banned list). It is documented here because it is what makes Wema look unlike a generic bank site.

### Buttons, radius, layout (found)

Firecrawl: primary `#981D87` / white text / radius **`9999px`** / shadow none; secondary white / `#981D87` text / `9999px`. Search input branding: `#F5F5F5`, radius `9999px`. CSS radius frequency includes `8px`, `10px`, `9999px`, and many one-off values from 2px–36px. Shadows include `0 4px 11px -1px #0a0a0a1a` and Tailwind tokens such as `0 15px 35px rgba(0,0,0,.05)` and a purple-tinted `0 18px 60px rgba(216,161,197,.45)`. `max-width` values include `1280px`, `1200px`, `1120px`, `80rem`, `64rem`. Framework (Firecrawl): **tailwind**. Toastify is bundled (toast width 320px, radius 6px, padding 14px, shadow `0px 4px 12px rgba(0, 0, 0, .1)`).

### UX / content (from rendered markdown, found)

Full-width marketing slider (careers, ALAT jingle, ALAT Xplore, Hackaholics, ALATPay, Wema@81, SARA, loans, Royal Kiddies), “Login” to `online.alat.ng`, news ticker, multi-level mega nav. Energy is high and campaign-led — the opposite of Apple’s quiet product pages. Distinctiveness comes from the **purple + display/numeric faces + pill CTAs + bold campaign art**, not from a restrained type scale.

### ALAT (`https://alat.ng/`), relevant extras (found)

Next.js app (large HTML, CSS chunks e.g. `3ded2824d670116b.css`). Font-family declarations include **Sora** and a Jakarta variable (`var(--font-jakarta)`). Color frequency is **wine/red**, not Wema purple: `#A90836` (27), `#BC1E2D` (6), `#EA0B4A` (3), surfaces `#F7F7F8`, `#F9FAFB`. Keyframes include `hero-fade-in`, `quickAccessSlide`, `pulse`, `grow`. ALAT is a sibling product with its own red identity; it is not a drop-in skin for Wema.com.

---

## 4. Opay

**Page:** `https://www.opayweb.com/` (also reachable at `https://opayweb.com/`). CSS from `https://gstatic.opayweb.com/website-ng/css/` (`e8395cb.css`, `e67a7f3.css`, `9cf3f83.css`, `dfca804.css`, `a3fb937.css`).

### Typography (from CSS, found)

`@font-face` **Graphik**:

- 300 Graphik-Light (otf)
- 400 Graphik-Regular (otf)
- 500 Graphik-Medium (otf)
- 600 Graphik-Semibold (ttf)
- 700 Graphik-Bold (otf)

Also declared in CSS (less central): `Poppins,sans-serif`, `Inter,sans-serif`, `Hanken Grotesk,sans-serif`, `Roboto`, `Arial`. Swiper is bundled (`swiper-icons`, `--swiper-theme-color: #007aff`).

Much of the marketing type is **viewport-width sized**. Frequent values: `1.04vw`, `2.78vw`, `3.13vw`, `3.33vw`, `3.59vw`, `3.88vw`, `4.44vw`, `5.128vw`, `5.56vw`, `6.67vw`, plus px sizes 12/14/16/20/24. Firecrawl computed (at its 1440-wide screenshot viewport, which matches 5.56vw × 1440 = 80.064 and ~1.39vw × 1440 ≈ 20): h1 **80.064px**, h2 **59.52px**, body **19.968px**. Report the authored unit as `vw`; treat the px figures as computed at 1440px wide. Weights used heavily: 700 (112), 400 (77), 600 (47), 500 (35). Line-heights often `1.2`, `1.3`, `1.5` or vw-matched.

### Color (from CSS frequency, found)

- `#210F60` (141) — navy/purple text and brand dark (Firecrawl `textPrimary` / `secondary`)
- `#1DCF9F` (117) and `#1DC99B` (48) — mint green accent/CTA
- Also `#006C51`, `#00CD98`, `#1FC69D`, `#00B876`, `#00523E`
- Backgrounds: `#FFFFFF`, `#F8FBFF`, `#F8F8FB`, `#F4FCFA`, `#F8F8FA`, `#F7F9FB`
- Lines/muted: `#E8ECF2`, `#EDEDED`, `#697988`, `#D4D4D4`, `#6B7280`
- Danger: `#FF2E62`, `#F56C6C`

Firecrawl branding: primary `#1DC99B`, accent/link `#1DCF9F`, text `#210F60`, background `#FFFFFF`. `baseUnit` 8, `borderRadius` 0 in branding (but CSS clearly uses `8px` (22 hits), `16px` (11), `4px` (7), plus many vw radii; branding “0px” is incomplete). Components/buttons were not extracted (Firecrawl button confidence 0).

### Shadow and layout (found)

Shadows: `0 2px 10px 0 rgba(110,120,152,.22)`, vw variant `0 .513vw 2.564vw 0 rgba(110,120,152,.22)`, plus softer `0 1px 2px rgba(0,0,0,.05)` / `0 2px 4px rgba(0,0,0,.08)`. `max-width: 1280px` appears once; layout is otherwise vw-driven. Keyframes: `fadeIn`, `fadeInDown`, `fadeInLeft`, `fadeInRight`, `fadeInUp`, `dropdown-fade-in-…`, Swiper preloader.

### UX / content patterns (from page text, found)

This is the useful Opay lesson (the consumer *app* UX is not fully visible on the marketing site):

- Headline promise in a few words: “We are Beyond Banking.”
- Benefits as short, concrete slides: Easy Account Opening, Instant Transfer, Airtime/Data Top-up with Cashback, Instant and Free Debit Card, OWealth, Quick Customer Service (24/7).
- **Trust signal** immediately under the hero: “Licensed by CBN and Insured by NDIC.”
- App Store / Play badges and a camera-scan QR to download — one primary next step.
- Services explained in one paragraph plus a large product image, with a footnote for limits (`*Free transfer limits…`).
- Testimonials section (“Here is what our customers think”).
- Copy stresses speed, one platform, zero extra charges, and resolution — not visual ornament.

---

## Cross-site patterns worth stealing (labelled)

**Found, shared:**

- Dark-on-light marketing surfaces; one strong brand color; pill or fully rounded primary CTAs on Apple, Cardtonic, and Wema (`980px` / `500px` / `9999px`).
- Short headlines and one primary action per block (Apple, Cardtonic, Opay).
- 14px and 16px as the workhorse body/UI sizes; large display type in the 48–80px band on desktop.
- Hairline borders and mostly quiet shadows (Apple buttons are shadowless; Cardtonic/Opay shadows are soft and infrequent).

**Found, distinctive (do not blend blindly):**

- Apple: SF Pro Display/Text, 400/600 only in the typography system, sticky/custom scroll, `prefers-reduced-motion`, no third-party motion library in the CSS we fetched.
- Cardtonic: Eina + navy `#002444`, product-phone sections, press/testimonial proof, hero reveal keyframes.
- Wema: purple `#981D87`, Baloo Thambi 2 + Digital Numbers, campaign sliders — unique but **wrong mood** for clinical ops.
- Opay: Graphik, mint-on-navy, vw type, trust badge, one-tap download, benefit slides.

**Inferred implementation for ReflowCare (not found on these sites as a kit):** Lenis + GSAP ScrollTrigger on the public landing, Framer Motion on the dashboard, shadcn/ui + Tailwind, Inter as a licensable stand-in for SF Pro / Graphik / Eina. See DESIGN.md.
