# Webessy v2 — build plan

The real build. No more prototypes. One phase per Claude Code session.
Claude: read this file first, then only the files the current phase lists. Tick boxes as you finish them.

**Current phase: P9, built and tested. Only the merge (the last box) is left, and it is Naren's.** (Claude updates this line at the end of each phase.)

---------------------------------------------------------------------------------------------------
## P0 · Setup (Naren does this once, about 10 minutes, no Claude needed)

You use the same tools as before: your `webessy-site` folder, GitHub, Node and Claude Code.
Nothing new to download except this kit.

1. Open a terminal in your `webessy-site` folder.
2. Get the Eleventy branch and start a new branch for the redesign:
   ```
   git checkout phase0/eleventy
   git pull
   git checkout -b redesign
   ```
3. Unzip `webessy-redesign-kit.zip` **into that folder** (merge the folders). Say yes when it asks to
   replace `CLAUDE.md`. (The old one is safe in git; P1 saves a copy.)
4. Run `npm install` once.
5. Start Claude Code in the folder: `claude`. Paste the P1 prompt below.

Every later phase: open the folder, `claude`, paste that phase's prompt.

## How to save your usage limit
- **One phase per session.** When a phase is done, type `/clear` before the next one.
- **Model:** type `/model`. Use **Opus** for P2, P3, P4, P5, P6 (heavy visual work). Use **Sonnet** for P1, P7, P8, P9.
- Keep prompts short. Everything Claude needs is in these files, so you never re-explain.
- Small fixes: describe one thing at a time, e.g. "On the pricing page at 390px the toggle overlaps the title. Fix it."
- If the limit hits in the middle: next time paste
  `Continue the current phase in docs/redesign/PLAN.md. Check the files to see what is already done.`
- Check the site yourself with `npm start` and open http://localhost:8080. Tell Claude what you see. That is cheaper than Claude taking many screenshots.
- Commit after every phase (Claude suggests the message). If something breaks, you can go back.

---------------------------------------------------------------------------------------------------
## P1 · Foundation (Sonnet)
**Prompt:** `Phase P1. Read docs/redesign/PLAN.md (P1) and the files it lists. Build it now, no plan.`

Read: CLAUDE.md, DESIGN.md §1–4 and C12, `studio.json`, `.eleventy.js`, `_src/_includes/*`, `design/prototype/src/util.js` and `style.css` (tokens and nav only).
- [x] Save the old instructions: `git show HEAD:CLAUDE.md > docs/old-site/CLAUDE.md`. (Done from commit `b5c51bc` instead: HEAD already holds the v2 instructions.)
- [x] Add `'assets'` to the passthrough list in `.eleventy.js`. (The file is `eleventy.config.js`.)
- [x] `assets/css/tokens.css` (DESIGN §1, §2) and `assets/css/base.css` (reset, type voices, `.sr-only`, focus rings, `.btn--primary`, `.link`). Also `frame.css` (nav, phone menu, footer shell) and `stub.css` (temporary, delete with the last stub).
- [x] New layout `_src/_includes/layouts/v2.njk`: head (fonts.css preloads, canonical from `site.url`, OG tags), nav, `{{ content }}`, footer shell, Cloudflare snippet copied exactly from the old pages. (Its parts are in `_src/_includes/v2/`: head, nav, footer, mark. A page can add `css:` and `js:` lists in its front matter.)
- [x] `assets/js/core.js`: the shared clock `WX.onFrame` and splitters from the prototype `util.js`, Lenis start (off with reduced motion), `data-fx` text effects (title, lines, decode, read), visibility pausing. (Also `rise` and `ignite`, `WX.visible`, `WX.scrollTo`, `WX.lock`, ember sparks on `data-embers` buttons.)
- [x] Nav with all of C12 (glass bar, Solar progress line, sliding active indicator, decode on hover, ember glow on the button, hide on scroll down, phone curtain menu with big staggered links). Keyboard and screen reader friendly. Esc closes the menu. (Behaviour is in `assets/js/nav.js`.)
- [x] Page stubs on the new layout, at `_src/v2/`: home, services, work, pricing, about, contact. Each shows its title only. (They move to the real addresses in P9; the old pages stay live until then.) (`_src/v2/v2.json` sets `urlBase: "/v2"` so the nav links work now. At P9 the pages move out of the folder and the prefix goes away by itself.)
- [x] `npm run build` works, console clean, checked at 390 and 1440. (Also 360, 430, reduced motion, no JavaScript. Chrome only.)

