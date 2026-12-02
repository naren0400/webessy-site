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
- `npm run check`: check the built `_site/` (pages, links, files, titles, canonicals, analytics, sitemap).
  Run it after `npm run build` before telling Naren a change is done. The publish workflow runs it too.

## Folders
- `_src/` pages (`.njk`, one per address: `about.njk` is `/about/`), `_src/_includes/` layouts and partials,
  `_src/_data/` data. `sitemap.njk` and `robots.njk` build `sitemap.xml` and `robots.txt`.
- `assets/css/`, `assets/js/`, `assets/fonts/` (self-hosted, OFL), `assets/vendor/lenis.min.js`,
  `assets/film/d|m/` (hero film frames, 120 each), `assets/img/`.
- `_src/_data/site.js` (already in the repo) gives `site.url`, read from `tools/set-domain.js`, the one
  place the domain lives. Keep it. Contact details are `studio.*` (from `studio.json`), never `site.*`.
- The old site is gone from the folder (removed at launch, P9). It is saved in the git branch `old-site`
  and in history: read it with `git show old-site:index.html` if you ever need it.

## Launch and deploy (since P9)
- Live at https://webessy.com on GitHub Pages. The domain is in `CNAME` and in `tools/set-domain.js`
  (`node tools/set-domain.js` checks they match). Pages, link previews, sitemap and robots all read it.
- `.github/workflows/pages.yml`: a pull request into `main` only builds and checks; a push to `main`
  (Naren's merge) builds, runs `npm run check`, then publishes `_site/`. Only `_site/` is ever published:
  notes, `docs/`, `design/` and `tools/` never reach the website.
- A new page appears in the sitemap by itself (unless its front matter says `noindex: true`), and
  `npm run check` needs no change for it. `urlBase` in the templates is empty now: leave it.
- GitHub Pages ignores `.htaccess` and fixes caching at 10 minutes, so no server settings live in the repo.

## Hard rules
- **Never push to `main`**: a push to `main` publishes the live site. Work on a branch, not on `main`.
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
- Analytics: Cloudflare Web Analytics snippet (`_src/_includes/analytics.njk`, shared by every page), exactly as
  given, before `</body>` on every page. `npm run check` fails if it is missing, doubled or not last.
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
