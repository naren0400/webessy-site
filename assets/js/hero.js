/* Webessy hero (home page only): the ascent.
   The film (120 frames) follows the scroll: bright sky, through the clouds, past the golden horizon into
   space. Three lines arrive on the way: Dominate your business game → Rise above the competition → Lead
   your industry. At the top the original sun picture takes over in WebGL and stays alive: the sun boils,
   embers swirl round the cursor, shooting stars cross the sky. Every word picks its colour (Cloud, Space or
   Solar) from the picture behind it, so it always passes contrast.

   C2, faster and not a slideshow: every frame's file is fetched, and the first frames decoded, before the
   film follows the scroll; a thin Solar line along the bottom of the hero shows how far that has got. Until
   then the hero holds frame 1, the lines still change with the scroll, and the page scrolls as normal. Then
   the film moves evenly with the scroll over a short run (150svh, phones 110svh: see hero.css), catches up
   quickly (RATE) and crossfades between frames. Older iPhones cannot hold all 120 frames decoded, so only
   a window of them travels with the film, plus small stand-ins for fast scrolling.

   Also here: the opening title card ("A Webessy Studios production", first visit in a tab).
   With reduced motion this script does nothing: hero.css shows one still picture and all the words. */
(function () {
  'use strict';
  var WX = window.WX;
  var wrap = document.getElementById('heroWrap'), hero = document.getElementById('hero');
  if (!WX || !wrap || !hero || WX.RM) return;
  var clamp = WX.clamp, smooth = WX.smooth, rand = WX.rand, root = document.documentElement;

  /* ------------------------------------------------------------ the film's numbers (were design/prototype/hero-cfg.json)
     pick: which of the original film's 240 frames each of our 120 frames is (the altitude readout uses it).
     Per set, in picture pixels: the picture's size, the sun (x, y, radius) and the horizon, a curve
     y = y0 + (x - x0)² / k given as [x0, y0, k]. focus: the part of the picture kept when it is cropped to fit. */
  var HC = {
    pick: [0, 3, 6, 8, 11, 14, 16, 19, 21, 23, 25, 27, 29, 30, 32, 34, 36, 37, 39, 41, 42, 44, 45, 47, 48, 49, 51, 52,
      53, 54, 55, 56, 57, 59, 60, 61, 62, 64, 65, 66, 67, 68, 69, 70, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84,
      85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 96, 98, 100, 103, 105, 108, 110, 113, 115, 118, 120, 123, 125, 128, 130,
      133, 135, 137, 140, 142, 144, 146, 148, 150, 152, 154, 156, 159, 161, 163, 165, 168, 171, 173, 176, 178, 181, 184,
      187, 190, 193, 197, 201, 205, 208, 212, 216, 220, 223, 227, 231, 235, 239],
    desktop: { dir: 'd', w: 1600, h: 900, sun: [1615.3, 394.0, 231.6], hor: [759.7, 657.2, 14822.5], focus: [0.8, 0.5] },
    mobile: { dir: 'm', w: 608, h: 1080, sun: [626.4, 472.9, 277.9], hor: [-400.3, 788.6, 17787.0], focus: [0.5, 0.5] }
  };
  var N = HC.pick.length;
  var RATE = 16;                                // how quickly the film catches up with the scroll (C2; was 10)
  var BEATS = [[-1, 24], [27, 84], [88, 1e9]];  // the frames each line shows on. The gaps are short, so one line
                                                // is still blowing away while the next one arrives (C2).
  var PORTRAIT = window.matchMedia('(max-width: 759px), (max-aspect-ratio: 100/115)');   // the tall film; same test as hero.css
  var NARROW = window.matchMedia('(max-width: 759px)');   // the phone layout, with the dark veil behind the last line

  var beats = [1, 2, 3].map(function (n) { return document.getElementById('beat' + n); });
  var cue = document.getElementById('cue'), altV = document.getElementById('altV'), altL = document.getElementById('altL');
  var shade = document.getElementById('hShade'), loadLine = document.getElementById('hLoad');
  var fcv = document.getElementById('hFrames'), fctx = fcv.getContext('2d');
  var live = document.getElementById('hLive'), fx = document.getElementById('hFx'), xctx = fx.getContext('2d');

  // The lines are split into letters, and each letter gets its own gust of wind for the way out.
  try {
    beats.forEach(function (b) {
      [].forEach.call(b.querySelectorAll('[data-split]'), function (el) {
        WX.split(el, 'chars').chars.forEach(function (c) {
          c.style.setProperty('--dx', rand(0.25, 1.6).toFixed(2) + 'em');
          c.style.setProperty('--dy', rand(-1.4, -0.3).toFixed(2) + 'em');
          c.style.setProperty('--r', rand(-14, 14).toFixed(1) + 'deg');
          c.style.setProperty('--j', Math.floor(rand(0, 14)));
        });
      });
    });
  } catch (e) { if (window.console) console.error(e); }
  hero.classList.add('is-set');

  /* ------------------------------------------------------------ size and camera */
  var SET = '', CFG = null, W = 1, H = 1, dpr = 1, wrapTop = 0, wrapH = 1, heroH = 1, dirty = true;
  var view = { zoom: 1, ox: 0, oy: 0 };
  function camera(time, motion) {   // cover the hero with the picture; at the top it drifts and breathes a little
    var cover = Math.max(W / CFG.w, H / CFG.h);
    view.zoom = cover * (1 + (0.035 + 0.012 * Math.sin(time * 0.07)) * motion);
    view.ox = (CFG.w - W / view.zoom) * CFG.focus[0] + Math.sin(time * 0.05) * 6 * motion;
    view.oy = (CFG.h - H / view.zoom) * CFG.focus[1] + Math.cos(time * 0.04) * 6 * motion;
  }
  function horY(x) { return CFG.hor[1] + (x - CFG.hor[0]) * (x - CFG.hor[0]) / CFG.hor[2]; }
  function size() {
    W = Math.max(1, hero.clientWidth); H = Math.max(1, hero.clientHeight); dpr = Math.min(window.devicePixelRatio || 1, 2);
    fcv.width = Math.round(W * dpr); fcv.height = Math.round(H * dpr);
    fx.width = Math.round(W * dpr); fx.height = Math.round(H * dpr);
    if (gl) { var q = W < 760 ? 0.85 : Math.min(1, 1.5 / dpr); live.width = Math.round(W * dpr * q); live.height = Math.round(H * dpr * q); }
    wrapTop = wrap.getBoundingClientRect().top + window.scrollY; wrapH = wrap.offsetHeight; heroH = hero.offsetHeight;
    camera(0, 0);
    measure();
    dirty = true;
  }
  // Page positions: where the film ends (the hero then holds while the page slides over it) and where the hero has gone.
  function filmEnd() { return wrapTop + Math.max(0, wrapH - 2 * heroH); }
  function heroEnd() { return wrapTop + Math.max(heroH, wrapH - heroH); }
  WX.state.filmEnd = filmEnd;
  WX.state.heroEnd = heroEnd;
  function goal() {   // the scroll, in film frames (0 to N - 1), evenly
    var run = wrapH - 2 * heroH;
    return run > 0 ? clamp((window.scrollY - wrapTop) / run, 0, 1) * (N - 1) : N - 1;
  }

  /* ------------------------------------------------------------ word colours from the picture */
  // Each frame leaves a small copy of itself (about 128 px on the long side) when it is decoded. The words
  // read their background from those copies, never from the big canvas, so picking colours costs no time.
  var LIN = new Float32Array(256), i;
  for (i = 0; i < 256; i++) { var v = i / 255; LIN[i] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function lum(r, g, b) { return 0.2126 * LIN[r] + 0.7152 * LIN[g] + 0.0722 * LIN[b]; }
  var cs = getComputedStyle(root);
  function token(name, fallback) {   // a colour token, as CSS and as numbers
    var h = cs.getPropertyValue(name).trim(), rgb = fallback;
    if (/^#[0-9a-f]{6}$/i.test(h)) rgb = [1, 3, 5].map(function (k) { return parseInt(h.substr(k, 2), 16); });
    return { css: 'var(' + name + ')', rgb: rgb, l: lum(rgb[0], rgb[1], rgb[2]) };
  }
  var CLOUD = token('--cloud', [238, 237, 232]), SPACE = token('--space', [7, 8, 13]), SOLAR = token('--solar', [255, 86, 29]);

  // A word that neither colour can carry on its own (white cloud and deep blue under one word) gets a soft
  // halo of the opposite colour behind its letters, only as strong as it needs. WCAG counts a halo as the
  // text's background. The numbers in measure() were tuned on screenshots (29 Nov 2026) until every word
  // passed at 360, 390, 430 and 1440, measured 2px round large letters and 1px round small ones.
  var AMAX = 0.85;   // the strongest halo large words get
  var inks = [].map.call(hero.querySelectorAll('.ink'), function (el) {
    var type = el.getAttribute('data-ink');
    return { el: el, beat: el.closest('.beat'), box: null, c: null, halo: '', accent: type === 'accent', big: type !== 'small',
      order: type === 'accent' ? [SOLAR, CLOUD, SPACE] : [CLOUD, SPACE] };
  });
  function measure() {   // where each word sits in the hero, and whether it is large text (WCAG: 24px, or 18.66px bold)
    var hr = hero.getBoundingClientRect();
    inks.forEach(function (k) {
      var s = getComputedStyle(k.el), fs = parseFloat(s.fontSize), fw = parseInt(s.fontWeight, 10) || 400;
      var large = k.large = k.big && (fs >= 24 || (fs >= 18.66 && fw >= 700));
      k.need = large ? 3.35 : 4.9;     // 3:1 and 4.5:1, with room (the small copies miss fine detail)
      k.reach = large ? 0.22 : 0.45;   // how much of the halo is left right by the letters (measured on screenshots)
      k.floor = large ? 0 : 0.9;       // small words always wear a firm halo, like film subtitles
      k.amax = large ? AMAX : 1;
      k.el.classList.toggle('is-small', !large);
      var b = k.el.getBoundingClientRect(), pad = large ? b.height * 0.12 : 0;   // large: the letters, not the empty line above and below
      k.box = [b.left - hr.left, b.top - hr.top + pad, b.width, Math.max(1, b.height - 2 * pad)];
    });
  }
  function veil(y) {   // how dark the phone's veil behind the last line is at height y (0 top, 1 bottom); see .hero__veil
    var t = y / 0.6;
    if (t < 0 || t >= 1) return 0;
    return t < 0.55 ? 0.82 + (0.5 - 0.82) * t / 0.55 : 0.5 * (1 - (t - 0.55) / 0.45);
  }
  function floorShade(y) {   // the soft dark fade along the bottom of the hero, under the altitude and the cue; see .hero__floor
    var t = (y - 0.6) / 0.4;
    return t <= 0 ? 0 : 0.6 * Math.min(1, t);
  }
  var BUF = new Float32Array(4096), SORTED = new Float32Array(4096), RGB = new Uint8Array(4096 * 3);
  var TW = 1, TH = 1, veiled = false;
  function gather(data, box, n) {   // the picture under a box of the hero, added to BUF (brightness) and RGB from n on
    var s = TW / CFG.w, z = view.zoom;
    var x0 = clamp(Math.floor((view.ox + box[0] / z) * s), 0, TW - 1), x1 = clamp(Math.ceil((view.ox + (box[0] + box[2]) / z) * s), x0 + 1, TW);
    var y0 = clamp(Math.floor((view.oy + box[1] / z) * s), 0, TH - 1), y1 = clamp(Math.ceil((view.oy + (box[1] + box[3]) / z) * s), y0 + 1, TH);
    var step = Math.max(1, Math.ceil(Math.sqrt((x1 - x0) * (y1 - y0) / 900)));
    for (var y = y0; y < y1; y += step) {
      var sy = ((y + 0.5) / s - view.oy) * z / H, a = 1 - (1 - (veiled ? veil(sy) : 0)) * (1 - floorShade(sy));
      for (var x = x0; x < x1 && n < BUF.length; x += step) {
        var p = (y * TW + x) * 4, r = data[p], g = data[p + 1], b = data[p + 2];
        if (a) { r = Math.round(r + (SPACE.rgb[0] - r) * a); g = Math.round(g + (SPACE.rgb[1] - g) * a); b = Math.round(b + (SPACE.rgb[2] - b) * a); }
        RGB[n * 3] = r; RGB[n * 3 + 1] = g; RGB[n * 3 + 2] = b;
        BUF[n++] = lum(r, g, b);
      }
    }
    return n;
  }
  function quantile(q, n) {   // the pixel at that point from dark to bright (q = .02: nearly the darkest, leaving out stray specks)
    var v = SORTED[Math.min(n - 1, Math.floor(n * q))];
    for (var i = 0; i < n; i++) if (BUF[i] === v) return [RGB[i * 3], RGB[i * 3 + 1], RGB[i * 3 + 2]];
    return [0, 0, 0];
  }
  function ratio(a, b) { return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }
  function through(px, h, e) { return lum(Math.round(px[0] + (h[0] - px[0]) * e), Math.round(px[1] + (h[1] - px[1]) * e), Math.round(px[2] + (h[2] - px[2]) * e)); }
  function worstAt(c, lo, hi, k, a) {   // colour c's contrast with the darkest and brightest of its background, through a halo of strength a
    var h = (c === SPACE ? CLOUD : SPACE).rgb, e = k.reach * a;
    return Math.min(ratio(c.l, through(lo, h, e)), ratio(c.l, through(hi, h, e)));
  }
  function haloFor(c, lo, hi, k) {   // how strong a halo colour c needs (k.amax + 1 if even the strongest is not enough)
    if (worstAt(c, lo, hi, k, k.floor) >= k.need) return k.floor;
    if (worstAt(c, lo, hi, k, k.amax) < k.need) return k.amax + 1;
    for (var a = k.floor, b = k.amax, i = 0; i < 7; i++) { var m = (a + b) / 2; if (worstAt(c, lo, hi, k, m) >= k.need) b = m; else a = m; }
    return b;
  }
  function paintInks(a, b) {   // a: the frame on screen, b: the one fading in over it (or -1)
    var A = L.thumbs[a], B = b >= 0 ? L.thumbs[b] : null;
    if (!A) return;
    veiled = NARROW.matches && hero.classList.contains('b3-on');
    inks.forEach(function (k) {
      if (!k.box || (k.beat && !k.beat.classList.contains('is-on'))) return;
      var n = gather(A, k.box, 0);
      if (B) n = gather(B, k.box, n);
      SORTED.set(BUF.subarray(0, n)); SORTED.subarray(0, n).sort();
      // The colour that needs the least halo. The accent stays Solar unless that needs a lot more; any other
      // word keeps the colour it has unless another is clearly better (both margins stop flicker). If no
      // colour passes, the one that comes closest.
      var lo = quantile(0.02, n), hi = quantile(0.98, n), best = 0, i;
      var need = k.order.map(function (o) { return haloFor(o, lo, hi, k); });
      for (i = 1; i < need.length; i++) if (need[i] < need[best]) best = i;
      if (need[best] > k.amax) {
        for (var bw = -1, j = 0; j < k.order.length; j++) { var w = worstAt(k.order[j], lo, hi, k, k.amax); if (w > bw) { bw = w; best = j; } }
      } else {
        i = k.order.indexOf(k.c);
        if (k.accent && need[0] <= k.amax && need[0] <= need[best] + (i === 0 ? 0.4 : 0.25)) best = 0;
        else if (i >= 0 && need[i] <= k.amax && need[i] <= need[best] + 0.12) best = i;
      }
      var c = k.order[best], s = Math.ceil(Math.min(k.amax, need[best]) * 20) / 20;
      var halo = s ? 'rgb(var(--' + (c === SPACE ? 'cloud' : 'space') + '-rgb) / ' + s + ')' : 'transparent';
      if (c !== k.c) { k.c = c; k.el.style.setProperty('--c', c.css); }
      if (halo !== k.halo) { k.halo = halo; k.el.style.setProperty('--halo', halo); }
    });
  }

  /* ------------------------------------------------------------ frames: keep every file, decode only some */
  // All 120 files are fetched and kept as they are (about 5 MB desktop, 3 MB phone). All of them decoded would
  // take 690 MB (desktop) or 315 MB (phone), too much for older iPhones. So only these are held decoded:
  //   a window of HOLD full-size frames that travels with the film: the frame on screen, the way to where the
  //   scroll is, more ahead of it and a few behind. The rest are let go with close().
  //   stand-ins: every STEP-th frame at a third of the size, made once and kept. While the film races (a
  //   flick, a jump) faster than frames can be decoded, they carry it: no waiting, never blank.
  // Together about 135 MB (desktop) or 60 MB (phone).
  // Decoding, without holding up the page:
  //   Chrome and Edge: createImageBitmap(file).
  //   Safari, every iPhone browser, Firefox (there createImageBitmap(file) is reported to hold up the page):
  //   img.decode(), then createImageBitmap(img), so the frame can still be closed.
  //   Pages opened from disk (no fetch): plain pictures.
  var HOLD = 20, BEHIND = 4, STEP = 4;   // full-size frames held; how many of them behind; a stand-in every STEP-th
  function hasStandIn(k) { return k % STEP === 0 || k === N - 1; }
  var STAND = HC.pick.map(function (p, k) { return k; }).filter(hasStandIn);
  var FETCH = location.protocol !== 'file:' && typeof fetch === 'function';
  var BITMAP = typeof createImageBitmap === 'function';
  var DIRECT = FETCH && BITMAP && /Google/.test(navigator.vendor || '');
  var DECODERS = DIRECT ? 4 : 3;         // frames decoding at the same time
  var L = null, firstDone = null, firstFrame = new Promise(function (res) { firstDone = res; });
  var tcv = document.createElement('canvas'), tctx = tcv.getContext('2d', { willReadFrequently: true });
  function pad(n) { return ('00' + n).slice(-3); }
  function path(job, k) { return '/assets/film/' + job.cfg.dir + '/' + pad(k + 1) + '.webp'; }
  function free(src) {   // let a decoded frame go
    if (!src) return;
    if (src.close) src.close();
    else if (src.getContext) src.width = src.height = 0;
    else { src.onload = src.onerror = null; src.removeAttribute('src'); }
  }
  function standIn(job, src) {   // a copy a third of the size
    var c = document.createElement('canvas');
    c.width = Math.round(job.cfg.w / 3); c.height = Math.round(job.cfg.h / 3);
    var x = c.getContext('2d', { willReadFrequently: true });   // never read: this keeps the full frame off the graphics card
    x.imageSmoothingQuality = 'high';
    x.drawImage(src, 0, 0, c.width, c.height);
    return c;
  }
  function picture(url) {
    return new Promise(function (res, rej) {
      var im = new Image();
      im.decoding = 'async';
      im.onload = function () { if (im.decode) im.decode().then(function () { res(im); }, function () { res(im); }); else res(im); };
      im.onerror = rej;
      im.src = url;
    });
  }
  function thumb(job, k, src) {   // the small copy of a frame, for the word colours: made once, then kept
    if (job !== L || job.thumbs[k]) return;
    try {
      tctx.drawImage(src, 0, 0, TW, TH);
      job.thumbs[k] = tctx.getImageData(0, 0, TW, TH).data;
    } catch (e) { /* opened from disk: the canvas may not be read, so the words keep the colour they have */ }
  }
  function fromPicture(job, k, file) {   // through an <img>: Safari, Firefox, from disk, and if the direct way fails
    var url = file ? URL.createObjectURL(file) : path(job, k);
    function done() { if (file) URL.revokeObjectURL(url); }
    return picture(url).then(function (im) {
      thumb(job, k, im);
      if (!file || !BITMAP) return im;
      return createImageBitmap(im).then(function (bm) { free(im); return bm; }, function () { return im; });
    }).then(function (src) { done(); return src; }, function (e) { done(); throw e; });
  }
  function decode(job, k, forWindow) {
    var file = job.file[k], began = performance.now();
    job.busy[k] = true; job.working++;
    if (forWindow) job.coming++;
    (file && DIRECT ? createImageBitmap(file).catch(function () { return fromPicture(job, k, file); }) : fromPicture(job, k, file))
      .then(function (src) {
        if (job !== L) { free(src); return; }
        job.lag += (Math.min(0.25, (performance.now() - began) / 1000) - job.lag) * 0.2;   // how long a frame takes here
        thumb(job, k, src);
        if (hasStandIn(k) && !job.small[k]) job.small[k] = standIn(job, src);
        if (job.held < HOLD && (forWindow || job.keep[k])) { job.store[k] = src; job.held++; } else free(src);
        if (Math.abs(k - cur) < STEP) dirty = true;   // it may sharpen the picture on screen
      })
      .catch(function () { job.bad[k] = true; /* a frame that will not load: the frames next to it stand in */ })
      .then(function () {
        if (job !== L) return;
        job.busy[k] = false; job.working--;
        if (forWindow) job.coming--;
        if (k === 0) { dirty = true; firstDone(); }
        pump(job); progress(job);
      });
  }
  function letGo(job) {   // close the held frame furthest from the film that the window no longer asks for
    var far = -1, most = -1;
    for (var k = 0; k < N; k++) if (job.store[k] && !job.keep[k] && Math.abs(k - cur) > most) { most = Math.abs(k - cur); far = k; }
    if (far < 0) return false;
    free(job.store[far]); job.store[far] = null; job.held--;
    return true;
  }
  function pump(job) {   // start decoding what is missing, a few frames at a time
    if (job !== L || (job.ready && job.racing)) return;   // racing: decoding now would only slow the film down
    var i, k;
    for (i = 0; i < job.want.length && job.working < DECODERS; i++) {   // the window, never holding more than HOLD
      k = job.want[i];
      if (job.store[k] || job.busy[k] || job.bad[k] || job.file[k] === undefined) continue;
      if (job.held + job.coming >= HOLD && !letGo(job)) break;
      decode(job, k, true);
    }
    for (i = 0; i < STAND.length && job.working < DECODERS; i++) {      // then the stand-ins (all made while loading)
      k = STAND[i];
      if (!job.small[k] && !job.busy[k] && !job.bad[k] && job.file[k] !== undefined) decode(job, k, false);
    }
  }
  // The window: the full-size frames to hold, the most urgent first. at: the film now; to: where the scroll is.
  function plan(job, at, to) {
    var want = [], keep = new Uint8Array(N), a = Math.floor(at), z = Math.floor(to), way = z < a ? -1 : 1, k, i;
    function add(k) { if (k >= 0 && k < N && !keep[k] && want.length < HOLD) { keep[k] = 1; want.push(k); } }
    add(a); add(a + 1); add(z); add(z + 1);                                     // on screen now, and where it is going
    for (k = a + way; (z - k) * way > 0 && want.length < HOLD - BEHIND; k += way) add(k);       // the way there
    for (i = 1; i < N && want.length < HOLD - BEHIND; i++) add(z + dir * i);    // ahead of the scroll
    for (i = 1; i <= BEHIND; i++) add(a - dir * i);                             // a few behind, in case it turns round
    for (i = 1; i < N && want.length < HOLD; i++) { add(z + dir * i); add(a - dir * i); }       // near an end: use the room left
    job.want = want; job.keep = keep;
  }
  function steer(at, to) {   // move the window when the film or the scroll has moved on, or has stopped racing
    var key = Math.floor(at) + ' ' + Math.floor(to) + ' ' + dir + ' ' + L.racing;
    if (key === L.key) return;
    L.key = key;
    plan(L, at, to); pump(L); progress(L);
  }
  // The loading line: the files, then the first window and the stand-ins. Then the film follows the scroll.
  function progress(job) {
    if (job.ready) return;
    var n = job.want.filter(function (k) { return job.store[k] || job.bad[k]; }).length;
    var s = STAND.filter(function (k) { return job.small[k] || job.bad[k]; }).length;
    var all = job.got === N && n === job.want.length && s === STAND.length;
    job.p = all ? 1 : Math.max(job.p, (job.got + n + s) / (N + HOLD + STAND.length));
    loadLine.style.setProperty('--p', job.p.toFixed(3));
    if (all) { job.ready = true; dirty = true; hero.classList.add('is-ready'); loadLine.classList.add('is-done'); loadEnd(); }
  }
  function pull(job) {   // fetch the files, six at a time: the window's first, then the rest in order
    if (job !== L) return;
    var k = -1, i;
    for (i = 0; i < job.want.length && k < 0; i++) if (!job.asked[job.want[i]]) k = job.want[i];
    for (i = 0; i < N && k < 0; i++) if (!job.asked[i]) k = i;
    if (k < 0) return;
    job.asked[k] = true;
    function arrived(file) {
      if (job !== L) return;
      job.file[k] = file; job.got++;
      pump(job); progress(job); pull(job);
    }
    (FETCH ? fetch(path(job, k)).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); }) : Promise.resolve(null))
      .then(arrived, function () { arrived(null); });   // no file: decoding tries the address as a picture
  }
  function load(set) {
    if (L) { L.store.forEach(free); L.small.forEach(free); L.store.length = L.small.length = 0; }
    SET = set; CFG = HC[set];
    var s = 192 / Math.max(CFG.w, CFG.h);
    TW = tcv.width = Math.round(CFG.w * s); TH = tcv.height = Math.round(CFG.h * s);
    L = { cfg: CFG, file: [], asked: [], got: 0, store: [], small: [], busy: [], bad: [], thumbs: [], held: 0, working: 0,
      coming: 0, lag: 0.05, racing: false, want: [], keep: null, key: '', p: 0, ready: false };
    hero.classList.remove('is-ready'); loadLine.classList.remove('is-done'); loadLine.style.setProperty('--p', '0');
    liveReady = false; cur = 0; aim = 0; dir = 1; speed = 0; dirty = true;
    plan(L, 0, 0);
    for (var w = 0; w < 6; w++) pull(L);
  }
  function shot(k) { return L.store[k] || L.small[k]; }   // the frame if it is held, else its stand-in
  function nearest(k) {
    if (shot(k)) return k;
    for (var d = 1; d < N; d++) { if (shot(k - d)) return k - d; if (shot(k + d)) return k + d; }
    return -1;
  }
  function drawFilm(f) {   // film position f: the frames either side of it, crossfaded
    var a = Math.floor(f), b = a + 1, t = 0;
    while (a >= 0 && !shot(a)) a--;
    while (b < N && !shot(b)) b++;
    if (a >= 0 && b < N && b - a <= STEP) t = (f - a) / (b - a);
    else { a = b = nearest(Math.round(f)); if (a < 0) return; }
    camera(0, 0);
    var z = view.zoom * dpr, dw = CFG.w * z, dh = CFG.h * z, x = -view.ox * z, y = -view.oy * z;
    fctx.globalAlpha = 1; fctx.drawImage(shot(a), x, y, dw, dh);
    var fade = t > 0.02 && b !== a;
    if (fade) { fctx.globalAlpha = t; fctx.drawImage(shot(b), x, y, dw, dh); fctx.globalAlpha = 1; }
    paintInks(a, fade ? b : -1);
  }

  /* ------------------------------------------------------------ the three lines */
  var state = [true, false, false], timers = [0, 0, 0], go = false;
  function setBeat(i, on) {
    if (state[i] === on) return;
    state[i] = on;
    var b = beats[i];
    clearTimeout(timers[i]);
    if (on) {
      b.classList.add('is-on'); b.classList.remove('is-out');
      void b.offsetWidth;   // the letters start again from below, even if they were still blowing away
      b.classList.add('is-in');
      if (i === 2) hero.classList.add('b3-on');
    } else {
      b.classList.remove('is-in'); b.classList.add('is-out');
      if (i === 2) hero.classList.remove('b3-on');
      timers[i] = setTimeout(function () { if (!state[i]) b.classList.remove('is-out', 'is-on'); }, 1500);
    }
    dirty = true;
  }
  beats[0].classList.add('is-on');
  function begin() { if (go) return; go = true; state[0] = false; dirty = true; }

  /* ------------------------------------------------------------ altitude (km) by film frame */
  var ALT = [[0, 1.2], [44, 2.0], [100, 3.6], [165, 12], [200, 50], [226, 85], [239, 100]];
  function altitude(fs) {
    for (var i = 1; i < ALT.length; i++) if (fs <= ALT[i][0]) {
      var a = ALT[i - 1], b = ALT[i], t = (fs - a[0]) / (b[0] - a[0]);
      return Math.exp(Math.log(a[1]) + (Math.log(b[1]) - Math.log(a[1])) * t);
    }
    return 100;
  }
  var lastAlt = '', lastLayer = '';
  function hud(f) {
    var k = Math.floor(f), t = f - k, fs = HC.pick[k] + (HC.pick[Math.min(N - 1, k + 1)] - HC.pick[k]) * t;
    var km = altitude(fs), s = ('00' + km.toFixed(1)).slice(-5);
    if (s !== lastAlt) { altV.textContent = s; lastAlt = s; }
    var layer = km >= 99.95 ? 'Kármán line · Space' : km < 12 ? 'Troposphere' : km < 50 ? 'Stratosphere' : km < 85 ? 'Mesosphere' : 'Thermosphere';
    if (layer !== lastLayer) { altL.textContent = layer; lastLayer = layer; }
  }

  /* ------------------------------------------------------------ the living sun (WebGL, on the original sun picture) */
  var gl = null, U = {}, liveReady = false, endImg = null;
  var FS = [
    'uniform sampler2D u_tex; uniform vec2 u_res; uniform vec2 u_img; uniform float u_time;',
    'uniform vec3 u_sun; uniform vec3 u_hc; uniform float u_glow; uniform float u_motion;',
    'uniform vec2 u_par; uniform vec3 u_depth; uniform float u_zoom; uniform vec2 u_origin;',
    'float h12(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }',
    'float vn(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(h12(i), h12(i + vec2(1.0, 0.0)), u.x), mix(h12(i + vec2(0.0, 1.0)), h12(i + vec2(1.0, 1.0)), u.x), u.y); }',
    'const mat2 R = mat2(1.6, 1.2, -1.2, 1.6);',
    'float fbm(vec2 p){ float v = 0.0; float a = 0.5; for (int i = 0; i < 4; i++){ v += a * vn(p); p = R * p; a *= 0.5; } return v; }',
    'float sm(float a, float b, float x){ float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }',
    'vec3 tex(vec2 s){ return texture2D(u_tex, clamp(s / u_img, 0.0, 1.0)).rgb; }',
    'void main(){',
    '  vec2 fc = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);',
    '  vec2 P = u_origin + fc / u_zoom;',
    '  float t = u_time;',
    '  float hy = u_hc.y + (P.x - u_hc.x) * (P.x - u_hc.x) / u_hc.z;',
    '  float earthW = sm(hy - 30.0, hy + 8.0, P.y);',
    '  float d0 = length(P - u_sun.xy) / u_sun.z;',
    '  float sunW = (1.0 - sm(1.5, 2.4, d0)) * (1.0 - earthW);',
    '  P += u_par * (u_depth.x + (u_depth.y - u_depth.x) * sunW + (u_depth.z - u_depth.x) * earthW) * u_motion;',
    '  vec2 dv = P - u_sun.xy; float dist = length(dv); float d = dist / u_sun.z; vec2 dir = dv / max(dist, 1.0);',
    '  vec2 S = P;',
    '  float inside = 1.0 - sm(0.92, 1.0, d);',
    '  S += (vec2(fbm(P / 60.0 + vec2(t * 0.07, -t * 0.05)), fbm(P / 60.0 + vec2(5.2 - t * 0.06, 1.3 + t * 0.04))) - 0.5) * 8.0 * inside * u_motion;',
    '  float ring = sm(0.9, 1.04, d) * (1.0 - sm(1.25, 2.1, d));',
    '  float ang = atan(dv.y, dv.x);',
    '  S -= dir * (fbm(vec2(ang * 5.0, d * 3.5 - t * 0.35)) - 0.5) * 22.0 * ring * u_motion;',
    '  S += vec2(-dir.y, dir.x) * (fbm(vec2(ang * 9.0 + 3.0, d * 6.0 - t * 0.5)) - 0.5) * 9.0 * ring * u_motion;',
    '  float near = sm(hy, hy + 160.0, P.y);',
    '  S += vec2(fbm(P / 45.0 + vec2(t * 0.06, 0.0)) - 0.5, fbm(P / 45.0 + vec2(2.0, t * 0.05)) - 0.5) * 6.0 * earthW * u_motion;',
    '  vec3 col;',
    '  if (earthW > 0.001){',
    '    float speed = (1.2 + 5.0 * near) * u_motion;',
    '    float ph1 = fract(t / 6.0); float ph2 = fract(t / 6.0 + 0.5);',
    '    vec3 drift = mix(tex(S + vec2(ph1 * 6.0 * speed, 0.0)), tex(S + vec2(ph2 * 6.0 * speed, 0.0)), abs(ph1 * 2.0 - 1.0));',
    '    col = mix(tex(S), drift, earthW);',
    '  } else { col = tex(S); }',
    '  col *= 1.0 + (fbm(P / 22.0 + vec2(t * 0.12, t * 0.09)) - 0.5) * 0.35 * inside * u_motion;',
    '  float pulse = 0.86 + 0.1 * sin(t * 0.55) + 0.12 * (vn(vec2(t * 0.35, 1.7)) - 0.5);',
    '  float halo = d < 1.0 ? 1.0 : exp(-(d - 1.0) * 2.4);',
    '  col += vec3(1.0, 0.42, 0.12) * (halo * 0.22 + exp(-d * 0.85) * 0.16) * u_glow * pulse;',
    '  col += vec3(1.0, 0.86, 0.6) * (1.0 - sm(0.0, 0.95, d)) * 0.12 * u_glow * pulse;',
    '  col *= 1.0 + earthW * exp(-dist / 600.0) * 0.2 * u_glow * (pulse - 0.86) * 4.0;',
    '  col += vec3(0.08, 0.22, 0.6) * exp(-abs(P.y - hy + 4.0) / 6.0) * (0.12 + 0.06 * sin(t * 0.8)) * u_motion;',
    '  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));',
    '  float star = sm(0.12, 0.35, l) * (1.0 - earthW) * sm(1.9, 2.4, d);',
    '  col *= 1.0 + star * (vn(floor(P / 2.0) * 0.37 + t * (0.6 + h12(floor(P / 2.0)) * 1.4)) - 0.5) * 1.1 * u_motion;',
    '  col += (h12(fc + fract(t) * 91.0) - 0.5) * 0.022 * u_motion;',
    '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);',
    '}'
  ].join('\n');
  function initGL() {   // once (and again if the graphics card drops the context)
    try { gl = live.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); } catch (e) { gl = null; }
    if (!gl) { gl = false; return false; }
    try {
      var sh = function (type, src) {
        var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
        return s;
      };
      var hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
      var prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}'));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, 'precision ' + (hp && hp.precision > 0 ? 'highp' : 'mediump') + ' float;\n' + FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      ['u_tex', 'u_res', 'u_img', 'u_time', 'u_sun', 'u_hc', 'u_glow', 'u_motion', 'u_par', 'u_depth', 'u_zoom', 'u_origin']
        .forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); });
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.uniform1i(U.u_tex, 0);
      gl.uniform3f(U.u_depth, 2, 5, 14);
    } catch (e) { if (window.console) console.warn('Hero: the living sun is off (' + e.message + ')'); gl = false; return false; }
    return true;
  }
  function setEnd(im) {   // the original sun picture: the same framing as the last frame
    if (gl === false || (!gl && !initGL())) return;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
    gl.uniform2f(U.u_img, CFG.w, CFG.h);
    gl.uniform3f(U.u_sun, CFG.sun[0], CFG.sun[1], CFG.sun[2]);
    gl.uniform3f(U.u_hc, CFG.hor[0], CFG.hor[1], CFG.hor[2]);
    liveReady = true;
    size();
  }
  function loadEnd() {   // after the frames, so it never slows them down
    var set = SET, im = new Image();
    im.decoding = 'async';
    im.onload = function () { if (set === SET) { endImg = im; setEnd(im); } };
    im.src = '/assets/img/end-' + HC[set].dir + '.jpg';
  }
  live.addEventListener('webglcontextlost', function (e) { e.preventDefault(); gl = null; liveReady = false; }, false);
  live.addEventListener('webglcontextrestored', function () { if (endImg) setEnd(endImg); }, false);

  /* ------------------------------------------------------------ embers and shooting stars */
  var par = { x: 0, y: 0, tx: 0, ty: 0 }, ptr = { x: 0, y: 0, vx: 0, vy: 0, on: false, t: 0 };
  function toScreen(x, y, shift) { return [(x - view.ox - par.x * shift) * view.zoom, (y - view.oy - par.y * shift) * view.zoom]; }
  var embers = [], clock = 0, spawnAt = 0;
  function ember(e, x, y, vx, vy) {
    var SUN = CFG.sun;
    e = e || {};
    if (x === undefined) {   // off the edge of the sun
      var a = rand(0, Math.PI * 2), r = SUN[2] * rand(0.96, 1.08);
      e.x = SUN[0] + Math.cos(a) * r; e.y = SUN[1] + Math.sin(a) * r;
      var out = rand(6, 38), side = rand(-20, 20);
      e.vx = Math.cos(a) * out - Math.sin(a) * side; e.vy = Math.sin(a) * out + Math.cos(a) * side;
      e.life = rand(2.5, 7);
    } else {                 // thrown by the cursor
      e.x = x + rand(-5, 5); e.y = y + rand(-5, 5);
      e.vx = vx * rand(0.15, 0.4) + rand(-26, 26); e.vy = vy * rand(0.15, 0.4) + rand(-26, 26);
      e.life = rand(1.2, 2.8);
    }
    e.age = 0; e.size = Math.random() < 0.12 ? rand(1.4, 2.4) : rand(0.5, 1.3); e.hot = Math.random(); e.seed = rand(0, 100);
    return e;
  }
  function seedEmbers() {
    embers.length = 0;
    for (var k = 0, max = SET === 'mobile' ? 140 : 280; k < max; k++) { var e = ember(); e.age = rand(0, e.life); embers.push(e); }
  }
  function stepEmbers(dt, glow) {
    var SUN = CFG.sun;
    clock += dt;
    var active = ptr.on && Date.now() - ptr.t < 900;
    if (active) {
      var cd = Math.hypot(ptr.x - SUN[0], ptr.y - SUN[1]), sp = Math.hypot(ptr.vx, ptr.vy);
      if (cd < SUN[2] * 2.2 && sp > 40) {
        spawnAt += dt * Math.min(140, sp * 0.2);
        while (spawnAt >= 1) {
          spawnAt -= 1;
          var oldest = 0, most = -1;
          for (var j = 0; j < embers.length; j += 7) { var r0 = embers[j].age / embers[j].life; if (r0 > most) { most = r0; oldest = j; } }
          ember(embers[oldest], ptr.x, ptr.y, ptr.vx, ptr.vy);
        }
      }
    }
    xctx.globalCompositeOperation = 'lighter';
    for (var k = 0; k < embers.length; k++) {
      var e = embers[k];
      e.age += dt;
      if (e.age > e.life) { ember(e); continue; }
      e.vx += (Math.sin(e.y * 0.021 + clock * 1.1 + e.seed) + Math.sin(e.y * 0.047 - clock * 0.7)) * 20 * dt;
      e.vy += (Math.cos(e.x * 0.019 - clock * 0.9 + e.seed) + Math.cos(e.x * 0.043 + clock * 0.6)) * 20 * dt;
      if (active) {
        var dx = e.x - ptr.x, dy = e.y - ptr.y, dd = Math.sqrt(dx * dx + dy * dy) + 0.001;
        if (dd < 240) { var f = 1 - dd / 240; f *= f; e.vx += (-dy / dd * 220 + ptr.vx * 0.9) * f * dt; e.vy += (dx / dd * 220 + ptr.vy * 0.9) * f * dt; }
      }
      e.vx *= 1 - 0.6 * dt; e.vy *= 1 - 0.6 * dt;
      e.x += e.vx * dt; e.y += e.vy * dt;
      var q = e.age / e.life, alpha = Math.min(1, q * 5) * Math.pow(1 - q, 1.4) * (0.5 + 0.5 * glow);
      var p = toScreen(e.x, e.y, 5);
      if (p[0] < -12 || p[0] > W + 12 || p[1] < -12 || p[1] > H + 12) continue;
      var s = e.size * Math.max(0.8, view.zoom * 1.2);
      var c = q < 0.3 * (0.5 + e.hot) ? '255,220,160' : q < 0.65 ? '255,128,48' : '255,86,29';
      xctx.fillStyle = 'rgba(' + c + ',' + (alpha * 0.34).toFixed(3) + ')';
      xctx.beginPath(); xctx.arc(p[0], p[1], s * 2.6, 0, 6.2832); xctx.fill();
      xctx.fillStyle = 'rgba(' + c + ',' + alpha.toFixed(3) + ')';
      xctx.beginPath(); xctx.arc(p[0], p[1], s, 0, 6.2832); xctx.fill();
    }
  }
  var stars = [], nextStar = 2.5;
  function stepStars(dt, motion) {
    nextStar -= dt;
    if (nextStar <= 0 && motion > 0.9) {
      var left = Math.random() < 0.6, ang = rand(0.28, 0.6) * (left ? 1 : -1) + (left ? Math.PI : 0);
      var sx = rand(W * 0.15, W * 0.85), floor = (horY(view.ox + sx / view.zoom) - view.oy) * view.zoom;
      stars.push({ x: sx, y: rand(H * 0.04, Math.max(H * 0.1, floor * 0.45)), dx: Math.cos(ang), dy: Math.abs(Math.sin(ang)),
        speed: rand(700, 1300) * (W < 760 ? 0.7 : 1), len: rand(110, 230) * (W < 760 ? 0.6 : 1), age: 0, life: rand(0.55, 1.0), floor: floor - 10 });
      nextStar = rand(2.5, 6.5);
    }
    xctx.globalCompositeOperation = 'lighter'; xctx.lineCap = 'round';
    for (var k = stars.length - 1; k >= 0; k--) {
      var s = stars[k]; s.age += dt;
      var hx = s.x + s.dx * s.speed * s.age, hy = s.y + s.dy * s.speed * s.age, q = s.age / s.life;
      if (q >= 1 || hy > s.floor) { stars.splice(k, 1); continue; }
      var fade = Math.min(1, q * 6) * (1 - q), tl = s.len * Math.min(1, q * 3), tx = hx - s.dx * tl, ty = hy - s.dy * tl;
      var g = xctx.createLinearGradient(hx, hy, tx, ty);
      g.addColorStop(0, 'rgba(235,240,255,' + (0.95 * fade).toFixed(3) + ')');
      g.addColorStop(0.25, 'rgba(160,190,255,' + (0.45 * fade).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(120,150,255,0)');
      xctx.strokeStyle = g; xctx.lineWidth = 1.6;
      xctx.beginPath(); xctx.moveTo(hx, hy); xctx.lineTo(tx, ty); xctx.stroke();
      var h = xctx.createRadialGradient(hx, hy, 0, hx, hy, 6);
      h.addColorStop(0, 'rgba(255,255,255,' + (0.9 * fade).toFixed(3) + ')'); h.addColorStop(1, 'rgba(255,255,255,0)');
      xctx.fillStyle = h; xctx.beginPath(); xctx.arc(hx, hy, 6, 0, 6.2832); xctx.fill();
    }
  }
  var lastMove = 0;
  window.addEventListener('pointermove', function (e) {
    par.tx = (e.clientX / W) * 2 - 1; par.ty = (e.clientY / H) * 2 - 1;
    var now = performance.now(), qx = view.ox + e.clientX / view.zoom + par.x * 5, qy = view.oy + e.clientY / view.zoom + par.y * 5;
    var dt = Math.max(16, now - lastMove) / 1000;
    if (ptr.on) { ptr.vx = (qx - ptr.x) / dt; ptr.vy = (qy - ptr.y) / dt; }
    ptr.x = qx; ptr.y = qy; ptr.on = true; ptr.t = Date.now(); lastMove = now;
  }, { passive: true });
  document.addEventListener('pointerout', function (e) { if (!e.relatedTarget) { ptr.on = false; par.tx = par.ty = 0; } });

  /* ------------------------------------------------------------ the one loop (on the shared clock) */
  var cur = 0, alive = false, arrived = 0, t0 = performance.now(), lastShade = -1, cueGone = false;
  // for the window of decoded frames: where the scroll was heading (aim), which way (dir) and how fast the
  // film moves (speed, frames a second)
  var aim = 0, dir = 1, speed = 0;
  WX.onFrame(function (dt, T, now) {
    var sy = window.scrollY;
    if (sy > heroEnd() + 10) {   // the page has covered the hero: nothing to draw until it comes back
      if (alive) { alive = false; hero.classList.remove('alive'); }
      if (L.ready && cur !== N - 1) { cur = N - 1; dirty = true; }
      speed = 0; L.racing = false; steer(N - 1, N - 1);   // the window waits at the end of the film
      return;
    }
    var fe = filmEnd(), sh = Math.round(smooth(fe, fe + H * 0.95, sy) * 1000) / 1000;
    if (sh !== lastShade) { shade.style.opacity = sh; lastShade = sh; }

    // The words follow the scroll. The picture follows it smoothly, once the film is loaded (until then, frame 1).
    var g = goal();
    if ((g - aim) * dir > 0) aim = g;                              // which way the scroll is going
    else if (Math.abs(g - aim) > 0.75) { dir = -dir; aim = g; }    // it has really turned round
    if (go) { for (var i = 0; i < 3; i++) setBeat(i, g >= BEATS[i][0] && g < BEATS[i][1]); }
    if (cue && (sy > 30) !== cueGone) { cueGone = sy > 30; cue.classList.toggle('is-gone', cueGone); }
    var was = cur;
    if (L.ready) {
      var nc = cur + (g - cur) * (1 - Math.exp(-dt * RATE));
      if (Math.abs(g - nc) < 0.01) nc = g;
      if (nc !== cur) { cur = nc; dirty = true; }
    }
    speed += (Math.abs(cur - was) / Math.max(dt, 0.008) - speed) * Math.min(1, dt * 15);
    // racing: more than 1.5 frames go by in the time one takes to decode (under 1 ends it)
    L.racing = speed * L.lag / DECODERS > (L.racing ? 1 : 1.5);
    if (dirty && (L.ready || L.store[0])) { dirty = false; drawFilm(cur); hud(cur); }
    steer(cur, g);

    var atEnd = liveReady && L.ready && cur >= N - 1.02;
    if (atEnd && !alive) { alive = true; arrived = now; hero.classList.add('alive'); }
    if (!atEnd && alive) { alive = false; hero.classList.remove('alive'); stars.length = 0; nextStar = 2.5; }
    if (!alive || !gl) return;

    var time = (now - t0) / 1000, since = (now - arrived) / 1000;
    var motion = smooth(0, 1, since / 2.5), glow = smooth(0, 1, (since - 0.4) / 3);
    par.x += (par.tx - par.x) * Math.min(1, dt * 3); par.y += (par.ty - par.y) * Math.min(1, dt * 3);
    camera(time, motion);
    gl.viewport(0, 0, live.width, live.height);
    gl.uniform2f(U.u_res, live.width, live.height);
    gl.uniform1f(U.u_time, time); gl.uniform1f(U.u_motion, motion); gl.uniform1f(U.u_glow, glow);
    gl.uniform1f(U.u_zoom, view.zoom * live.width / W);
    gl.uniform2f(U.u_origin, view.ox, view.oy);
    gl.uniform2f(U.u_par, par.x, par.y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    xctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    xctx.globalCompositeOperation = 'source-over';
    xctx.clearRect(0, 0, W, H);
    if (motion > 0.01) { stepEmbers(dt * motion, glow); stepStars(dt, motion); }
  });

  /* ------------------------------------------------------------ start */
  load(PORTRAIT.matches ? 'mobile' : 'desktop');
  seedEmbers();
  size();
  // When the hero changes size: new canvas sizes, and the other film if the screen turned from wide to tall.
  var swap = 0;
  if ('ResizeObserver' in window) {
    var first = true;
    new ResizeObserver(function () {
      if (first) { first = false; return; }   // the first call is the size we already have
      size();
      clearTimeout(swap);
      swap = setTimeout(function () {
        var set = PORTRAIT.matches ? 'mobile' : 'desktop';
        if (set !== SET) { load(set); seedEmbers(); size(); }
      }, 400);
    }).observe(hero);
  } else window.addEventListener('resize', size);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); dirty = true; });

  // "Scroll to ascend" rides up to the top of the climb, where the last line and its button are.
  if (cue) cue.addEventListener('click', function (e) {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    WX.scrollTo(filmEnd() + 2, { duration: 3 });
    beats[2].focus({ preventScroll: true });
  });

  /* ------------------------------------------------------------ the opening title card, then the first line */
  // The first line rises when the title card has gone, the fonts are in and frame 1 is ready (or after 1.5 s).
  var waits = 2;
  function step() { if (--waits === 0) begin(); }
  Promise.race([
    Promise.all([document.fonts && document.fonts.ready ? document.fonts.ready : null, firstFrame]),
    new Promise(function (res) { setTimeout(res, 1500); })
  ]).then(step, step);
  (function () {
    var intro = document.getElementById('intro'), seen = false;
    try { seen = sessionStorage.getItem('wx-intro') === '1'; } catch (e) { seen = false; }
    if (!intro || seen || window.scrollY > 40) { if (intro) intro.classList.add('is-gone'); step(); return; }
    var line = intro.querySelector('.intro__line'), lenis = WX.lenis, finished = false;
    var EV = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
    if (lenis) lenis.stop();
    WX.decode(line, 1100);
    line.classList.add('is-on');
    function done() {
      if (finished) return;
      finished = true;
      intro.classList.add('is-done');
      try { sessionStorage.setItem('wx-intro', '1'); } catch (e) { /* private window */ }
      if (lenis) lenis.start();
      EV.forEach(function (n) { window.removeEventListener(n, done); });
      setTimeout(step, 250);
    }
    EV.forEach(function (n) { window.addEventListener(n, done, { passive: true }); });
    setTimeout(done, 2100);
  })();

  // For checks (P8): what the hero is doing right now.
  WX.state.hero = { get ready() { return !!(L && L.ready); }, get frame() { return cur; }, get alive() { return alive; }, get set() { return SET; },
    get held() { return L ? L.held : 0; } };   // frames held decoded
})();