## P2 · Hero film (Opus)
**Prompt:** `Phase P2. Read docs/redesign/PLAN.md (P2) and the files it lists. Build it now, no plan.`

Read: DESIGN C2, CONTENT "Hero", `design/prototype/src/hero.js`, `design/prototype/hero-cfg.json`, hero parts of the prototype `style.css` and `body.html`.
- [x] Port the hero to `assets/js/hero.js` + `assets/css/hero.css` (frames from `/assets/film/d|m/`). (The markup is in `_src/v2/index.njk`; `hero-cfg.json` now lives inside hero.js. The opening title card "A Webessy Studios production" came with it: first visit in a tab, any key, tap or scroll skips it.)
- [x] C2: shorter run (desktop ~150svh, phones ~110svh), even pacing, smoothing rate ~16, crossfade kept.
- [x] C2: decode every frame before scrubbing, with a thin loading line. Until ready: frame 1, normal scroll. (A Solar line along the bottom of the hero. The lines still change with the scroll while it loads. Changed 29 Nov 2026 to save memory: all 120 files load, but only 20 full-size frames around the current one stay decoded, plus a third-size stand-in of every 4th frame for fast scrolling. About 135 MB desktop, 62 MB phone; it was 690 and 315.)
- [x] Living sun, per-word ink colour by contrast, embers, shooting stars, altitude HUD (ported). (The colour picking now reads small copies of each frame made while decoding, never the big canvas. Words over mixed cloud and sky also get a soft halo of the opposite colour, as strong as needed; small text always has one. A soft dark fade along the bottom keeps the altitude readout legible over bright cloud.)
- [x] Beats overlap a little; the three lines read in order at both sizes. (Line 1 to frame 24, line 2 from 27 to 84, line 3 from 88.)
- [x] Reduced motion: the last frame as a still picture, all text visible. (Same for no JavaScript.)
- [x] Checked at 360, 390, 430, 1440. No horizontal scroll. Console clean. (Every word measured from screenshot pixels at four points of the climb: all pass AA. Also checked: the Safari/iPhone loading path, a slow network, the title card, keyboard.)
- The first section after the hero keeps the class `hero-next`: it slides up over the hero (P3 replaces the placeholder there).

## P3 · Home sections and footer (Opus)
**Prompt:** `Phase P3. Read docs/redesign/PLAN.md (P3) and the files it lists. Build it now, no plan.`

Read: CONTENT "Home" and "Global", DESIGN §4 and C5, C6, `pricing.json` (teaser only), prototype `app.js` (only the parts named here).
- [x] Studio statement (`data-fx="read"`) and the three facts. (It is the `hero-next` section, with a soft top edge over the sun.)
- [x] Services preview: five service-first cards (name + promise), link to Services. (Five big rows; the element is the small signature on the right, and a line in its colour draws under each row.)
- [x] Work teaser, How it works (4 steps), Pricing teaser (both toggles, odometer), Crew teaser, Vision (short), Let's talk. (Work: one Yauvana picture in `assets/img/work/` and the line "A scroll-driven image sequence..." from the old Yauvana copy. How it works: contour lines and the flight line. Pricing: prices from pricing.json, the toggle is a keyboard tab pair; without script both sets show. The odometer now lives in core.js (`data-odo`, `WX.roll`) for P5. Let's talk is a partial, `v2/talk.njk`, for P4 too. "Read the vision" links to `/services/#vision`: P4 gives that section `id="vision"`.)
- [x] Footer: C6 WEBESSY letters rise from behind a horizon line, a sunlight sweep, then hold. Same on phones. (At the very bottom of the footer; the word is sized to the width. Behaviour in `assets/js/foot.js`, on every page.)
- [x] Footer: C5 logo ignition (line draws the 0400 mark, fire fills from the bottom, embers, settles to exact logo colours, then the lockup fades in). Once per visit. Reduced motion: logo just appears. (Since P4 it plays once per visit to the site, the first time the logo is in view; on the next pages it is simply there. sessionStorage `wx-ign`; if the browser keeps none, it plays every time. The name part is `assets/img/lockup-name.svg`, cut from the logo file with its colours unchanged. Fire colours are new `--fire-*` tokens.)
- [x] Footer links: WhatsApp, Email, Instagram, Privacy, Terms, © 2026. (Plus the five pages, as before.)
- [x] Checked at 390 and 1440. Console clean. (No sideways scroll, no phone text under 14px, toggle by click and arrow keys, reduced motion: nothing armed or split. Home page CSS 55.6 KB, JS 107.6 KB.)

