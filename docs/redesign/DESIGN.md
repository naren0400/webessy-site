# Webessy v2 — design direction (approved 28–29 Nov 2026)

The site is an **ancient space sci-fi movie** about one studio and five crafts. Dark everywhere. Light,
fire, water and earth arrive as colour and motion. Inspiration Naren chose: joinmita.com (huge heavy
uppercase type, small uppercase labels, smooth scroll, a sticky scene the page scrolls through).

The approved prototype is in `design/prototype/` (single page). Reuse its code; follow this file where they differ.

---------------------------------------------------------------------------------------------------
## 1. Tokens

| Token | Hex | Element | Use |
|---|---|---|---|
| `--space` | #07080D | Akasha | the background of every page |
| `--cloud` | #EEEDE8 | Vayu | all text |
| `--cobalt` | #1558C9 | Jala | big shapes, water; never small text |
| `--cobalt-lite` | #5B8DEB | Jala | links and small text on dark |
| `--solar` | #FF561D | Agni | the one button, one accent word per heading, sparks |
| `--ochre` | #E0A54A | Prithvi | labels, prices, contour lines |
| `--star` | #B8C8F0 | Akasha | Akasha marks |
| `--surface` | #12141B | | raised areas |
| `--quiet` | #A3A7B2 | | secondary text |
| `--line` | rgba(238,237,232,.14) | | hairlines |

Contrast (checked): Cloud on Space 17:1 · Quiet on Space 8.3:1 · Solar on Space 6.3:1 · Ochre on Space 9.2:1 ·
Cobalt-lite on Space 6.2:1 · Space on Solar 6.3:1 (button text) · Cloud on Cobalt 5.5:1 · Cobalt on Space 3.1:1 (big shapes only).
Button hover: #FF6B37 background, Space text.

