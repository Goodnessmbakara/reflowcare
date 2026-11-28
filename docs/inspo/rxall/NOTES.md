# RxAll (rxall.net) — design inspo notes

Local mirror for ReflowCare landing research. **Do not copy assets into product UI.** Study structure, rhythm, and interaction patterns only.

Source: https://rxall.net/  
Mirrored: `pages/`, `css/`, `js/`, `mirror/wp-content/...`, `screenshots/`

## Page spine (section order)

| Class | Role |
|---|---|
| `header` | Dark navy sticky bar + icon+label nav |
| `intro` | Hero: ALL-CAPS headline, short mission, sky CTA, diagonal capsule photos |
| `advantages` | Challenge band → 3 pillars (Authentic / Accessible / Affordable) |
| `sine` | Impact stats on a curved dotted path + circular photo accents |
| `services-content` | Persona / product grid inside large soft rounded panels |
| `scanner-content` | Alternating product bands (RxScanner, Portal, RxPay, RxDelivered) |
| `partners` | Logo carousel |
| `reviews` | Founder story + quote highlights |
| `footer` | Dark charcoal, Company / Services columns |
| `tablet-nav` | Right-edge vertical section anchors |

## Visual system (from CSS)

**Type:** Montserrat — regular / semibold / bold / black (local fonts under `mirror/.../fonts/`).

**Core colors**

| Token | Hex | Use |
|---|---|---|
| Sky CTA | `#27aae1` | Primary buttons (`btn--sky`), links |
| Sky light | `#4fcbff` / `#a9ddf3` | Pill highlights, glows |
| Sky wash | `#e9f7fc` / `#eaf7fc` / `#f3fcff` | Soft section backgrounds |
| Navy / ink | `#213248` / `#242d41` / `#2f394e` | Header, dark bands, stats capsules |
| Body | `#333` / `#232323` | Headlines & copy |
| Muted | `#808080` | Secondary text |
| Red accent | `#dc3f39` / `#ff1553` | Sparse geometric accents |
| Cream / mint washes | `#fcfae9` / `#f9fff5` | Alternating product section fills |
| White / grey | `#fff` / `#f6f6f6` / `#f7f7f7` | Page + cards |

**Shapes**

- Diagonal **stadium / capsule** image masks (intro kids photos).
- Soft organic “blob” frames for product & CEO photos.
- Very large corner radii on service panels.
- Thin wireframe circles + red arc accents behind content.
- Icon = thin line mark over a soft blue organic blob.

**Motion / UX**

- AOS (`aos-init aos-animate`) on intro lines.
- Swiper for partners.
- Right rail jumps: Challenge → Solutions → Impact → RxScanner → Partners → Story.
- Modals for inquiry / video (preload, opacity 0 until opened).

## What to steal for ReflowCare (patterns, not pixels)

1. **Spine:** Hero → 3 pillars → Impact curve → role/product lanes → deep product bands → trust → story.
2. **Hero budget:** One big claim + short mission + one primary CTA + one dominant visual plane (capsules OK; avoid card chrome in hero).
3. **Pillars:** Capacity / Supply / Eco mapped to Authentic / Accessible / Affordable slots.
4. **Impact:** Numbers on a path, not a flat KPI strip.
5. **Role lanes:** Ward Ops / Pharmacist / CFO like Hospitals / Pharmacies / Buyers.
6. **Accent discipline:** One sky action color + one health-red for urgency (our `#D02125`), navy/teal ink from brand (`#004058`).

## Wireframes

See `docs/landing-wireframes.html` (five ReflowCare options informed by this mirror).