## P4 · Services page (Opus)
**Prompt:** `Phase P4. Read docs/redesign/PLAN.md (P4) and the files it lists. Build it now, no plan.`

Read: CONTENT "Services page", DESIGN §5 and C3, C4, C7, C8, prototype `app.js` (stage shader only).
- [x] Title block. Five chapters on one pinned WebGL stage. **The service is the headline**; the element is a small signature (Devanagari name + element word in its colour). (`_src/v2/services.njk`, `assets/css/services.css`, `assets/js/services.js`. The title has a row of links to the five chapters. On screens 900px wide and 600px tall, when every chapter fits, the stage holds still and the chapters take turns; a link that gets keyboard focus brings its chapter forward. Chapter classes are `.chp`: `.ch` is core.js's split letter.)
- [x] Each chapter's service motif from DESIGN §5 (web page wireframe; reels on the wind; heating film frame; self-typing search; route across the terrain). (Websites: star points fly in and join into a browser wireframe, then the real Yauvana page fills it. Social: six posts and reels turn on the wind into a phone. Branding: a film frame's aperture opens and the frame heats from below. SEO: "what you do" types itself, results rise like bubbles, "Your business" settles on top. Paid ads: the route is drawn in the terrain shader. No invented numbers anywhere.)
- [x] C7 real fire: upward-advected noise, narrowing tongues, one black→red→orange→yellow-white ramp, slow flicker, heat shimmer, long-life embers, no bright seams. (The flames also lean and lick higher up, and burn cooler towards the text side, so they never turn olive under the dark shade. Scene changes are a soft noise dissolve with nothing added on the edge.)
- [x] C8 real earth: ridged-noise terrain, low warm sun hillshade, ochre contours (every fifth stronger), slow sunrise sweep, slight tilt. Plain WebGL, no Three.js. (The sun rises and first light sweeps across the land when the chapter arrives; then the route draws itself in five legs to the summit, an ochre ring at each step and a Solar ring breathing at the top.)
- [x] C4: "The vision" is the last section before Let's talk. (`id="vision"`, so Home's "Read the vision" lands on it. Before it, "How it works": DESIGN §4 asks for it and CONTENT.md has no separate Services copy, so it repeats the four approved Home steps.)
- [x] Phones: each chapter still clear without the pin if needed. Reduced motion: still pictures. (Phones and short screens: the chapters scroll over the pinned scene, each with its picture on top and its words on a dark backing; the fire and the route follow their own chapter's picture. Reduced motion: no pin, every motif finished, one still scene per chapter. No script: plain chapters.)
- [x] One WebGL scene on screen at a time. JS under 150 KB. Checked at 390 and 1440. (One canvas, built just before the stage arrives while the page is still, drawing only while on screen. Services page JS 76.7 KB, CSS 49.1 KB; Home CSS 54.3 KB. Each page loads only its own CSS: the shared section frame `.sec` moved to base.css. Also checked 360 and 430, keyboard, chapter links, reduced motion; console clean. Fixed on the way: the Home price odometer never rolled into view (core.js picked one element, not all).)
- For P5: "See website plans" links to `/pricing/#websites` and "See social media plans" to `/pricing/#social`. P5 should open the matching plan set from the address.

## P5 · Pricing page (Opus)
**Prompt:** `Phase P5. Read docs/redesign/PLAN.md (P5) and the files it lists. Build it now, no plan.`

Read: CONTENT "Pricing page", DESIGN C1, C10, `pricing.json`.
- [x] Every price and row rendered from `pricing.json` (no numbers typed into templates). (`_src/v2/pricing.njk`, `assets/css/pricing.css`, `assets/js/pricing.js`. The best-for lines moved into `pricing.json` too (`best`, and `social.more` for "More than Legendary"), because they repeat numbers from the rows. A new `odo` filter in `eleventy.config.js` gives prices inside a sentence the odometer: "Add-on ₹2,299 / mo", "₹699 a month".)
- [x] C10 toggle "Website · one-time" / "Social media · per month" with the sliding Solar pill. Works with keyboard; both sets readable without JavaScript. (A tab pair, arrow keys and Home/End. It stays at the top of the screen while the plans are on it, under the nav when the nav is out. `/pricing/#websites` and `/pricing/#social` open the right set (the Services links); choosing a set writes it into the address. Without script: no toggle, both sets one under the other.)
- [x] C10 desktop: pinned levels (LEVEL 01 → 05), the spotlight moves plan to plan, rows draw in one by one, odometer prices. No snapping, no scroll-jacking. (The plans are monoliths that rise from a horizon, each level a step higher; a column of light glides from plan to plan as you scroll; the lit plan's best-for line shows under the horizon like a film subtitle and its price rolls; a LEVEL 03 / 05 counter at the top right. Social has a dashed level above the top: "More than Legendary · Ask us about the Boss plan." Pinned at 900×600 and up when everything fits (both sets at 1366×641; at 1024 wide the social set is too narrow and stands still). Then the full table: rows draw in one by one, the plan names stay at the top while it scrolls.)
- [x] C10 phones: swipe row of plan cards with snap, odometer on each card, the full table below. (A small level meter on each card, a "03 / 05" count under the row, a card's price rolls again when you come back to it. The table becomes one block per row: its name, then the five plans and their values.)
- [x] C1: best-for lines, footnotes, the glossary "What these words mean". (Glossary in three columns, two on tablets, one on phones.)
- [x] Website notes: startups, 45 days, Care ₹699.
- [x] Checked at 360, 390, 1440. Table never wider than the screen. AA everywhere. (Also 1366×641, 1024×700, reduced motion (a still staircase, nothing pinned or rolling), no JavaScript, keyboard. Console clean, no text under 14px on phones. Lowest text contrast 6.3:1 (Quiet on a lit monolith). Pricing page JS 65.5 KB, CSS 51.7 KB. Also fixed on Home: the toggle label "Social media · per month" broke inside a word pair at 390px; now it breaks before "per month".)

## P6 · About and the crew (Opus)
**Prompt:** `Phase P6. Read docs/redesign/PLAN.md (P6) and the files it lists. Build it now, no plan.`

Read: CONTENT "About page", DESIGN C9, C11, prototype credits code.
- [x] Studio intro. C11: one full-screen title card per founder (name huge, role, 2–3 lines, light sweep). (`_src/v2/about.njk`, `assets/css/about.css`, `assets/js/about.js`. The studio paragraph lights up as you read, like Home's. The crew is one "film" on a screen that holds still while the page scrolls: each founder's card takes its turn (one card per 0.8 of a screen), comes into focus, a band of warm light crosses the name and a glint runs along the line under it. A small HUD at the bottom: "The crew", 01 / 06, a progress line. Names, roles, lines and credits now live in `_src/_data/crew.json`; Home's crew list reads the same file.)
- [x] C11: classic end credits roll, scroll-linked, departments, last line "Starring: Your business". (After the cards, on the same screen. The credits move up exactly with the scroll and come into focus as they rise; "Starring: Your business" stops in the middle, holds, and a low sun glows behind it. Nothing snaps.)
- [x] C9: on phones nothing slides sideways; only opacity, blur and a small upward move. (Same film on phones. When the cards don't fit the screen (a phone on its side), the crew becomes plain blocks that come into focus as you scroll. Reduced motion and no script: plain blocks, nothing moves.)
- [x] Vision (long) and "What you can count on". (The long vision is now one shared partial, `v2/vision.njk` with `assets/css/vision.css`, used by Services and About, so the words can't drift apart. Services renders exactly as before. "What you can count on": four big rows with a drawn ochre line; 24 and 45 roll like the prices.)
- [x] No photos until Naren sends real ones. Checked at 390 and 1440. (Also 360, 430, 1024×700, 844×390, reduced motion. No sideways scroll, no phone text under 14px, console clean. About page CSS 43.0 KB, JS 58.3 KB. Everything sits on Space: lowest is "Starring" in Solar on the sun glow, 5.0:1. Also done: the footnote "Need more than Legendary? Ask us about the Boss plan." removed from `pricing.json`, as Naren asked.)

## P7 · Work, Contact, legal, 404 (Sonnet)
**Prompt:** `Phase P7. Read docs/redesign/PLAN.md (P7) and the files it lists. Build it now, no plan.`

Read: CONTENT "Work", "Contact", "404"; old `WEBSITE-CONTENT.md` (Work section only); old `js/sections.js` (the two forms only); `_src/privacy.njk`, `_src/terms.njk`.
- [x] Work: Yauvana case study with the `images/work/` pictures copied to `assets/img/work/`. (`_src/v2/work.njk`, `assets/css/work.css`, `assets/js/work.js`. Title block, then a big still that grows to full size as it rises; The problem, The decision, What was built, What it proves, "We are early", Let's talk. The accent words and alt text are the old page's. "What was built" is a film viewer: on screens 900×600 and up one frame holds in the middle of the screen while the five notes take turns beside it, one at a time like subtitles (View A to D, then a "Live" card); note 1's three scroll-sequence frames change as you scroll. Phones: each view above its note, the sequence changing as it passes. Reduced motion and no script: still pictures. Pictures copied byte for byte.)
- [x] Contact: Let's talk, WhatsApp first, email, Instagram, the short form (Web3Forms, honeypot, 3-second rule, plain error lines, inputs 16px+). (`_src/v2/contact.njk`, `assets/css/contact.css`, `assets/js/contact.js`. "Let's talk." is the page title, lit by foot.js like the end of the other pages; then the form under the old line "Or fill this in and we will come to you." (Naren, 2 Dec): Name, WhatsApp or phone, Business, What you need as six tick boxes (sent as one line), an outlined Send; then What happens next. Inputs 18px. The Web3Forms key is `studio.formKey`. Tested with a stubbed send only: nothing reached the inbox.)
- [x] Privacy and Terms on the v2 layout, updated for the new services (social, ads, SEO). Ask Naren where the old wording no longer fits. (`_src/v2/privacy.njk`, `_src/v2/terms.njk`, `assets/css/doc.css`. Addresses privacy.html and terms.html, so after P9 they replace the old pages at the same addresses; the footer links to them. Naren decided on 2 Dec: 50% up front and 50% after launch (Home and Services "How it works" now say "Pay 50%", CONTENT.md too), no set number of rounds of changes, monthly plans paid in advance and stopped any time. Privacy now: no review form, Instagram added, client accounts and shoots, the two session notes, GitHub Pages as host (P9). Prices from pricing.json (new `care` field). Every decision is in LEGAL-DECISIONS.md.)
- [x] 404 "Lost in space" with `<base href="/">`. (`_src/v2/404.njk`, `assets/css/lost.css`, `assets/js/lost.js`: stars drift slowly towards you; reduced motion still stars. It is /v2/404.html now and becomes /404.html by itself in P9 (its permalink uses urlBase). The base would send the skip link to the home page, so the page points it at its own address. No index, no canonical, no link preview: v2/head.njk now takes `baseAtRoot`, `noindex`, `canonical: false`. Tested at a made-up deep address with a 404 server.)
- Also in P7: the About crew film is about 5 screens on computers, was 8 (about.js `DWELL` 0.8 → 0.33; phones 7.4 → 4.5; the cards' light and glint run on time, so they look the same). `stub.css` deleted (no stubs left). Checked at 360, 390, 430, 1024×700, 1440, reduced motion, keyboard (404 skip link), console clean (a 404 page logs its own 404 status: expected). Per page: Work CSS 38.0 KB, JS 55.9 KB; Contact 34.8 / 55.8; Privacy and Terms 33.0 / 51.3; 404 30.7 / 54.0.

## P8 · Quality pass (Sonnet)
**Prompt:** `Phase P8. Read docs/redesign/PLAN.md (P8). Check every v2 page against the list and fix what fails.`
- [x] Every text/background pair AA (work the numbers out). Focus visible everywhere. (Measured from real screenshots, glyph by glyph, on all 9 pages at 390 and 1440, in motion, in reduced motion and with no script: nothing fails. Tab walk on a computer: a ring on every stop on all 9 pages. Fixed on the way: Services "How it works" sat on the pinned scene, which hung a whole screen below the stage (the "01 / 05" counter showed over the steps; in reduced motion bright contour lines ran through the text, down to 1.8:1) — the scene now ends with the stage (`services.css`, margin moved from the scene to the chapters) and the still picture fades out like the moving one (`services.js`); a chapter link that gets keyboard focus now shows its words in about 0.15s, not after the slow reveal.)
- [x] 360, 390, 430, 1440: no sideways scroll, no text under 14px on phones, taps 44px. (Also the phone menu open at 360, 390, 430: taps, contrast, Esc. Only failure: links inside sentences on Privacy and Terms were 19px tall; on touch screens they now get a 44px tap area (`doc.css`). Console clean everywhere.)
- [x] Reduced motion on every page. No JavaScript: content still readable. (Reduced motion: no looping animation on any page, no hidden words. No script: every page readable and passing contrast; the Contact form still posts. The only "hidden" words are the closed phone menu and decorative glint copies.)
- [x] Per page JS under 150 KB, CSS under 60 KB (hero frames excluded). Images have width, height, alt, lazy. (Largest: Home CSS 54.5 KB, JS 105.5 KB; Services 49.9 / 77.1; Pricing 50.5 / 64.0; the rest less. Every picture has width, height and alt and is lazy, except the first Work picture, which is on screen when the page opens: it loads first (`fetchpriority="high"`).)
- [x] Titles, meta descriptions, OG image, canonical on every page. No "small businesses" anywhere. (The six `[TODO]` descriptions are written: Home, Services, Pricing, Work, About, Contact, 128–158 characters, no "small businesses", no Bengaluru. Privacy and Terms had theirs. 404 has none on purpose (no index, no preview). Every page has its own title and canonical; link preview is a new card, `assets/img/og-image.jpg` (1200×630: the logo, "Dominate your business game.", the sun over the Earth), moved under `assets/` so it ships with the site; the old card stays only for the old site. Naren to look at it.)
- [x] List every remaining `[CONFIRM]` and `[TODO]` for Naren. (None left in `_src`, `assets` or `docs/redesign`. Open items for Naren, not copy: approve the new link-preview card; send one real test from the Contact form (all tests so far used a stubbed send); the domain and sitemap/robots are P9.)

## P9 · Launch (Sonnet)
**Prompt:** `Phase P9. Read docs/redesign/PLAN.md (P9). Plan first and wait for my go.`
- [x] Move the v2 pages from `/v2/` to the real addresses; old site files removed from the build. (The nine pages sit in `_src/` and build at `/`, `/services/`, `/work/`, `/pricing/`, `/about/`, `/contact/`, `/privacy.html`, `/terms.html`, `/404.html`. `_src/v2/` and `v2.json` are gone; `urlBase` is now empty (the templates still read it, harmless). The old addresses `/`, `/privacy.html`, `/terms.html` did not change, so no redirects. Deleted from the folder, all still in git history: root `index.html`, `privacy.html`, `terms.html`, `404.html`, `ignition.html`, `.htaccess`, `robots.txt`, `sitemap.xml`, the folders `css js fonts images frames`, `tools/build-deploy.js` (the Hostinger zip tool), and the old page templates with their head/nav/footer parts. The build copies only `assets`, the icons and `CNAME`: the site is 9.6 MB, it was 20.)
- [x] GitHub Actions workflow: build with Eleventy and publish `_site` to GitHub Pages (keeps `CNAME`). (`.github/workflows/pages.yml`. A pull request into `main` builds and runs `npm run check` only. A push to `main` builds, checks, then publishes `_site/` and nothing else. Node 24; checkout v7, setup-node v7, upload-pages-artifact v5, deploy-pages v5, each input checked against the action's own file. It has not run yet: it cannot until it is on GitHub.)
- [x] `sitemap.xml`, `robots.txt` for the new pages; `node tools/set-domain.js` run. (Templates `_src/sitemap.njk` and `_src/robots.njk` read the domain, so they cannot go stale; the 404 is left out. `tools/set-domain.js` now only checks the address against `CNAME` and says OK for `https://webessy.com`. New: `tools/check-build.js` (`npm run check`, also run by the workflow) checks the build: pages, files, links, pictures, fonts, CSS urls, "/page/#part" links, nothing loaded from other websites, titles, canonicals, analytics once and last, banned words, sitemap, robots, CNAME, 120 + 120 hero frames. I planted eight faults to prove it catches them; it did.)
- [x] Tested on the built site: clean build, `npm run check` all good (9 pages, 313 files). Layout audit on all nine pages at 390 and 1440: no sideways scroll, no small taps, console clean. All nine pages answer 200; the nav marks the right page; `/pricing/#social` opens the social plans; `/services/#vision` lands under the nav; a made-up address shows the 404 page with a real 404 status; the old `/css/`, `/frames/` and `/v2/` are gone. `npm start` works the same. (The audit server now answers a missing address with `404.html`, like GitHub does; the audit tools' default prefix is empty.)
- [ ] Naren merges `redesign` into `main` himself after checking the preview. **Launch day, in this order:**
  1. Look at `assets/img/og-image.jpg`. The new link-preview card goes public with the site and is not approved yet.
  2. `npm start`, open http://localhost:8080. On your phone use the "On Your Network" address it prints.
  3. Commit and push `redesign` (include the new hidden `.github` folder: `git add -A` does). On GitHub open a pull request into `main`. Wait for its "Build and publish" run to go green (it only builds and checks).
  4. Save the old site: `git fetch origin`, then `git push origin origin/main:refs/heads/old-site`.
  5. GitHub, Settings, Pages, Build and deployment, Source: **GitHub Actions**. Do this **before** merging. Left on "Deploy from a branch", the merge would publish the whole repo as it is, notes and prototype included. The custom domain stays as it is.
  6. Merge the pull request. Watch the Actions tab (about 2 to 3 minutes). If the publish step stops on the `github-pages` environment, open Settings, Environments, github-pages and allow the `main` branch.
  7. Open https://webessy.com on phone and computer (hard refresh). Send one real test from the Contact form: every earlier test used a stubbed send. In Google Search Console submit `https://webessy.com/sitemap.xml`.
  8. Something badly wrong? Settings, Pages, Source, "Deploy from a branch", branch `old-site`. The old site is back in a minute or two. Then fix on a branch.

---------------------------------------------------------------------------------------------------
## Optional · a real fire video from Flow
The shader fire (P4) comes first. If you still want real flames, make a loop in Flow and give it to Claude:
> Pure black background. A single wide bed of real flames, filmed straight on, burning steadily upward.
> Natural orange and yellow fire with deep red edges, slow realistic flicker, small embers rising and
> drifting. No logs, no people, no smoke clouds, no text. Locked-off camera, no movement. Seamless loop.

Download it at 1080p and put it in `assets/video/`. Claude blends it in with screen blending, so the black disappears.