## 2. Type
- **Archivo** (variable: width 62–125%, weight 100–900). Three voices:
  - *Power*: weight 850–900, width 100–112%, uppercase, letter-spacing −0.035 to −0.045em, line-height .8–.9.
    Phones use width 76% to stay tall. (Joinmita's look.)
  - *Title card*: weight 200–300, width 125%, uppercase, letter-spacing .1–.34em. (Sci-fi film titles.)
  - *Body*: weight 400–500, width 100%, 17–18px, line-height 1.55–1.6.
- **Michroma**: labels and HUD only, 11–12px desktop / 12–13px phone, uppercase, letter-spacing .2em.
- **Tiro Devanagari Sanskrit**: the element names only (आकाश वायु अग्नि जल पृथ्वी, पञ्चभूत).
- One accent word per heading in Solar.
- Scale: H1/power `min(14.4vw, 26svh)`; H2 `clamp(44px, 7.4vw, 132px)`; H3 `clamp(26px, 2.6vw, 40px)`;
  statement `clamp(28px, 3.9vw, 66px)`; lead `clamp(18px, 1.45vw, 21px)`.

## 3. Motion system
- Smooth scroll: Lenis 1.1.13 (`assets/vendor/lenis.min.js`), `lerp: 0.085`. Off with reduced motion.
- One shared animation clock (`WX.onFrame`, from the prototype's `util.js`). Every loop stops when its
  section is off screen.
- Text effects (reuse from prototype):
  - `data-fx="title"`: letters rise inside word masks.
  - `data-fx="lines"`: paragraphs rise line by line.
  - `data-fx="decode"`: Michroma labels resolve out of random glyphs.
  - `data-fx="read"`: a statement lights up word by word as you scroll; service words light up in their element colour.
  - `data-fx="ignite"`: letters flicker alight like fire, then cool to Cloud.
  - Odometer: prices roll up digit by digit (**Naren likes this; keep it everywhere a price appears**).
- Screen readers always get the plain text (splitters keep an `.sr-only` copy). Reduced motion: no splitting.
- Never animate `letter-spacing`, `width` or anything that moves text sideways on phones (see C9).

## 4. Pages
1. **Home**: hero ascent (film) → studio statement → five services (preview) → work teaser → how it works →
   pricing teaser (both plan sets) → crew credits (short) → the vision (short) → Let's talk → footer (logo ignition).
2. **Services**: title → five service chapters (pinned stage, service first) → how we work together → **the
   vision behind the five elements (last section)** → Let's talk.
3. **Work**: Yauvana case study (copy in old `WEBSITE-CONTENT.md`) → "We are early. That is the offer."
4. **Pricing**: Websites (one-time) and Social media (per month), with the motion sequence (C10) and the
   plain-English explainer (C1).
5. **About**: the studio → the crew, cinematic (C11) → the vision (long) → what you can count on.
6. **Contact**: Let's talk → WhatsApp first → email → short form (Web3Forms, as on the old site) → what happens next.
7. Privacy, Terms (update the old ones for the new services), **404 "Lost in space"**.

Every page: the same nav and footer (Eleventy partials). Page change: a short fade/lift (View Transitions where supported).

## 5. Services and their effects (service first, element second — see C3)
Each chapter: big service name (power type) · one-line promise · 2–3 sentences · deliverables · link.
The element is a **signature**, not the headline: small Devanagari name + element word in its colour, and the effect.

| Service | Element | Ambient effect | Service motif (the "impetus") |
|---|---|---|---|
| Websites | Akasha, space | nebula, two star layers, planet limb (prototype shader) | star points connect into the wireframe of a web page, which then fills with a real screenshot |
| Social media & content | Vayu, air | moonlit clouds in layers, wind streaks | reel and post shapes drift and turn on the wind like leaves; a phone frame catches them |
| Branding, design & video | Agni, fire | **real fire** (C7) | a film aperture / frame that heats up; embers |
| SEO | Jala, water | deep-water caustics, ripple at the cursor | a search bar: a query types itself, results rise like bubbles and "your business" settles at the top |
| Paid ads | Prithvi, earth | **terrain** (C8) | a route draws across the terrain to the highest point, with markers at each step |

Effects are illustrations of the idea; they show no invented numbers or results.

## 6. Naren's corrections (29 Nov 2026) — all must be done
- **C1 Social pricing explained well.** Data in `pricing.json` (copied from Naren's sheet). Each plan gets a
  "best for" line, the table, the footnotes, and a short glossary of the words (reel, carousel, story,
  shoot visit, motion graphics reel, brand video, Meta ads management, report). Website and social plans
  share some names (Starter, Business, Advanced), so always label them **"Website · one-time"** and
  **"Social media · per month"**. Copy in CONTENT.md.
- **C2 Hero faster, not a slideshow.** Shorter run (desktop ~150svh, phones ~110svh, was 240), even pacing
  (drop the prototype's slow 4-part pacing), faster catch-up (smoothing rate ~16, was 10), crossfade between
  frames kept, and **decode the first window of frames first, then keep a moving window of ~20 decoded
  frames plus small copies for fast scrolling (memory: 135 MB desktop, 62 MB phone)** (`createImageBitmap` or `img.decode()`) with a thin loading
  line; until ready, show frame 1 and let the page scroll normally. Beats overlap a little more.
- **C3 Services: impetus on the service**, not on "Agni, Vayu". Element = signature (see §5).
- **C4 The vision goes last** on the Services page (and a short version near the end of Home and on About):
  why the studio is built on the five elements. Copy in CONTENT.md.
- **C5 Logo ignition at the end.** In the footer the 0400 mark is drawn by a thin line of light, fills from the
  bottom with fire, throws a few embers, then settles to its exact colours. Then "THE WEBESSY STUDIOS" lockup
  fades in. Once per visit to the footer. Reduced motion: the logo just appears.
- **C6 New WEBESSY typography animation** (replaces the cursor weight effect): letters rise one by one from
  behind a thin horizon line (masked), a sunlight sweep crosses them, then they hold still. Works the same on phones.
- **C7 Fire must look like fire, not DJ lights.** Upward-advected noise with flame tongues that narrow as they
  rise; temperature colour ramp black → deep red → orange → yellow-white (one ramp, no hue cycling);
  low-frequency flicker only; heat shimmer (refraction) above the flames; embers with long lives and soft
  glow; no bright seam lines in transitions. Optional: a real fire loop video from Flow, screen-blended
  (prompt in PLAN.md).
- **C8 Earth must look like earth.** A terrain heightfield (ridged noise) lit by a low warm sun (hillshade),
  ochre contour lines with every fifth line stronger, a slow light sweep like sunrise, slight 3D tilt
  (plain WebGL fragment shader like the stage; no Three.js, it alone is bigger than the JS budget).
- **C9 Phone end credits glitch.** The names slide left to right because letter-spacing animates on centred
  text. Animate only opacity, blur and a small upward move.
- **C10 Pricing motion: smooth and unique, for both plan sets.** A pinned "levels" sequence: a toggle
  (Website · one-time / Social media · per month) with a sliding Solar pill; plans rise like altitude levels
  (LEVEL 01 → 05), the spotlight moves from plan to plan as you scroll, the comparison rows draw in one by
  one, prices roll (odometer). Phones: a swipe row of plan cards with snap and the odometer on each card.
  Only transforms and opacity; no scroll-jacking; no snapping on desktop.
- **C11 Crew: more descriptive and cinematic.** A pinned title-card sequence: each founder gets a full-screen
  card (name huge in title-card type, role, 2–3 lines on what they do for clients, a light sweep), then the
  **end credits roll** (classic upward roll, scroll-linked) with departments and the last credit
  "Starring: Your business". Descriptions are in CONTENT.md (approved).
- **C12 Nav effects.** Glass bar (the only glass on the site); a thin Solar scroll-progress line on its lower
  edge; an active-page indicator that slides between links; links decode on hover; the button glows with
  embers on hover; hides on scroll down, returns on scroll up; phone menu opens with a curtain and big
  staggered links.

## 7. What to reuse from the prototype (`design/prototype/src/`)
- `util.js`: clock, text splitters (keep).
- `hero.js`: film scrubbing, living sun (WebGL on `assets/img/end-*.jpg`), per-word colour picking, embers,
  shooting stars, altitude HUD. Apply C2. Frame paths become `/assets/film/d|m/NNN.webp`.
  `hero-cfg.json` holds the frame list and the sun/horizon positions; keep it with the hero code.
- `app.js`: decode, read effect, marquee, contour maps, odometer, flight line, ripple, sky canvas, sparks.
  The element stage shader: keep Akasha, Vayu, Jala; **rewrite Agni (C7) and Prithvi (C8)**.
- `style.css`: tokens and most component styles.
