# Webessy Studios — redesign (v2) project instructions

## What this is
The new webessy.com: a digital marketing agency site for Webessy Studios (brand mark "0400"), run by
Narendra R (Naren). An "ancient space sci-fi movie": dark everywhere, cinematic type, the five elements
(Pancha Bhoota) as colour and motion. Built with **Eleventy** (templates in `_src/`, output in `_site/`),
plain CSS and vanilla JavaScript. No framework.

Explain everything to Naren in simple, plain English. Short sentences.

## Read these when the task needs them (don't load them all every time)
- `docs/redesign/PLAN.md`: the phases, the checklist and the current phase. **Read first.**
- `docs/redesign/DESIGN.md`: palette, type, motion, every effect, and Naren's corrections (C1–C12).
- `docs/redesign/CONTENT.md`: every word on the site. Never invent copy. If something is missing,
  put a visible `[TODO: ...]` and tell Naren.
- `_src/_data/pricing.json`: every price. `_src/_data/studio.json`: contact details, nav, CTA.
- The `webessy-design` skill and `docs/old-site/` describe the OLD site (bone, glass). Don't use them for v2.
- `design/prototype/`: the approved prototype (reference code to reuse: the hero film, the living sun,
  the per-word colour picking, the WebGL element stage, contour maps, embers, odometer). Read only the
  part you need. Never ship it as is; it is a single-page demo.

## Commands
- `npm start`: build and serve at http://localhost:8080, rebuilds on save.
- `npm run build`: build `_site/`.

## Folders
- `_src/` pages (`.njk`), `_src/_includes/` layouts and partials, `_src/_data/` data.
- `assets/css/`, `assets/js/`, `assets/fonts/` (self-hosted, OFL), `assets/vendor/lenis.min.js`,
  `assets/film/d|m/` (hero film frames, 120 each), `assets/img/`.
- `_src/_data/site.js` (already in the repo) gives `site.url`, read from `tools/set-domain.js`, the one
  place the domain lives. Keep it. Contact details are `studio.*` (from `studio.json`), never `site.*`.
- Old site (`css/`, `js/`, `frames/`, `images/`, root `.html` files) stays until launch (Phase 9).
  Don't edit the old site. You may copy from it (e.g. `images/work/` Yauvana pictures, the 0400 SVG,
  Cloudflare snippet, Web3Forms setup).

## Hard rules
- **Never push to `main`** (main is the live site on GitHub Pages). Work on branch `redesign`.
  **Don't commit or push unless Naren asks**; he does git.
- **Never read, copy from, or commit `RATES.md`.**
- **No fake content:** no invented reviews, clients, numbers, stats or team facts. Drafts marked
  `[CONFIRM]` stay marked until Naren confirms (all CONTENT.md drafts were approved 29 Nov 2026).
- Never edit, rename or re-encode files in `assets/film/`. (The visible watermark was removed from this
  film on purpose, on Naren's decision, 28 Nov 2026. The old "never remove the Veo watermark" rule
  applied to the old `frames/` only.)
- Logo colours exactly as in `webessy-logo.svg`; the logo always sits on dark. Never explain what 0400 means.
- Copy rules: never "small businesses"; not limited to Bengaluru; no delivery-time promises before scope;
  "Special pricing for startups", never "negotiable"; no guarantees.
- One call to action everywhere: "Start your project" (opens WhatsApp, link in studio.json), same button
  style. Everything else is a text link. A form's own Send stays a button.
- Analytics: Cloudflare Web Analytics snippet, exactly as on the old pages, before `</body>` on every page.
  The privacy policy must describe what the site really does; update it first if anything is added.

## Design rules (details in DESIGN.md)
- Colours only from the tokens in `assets/css/tokens.css`. Space #07080D base everywhere.
- Fonts: Archivo (display, body), Michroma (labels/HUD only), Tiro Devanagari Sanskrit (element names only).
- **Every text/background pair passes WCAG AA** (4.5:1 normal, 3:1 for 24px+). Work the number out.
- Mobile first. Check 360, 390, 430 and 1440 wide: nothing wider than the screen. On phones no text
  under 14px (labels 12px Michroma allowed only on desktop) and tap targets 44px.
- Motion: only `transform` and `opacity` in loops; canvases/WebGL pause when off screen; one WebGL
  scene per screen; everything respects `prefers-reduced-motion` (then: still pictures, no splitting).
- Performance budget per page (excluding hero frames): JS under 150 KB, CSS under 60 KB.
  Hero frames load progressively; the film does not scrub until its first window
  of frames is decoded. Only a moving window of ~20 full frames (+ small copies) is held decoded (memory).

## How we work (Naren has limited usage, so be economical)
1. One phase per session. Start by reading `docs/redesign/PLAN.md`, then only the files that phase lists.
2. No plans and no waiting for approval: build straight away. Ask only when something is truly blocked
   (missing copy, a file that is not there). Launch (P9) is the one phase that waits for "go".
3. Build, then check at 390px and 1440px, console clean. Don't loop on screenshots: one check, fix, done.
   Keep testing short (Naren's usage limit): no long measurement runs, device imitation sweeps or
   repeated benchmarks unless Naren asks. Aim to finish a phase well under 200k tokens.
4. Tick the phase checklist in PLAN.md, and tell Naren in plain English what changed and which files.
   Suggest a commit message. Don't commit.
