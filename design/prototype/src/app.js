/* Everything below the hero: smooth scroll, the opening title card, the text effects and the five elements. */
(function () {
  'use strict';
  var WX = window.WX, RM = WX.RM, clamp = WX.clamp, smooth = WX.smooth, rand = WX.rand;
  var root = document.documentElement;
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  var VW = window.innerWidth, VH = window.innerHeight;
  window.addEventListener('resize', function () { VW = window.innerWidth; VH = window.innerHeight; });
  var heroEnd = WX.state.heroEnd || function () { var h = $('#top'); return h ? h.offsetHeight : 0; };

  /* ------------------------------------------------------------ smooth scroll (Lenis) */
  var lenis = null, vel = 0, lastY = window.scrollY;
  if (!RM && window.Lenis) {
    try { lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 1 }); } catch (e) { lenis = null; }
  }
  WX.onFrame(function (dt, T, now) {
    if (lenis) lenis.raf(now);
    var y = window.scrollY; vel += ((y - lastY) / Math.max(dt, 0.001) - vel) * Math.min(1, dt * 8); lastY = y;
  }, true);
  function scrollToY(y, dur) {
    if (lenis) lenis.scrollTo(y, { duration: dur || 1.6, force: true });
    else window.scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' });
  }

  /* ------------------------------------------------------------ the five-element stage needs to exist first (for links) */
  var stage = $('#stage');
  var pinned = false;
  function canPin() { return !RM && window.innerHeight >= 520; }
  if (stage && canPin()) { stage.classList.add('is-pinned'); pinned = true; }
  function chapterY(i) {
    var top = stage.getBoundingClientRect().top + window.scrollY;
    if (!pinned) { var p = document.getElementById('ch-' + i); return p.getBoundingClientRect().top + window.scrollY - 40; }
    var total = stage.offsetHeight - window.innerHeight;
    return top + (i + 0.5) / 5 * total;
  }

  /* ------------------------------------------------------------ links inside the page */
  var menu = $('#menu'), menuBtn = $('#menuBtn');
  function closeMenu() { if (!menu || menu.hidden) return; menu.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); if (lenis) lenis.start(); }
  function openMenu() { menu.hidden = false; menuBtn.setAttribute('aria-expanded', 'true'); if (lenis) lenis.stop(); var f = $('a', menu); if (f) f.focus(); }
  if (menuBtn) menuBtn.addEventListener('click', function () { if (menu.hidden) openMenu(); else closeMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu && !menu.hidden) { closeMenu(); menuBtn.focus(); } });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || a.classList.contains('skip')) return;
    var id = a.getAttribute('href').slice(1), y = null, dur = 1.6;
    if (id === 'top') y = 0;
    else if (id === 'studio') { y = WX.state.filmEnd ? WX.state.filmEnd() + 2 : heroEnd(); dur = 4.2; }
    else if (/^ch-\d$/.test(id) && stage) y = chapterY(+id.slice(3));
    else { var el = document.getElementById(id); if (!el) return; y = el.getBoundingClientRect().top + window.scrollY; }
    e.preventDefault(); closeMenu();
    scrollToY(Math.max(0, y), dur);
  });

  /* ------------------------------------------------------------ film grain */
  (function () {
    try {
      var c = document.createElement('canvas'); c.width = c.height = 180; var x = c.getContext('2d'), d = x.createImageData(180, 180);
      for (var i = 0; i < d.data.length; i += 4) { var v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
      x.putImageData(d, 0, 0); root.style.setProperty('--noise', 'url(' + c.toDataURL() + ')');
    } catch (e) { /* no grain */ }
  })();

  /* ------------------------------------------------------------ decode: sci-fi labels resolve out of random glyphs */
  var GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+·';
  function prepDecode(el) {
    if (el.__dec) return el.__dec;
    var text = el.textContent.trim();
    el.textContent = '';
    var sr = document.createElement('span'); sr.className = 'sr-only'; sr.textContent = text;
    var vis = document.createElement('span'); vis.setAttribute('aria-hidden', 'true'); vis.textContent = text;
    el.appendChild(sr); el.appendChild(vis);
    return (el.__dec = { text: text, vis: vis, done: false });
  }
  function decode(el, dur) {
    var d = prepDecode(el); if (d.done || RM) return; d.done = true;
    var t0 = performance.now(), L = d.text.length; dur = dur || (650 + L * 16);
    (function step(now) {
      var k = (now - t0) / dur, out = '';
      for (var i = 0; i < L; i++) {
        var ch = d.text[i], at = (i / L) * 0.75;
        if (!/[A-Za-z0-9]/.test(ch) || k >= at + 0.25) out += ch;
        else if (k >= at) out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
        else out += ch === ' ' ? ' ' : '·';
      }
      d.vis.textContent = out;
      if (k < 1) requestAnimationFrame(step); else d.vis.textContent = d.text;
    })(t0);
  }

  /* ------------------------------------------------------------ opening title card */
  (function () {
    var intro = $('#intro'), seen = false;
    try { seen = sessionStorage.getItem('wx-intro') === '1'; } catch (e) { seen = false; }
    function go() { window.dispatchEvent(new Event('wx:go')); }
    if (!intro || RM || seen || window.scrollY > 40) { if (intro) intro.classList.add('is-done'); go(); return; }
    var line = $('[data-decode]', intro), finished = false;
    if (lenis) lenis.stop();
    decode(line, 1100);
    function done() {
      if (finished) return; finished = true;
      intro.classList.add('is-done');
      try { sessionStorage.setItem('wx-intro', '1'); } catch (e) { /* private window */ }
      if (lenis) lenis.start();
      setTimeout(go, 250);
      ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (n) { window.removeEventListener(n, done); });
    }
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (n) { window.addEventListener(n, done, { passive: true }); });
    setTimeout(done, 2100);
  })();

  /* ------------------------------------------------------------ text splits */
  if (!RM) {
    $$('[data-fx="title"]').forEach(function (el) { WX.split(el, 'chars'); });
    $$('[data-fx="ignite"]').forEach(function (el) { WX.split(el, 'chars').chars.forEach(function (c) { c.style.setProperty('--d', rand(0, 0.7).toFixed(2) + 's'); }); });
    $$('[data-fx="read"]').forEach(function (el) { WX.split(el, 'words'); });
    $$('[data-fx="decode"]').forEach(prepDecode);
  }
  var lineEls = [];
  function doLines() {
    lineEls.forEach(function (el) { WX.splitLines(el); });
  }
  if (!RM) {
    $$('[data-fx="lines"]').forEach(function (el) {
      var ps = $$('p', el);
      (ps.length ? ps : [el]).forEach(function (p) { lineEls.push(p); });
    });
    var linesDone = false;
    var runLines = function () { if (linesDone) return; linesDone = true; doLines(); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(runLines); else runLines();
    setTimeout(runLines, 1500);
    var lw = window.innerWidth, lt = null;
    window.addEventListener('resize', function () {
      if (window.innerWidth === lw) return; lw = window.innerWidth;
      clearTimeout(lt); lt = setTimeout(doLines, 200);
    });
  }

  /* ------------------------------------------------------------ odometer prices (earth: numbers rise) */
  $$('.odo').forEach(function (o) {
    if (RM) return;
    var txt = o.textContent.trim(); o.textContent = '';
    var sr = document.createElement('span'); sr.className = 'sr-only'; sr.textContent = txt;
    var vis = document.createElement('span'); vis.setAttribute('aria-hidden', 'true'); vis.style.display = 'inline-flex';
    var k = 0;
    Array.from(txt).forEach(function (ch) {
      if (/\d/.test(ch)) {
        var reel = document.createElement('span'); reel.className = 'reel';
        var inn = document.createElement('span'); inn.className = 'reel__in';
        for (var d = 0; d < 10; d++) { var s = document.createElement('span'); s.textContent = d; inn.appendChild(s); }
        inn.setAttribute('data-to', ch); inn.style.setProperty('--d', (k++ * 0.08).toFixed(2) + 's');
        reel.appendChild(inn); vis.appendChild(reel);
      } else { var t = document.createElement('span'); t.textContent = ch; vis.appendChild(t); }
    });
    o.removeAttribute('aria-label');
    o.appendChild(sr); o.appendChild(vis);
  });
  function rollOdo(o) { $$('.reel__in', o).forEach(function (r) { r.style.transform = 'translateY(' + (-r.getAttribute('data-to')) + 'em)'; }); }

  /* ------------------------------------------------------------ reveals */
  var watch = $$('[data-fx], .credit, .contours, .plan');
  function reveal(el) {
    if (el.classList.contains('is-in')) return;
    el.classList.add('is-in');
    var fxType = el.getAttribute('data-fx');
    if (fxType === 'decode') decode(el);
    $$('.odo', el).forEach(rollOdo);
  }
  if (RM || !('IntersectionObserver' in window)) watch.forEach(reveal);
  else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.01 });
    watch.forEach(function (el) { io.observe(el); });
  }

  /* ------------------------------------------------------------ the statement lights up as you read (each element in its colour) */
  var stmt = $('[data-fx="read"]'), stmtWords = stmt && stmt.__split ? stmt.__split.words : [], lit = 0;
  WX.onFrame(function () {
    if (!stmtWords.length) return;
    var r = stmt.getBoundingClientRect(); if (r.bottom < -100 || r.top > VH + 100) return;
    var p = clamp((VH * 0.84 - r.top) / (r.height + VH * 0.32), 0, 1), n = Math.round(p * (stmtWords.length + 2));
    if (n === lit) return;
    for (var i = Math.min(n, lit); i < Math.max(n, lit) && i < stmtWords.length; i++) stmtWords[i].classList.toggle('lit', i < n);
    lit = n;
  });

  /* ------------------------------------------------------------ the wind band */
  (function () {
    var band = $('#marquee'), track = band && $('.marquee__track', band); if (!track) return;
    track.innerHTML += track.innerHTML;
    if (RM) return;
    var x = 0, skew = 0, seen = false;
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }).observe(band); else seen = true;
    WX.onFrame(function (dt) {
      if (!seen) return;
      var v = lenis ? lenis.velocity * 60 : vel;
      x -= (70 + Math.abs(v) * 0.35) * dt * (v < -40 ? -1 : 1);
      var half = track.scrollWidth / 2; if (half > 0) { while (x < -half) x += half; while (x > 0) x -= half; }
      skew += (clamp(-v * 0.012, -11, 11) - skew) * Math.min(1, dt * 6);
      track.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0) skewX(' + skew.toFixed(2) + 'deg)';
    });
  })();

  /* ------------------------------------------------------------ 02 the five elements: one WebGL stage */
  (function () {
    if (!stage) return;
    var COLORS = ['#B8C8F0', '#EEEDE8', '#FF561D', '#5B8DEB', '#E0A54A'];
    var panels = $$('.panel', stage), words = $$('.sw', stage), glyphs = $$('.g', stage), items = $$('#stageIndex li'), bar = $('#stageBar');
    var canvas = $('#stageGl'), gl = null, U = {}, active = -1, mouse = [0.5, 0.5], mt = [0.5, 0.5];
    function setActive(i) {
      if (i === active) return; active = i;
      panels.forEach(function (p, k) { p.classList.toggle('is-on', k === i); });
      glyphs.forEach(function (g, k) { g.classList.toggle('is-on', k === i); });
      items.forEach(function (li, k) { li.classList.toggle('is-on', k === i); });
      stage.style.setProperty('--el', COLORS[i]);
    }
    if (!pinned) { panels.forEach(function (p) { p.classList.add('is-on'); }); return; }
    setActive(0);

    var FS = [
      'uniform vec2 u_res; uniform float u_time; uniform vec2 u_mouse; uniform float u_a; uniform float u_b; uniform float u_mix; uniform float u_vis;',
      'float h12(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }',
      'float vn(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);',
      '  return mix(mix(h12(i), h12(i + vec2(1.0, 0.0)), u.x), mix(h12(i + vec2(0.0, 1.0)), h12(i + vec2(1.0, 1.0)), u.x), u.y); }',
      'const mat2 R = mat2(1.6, 1.2, -1.2, 1.6);',
      'float fbm(vec2 p){ float v = 0.0; float a = 0.5; for (int i = 0; i < 5; i++){ v += a * vn(p); p = R * p; a *= 0.5; } return v; }',
      // Akasha: a cobalt nebula, two layers of stars, and the curve of a planet like the end of the film
      'vec3 akasha(vec2 uv, vec2 p, float t){',
      '  vec3 col = vec3(0.027, 0.031, 0.051);',
      '  vec2 q = vec2(fbm(p * 2.2 + vec2(0.0, t * 0.015)), fbm(p * 2.2 + vec2(5.2, 1.3) - t * 0.012));',
      '  float n = fbm(p * 1.8 + 2.4 * q + vec2(t * 0.01, 0.0));',
      '  col += vec3(0.06, 0.16, 0.42) * smoothstep(0.42, 0.9, n) * 0.85;',
      '  col += vec3(0.24, 0.09, 0.03) * smoothstep(0.55, 0.95, fbm(p * 3.1 - q * 1.7 + 7.0)) * smoothstep(-0.2, 0.6, p.x) * 0.5;',
      '  for (int i = 0; i < 2; i++){',
      '    float fi = float(i); float sc = 46.0 + fi * 58.0;',
      '    vec2 g = p * sc + fi * 13.7; vec2 id = floor(g); vec2 f = fract(g) - 0.5;',
      '    float r = h12(id + fi * 7.1); vec2 o = vec2(h12(id + 3.1), h12(id + 9.7)) - 0.5;',
      '    float d = length(f - o * 0.7); float tw = 0.55 + 0.45 * sin(t * (1.0 + r * 3.0) + r * 50.0);',
      '    col += vec3(0.82, 0.88, 1.0) * step(0.88, r) * smoothstep(0.08 - fi * 0.03, 0.0, d) * (r - 0.88) * 8.0 * tw * (1.0 - fi * 0.45);',
      '  }',
      '  float pr = length(p - vec2(0.25, -2.05)) - 1.75;',
      '  float body = smoothstep(0.002, -0.002, pr);',
      '  col = mix(col, vec3(0.01, 0.012, 0.02), body * 0.92);',
      '  col += vec3(0.25, 0.45, 1.0) * exp(-abs(pr) * 140.0) * 0.5;',
      '  col += vec3(0.08, 0.18, 0.55) * exp(-max(pr, 0.0) * 14.0) * 0.22 * (1.0 - body);',
      '  return col; }',
      // Vayu: moonlit clouds in three layers, each moving at its own speed, and streaks of wind
      'vec3 vayu(vec2 uv, vec2 p, float t){',
      '  vec3 col = mix(vec3(0.03, 0.035, 0.06), vec3(0.055, 0.07, 0.11), uv.y);',
      '  for (int i = 0; i < 3; i++){',
      '    float fi = float(i);',
      '    vec2 q = p * vec2(1.1, 2.6) * (1.4 + fi * 0.9) + vec2(t * (0.045 + fi * 0.05) + fi * 4.1, fi * 2.3);',
      '    float n = fbm(q + 0.7 * fbm(q * 1.6 - vec2(t * 0.03, 0.0)));',
      '    float m = smoothstep(0.46 - fi * 0.02, 0.8, n);',
      '    vec3 cl = mix(vec3(0.11, 0.13, 0.18), vec3(0.3, 0.32, 0.36), smoothstep(0.55, 0.95, n)) * (1.0 - fi * 0.18);',
      '    cl *= 0.75 + 0.35 * smoothstep(0.2, 1.0, uv.y + 0.3 * n);',
      '    col = mix(col, cl, m * (0.62 - fi * 0.14));',
      '  }',
      '  float s = fbm(vec2(p.x * 0.7 - t * 0.35, p.y * 11.0));',
      '  col += vec3(0.06, 0.07, 0.09) * smoothstep(0.6, 0.88, s);',
      '  return col; }',
      // Agni: fire rising from the lower right, and sparks
      'vec3 agni(vec2 uv, vec2 p, float t){',
      '  float a = u_res.x / u_res.y; float xr = p.x / (0.5 * a);',
      '  vec3 col = vec3(0.03, 0.02, 0.02);',
      '  vec2 q = vec2(p.x * 2.2, p.y * 1.6 - t * 0.7);',
      '  float n = fbm(q + vec2(fbm(q * 1.3 + vec2(0.0, t * 0.2)), fbm(q * 1.1 - 3.0)) * 0.9);',
      '  float base = (1.0 - uv.y * 1.35) * (0.5 + 0.5 * smoothstep(-0.6, 0.7, xr));',
      '  float f = smoothstep(0.32, 1.0, n * 1.15 * base + base * 0.25);',
      '  vec3 fire = mix(vec3(0.45, 0.05, 0.01), vec3(1.0, 0.34, 0.11), smoothstep(0.15, 0.6, f));',
      '  fire = mix(fire, vec3(1.0, 0.72, 0.38), smoothstep(0.7, 1.0, f));',
      '  col += fire * f * 0.9;',
      '  col += vec3(0.55, 0.13, 0.03) * exp(-uv.y * 4.0) * (0.3 + 0.2 * smoothstep(-0.5, 0.8, xr));',
      '  for (int i = 0; i < 2; i++){',
      '    float fi = float(i); vec2 g = vec2(p.x * 18.0 + fi * 7.0, p.y * 10.0 - t * (1.6 + fi * 0.7));',
      '    vec2 id = floor(g); vec2 fr = fract(g) - 0.5; float r = h12(id + fi * 3.0);',
      '    float d = length(fr - vec2(h12(id + 1.3) - 0.5, 0.0) * 0.6);',
      '    col += vec3(1.0, 0.55, 0.2) * step(0.93, r) * smoothstep(0.12, 0.0, d) * (1.0 - uv.y) * 0.8 * (0.4 + 0.6 * smoothstep(-0.8, 0.6, xr));',
      '  }',
      '  return col; }',
      // Jala: deep water caustics, and a ripple where the cursor is
      'vec3 jala(vec2 uv, vec2 p, float t){',
      '  float TAU = 6.28318; float tiles = max(1.0, floor(u_res.x / u_res.y + 0.5));',
      '  vec2 cp = mod(vec2(uv.x * tiles, uv.y) * TAU, TAU) - 250.0;',
      '  vec2 i = cp; float c = 1.0; float inten = 0.005;',
      '  for (int n = 0; n < 4; n++){',
      '    float tt = t * 0.32 * (1.0 - (3.5 / float(n + 1)));',
      '    i = cp + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));',
      '    c += 1.0 / length(vec2(cp.x / (sin(i.x + tt) / inten), cp.y / (cos(i.y + tt) / inten)));',
      '  }',
      '  c /= 4.0; c = 1.17 - pow(c, 1.4); float k = clamp(pow(abs(c), 8.0), 0.0, 1.0);',
      '  vec3 col = mix(vec3(0.008, 0.025, 0.07), vec3(0.02, 0.07, 0.18), uv.y);',
      '  col += vec3(0.1, 0.38, 0.9) * k * 0.62 * (0.45 + 0.55 * uv.y);',
      '  float d = length((uv - u_mouse) * vec2(u_res.x / u_res.y, 1.0));',
      '  col += vec3(0.12, 0.35, 0.85) * 0.07 * sin(d * 70.0 - t * 5.0) * exp(-d * 5.0);',
      '  return col; }',
      // Prithvi: a topographic map, contour lines with every fifth line stronger, and a survey grid
      'float hf(vec2 p, float t){ return fbm(p * 1.6 + vec2(t * 0.008, -t * 0.006)) + 0.4 * fbm(p * 3.4 - 4.0); }',
      'vec3 prithvi(vec2 uv, vec2 p, float t){',
      '  float e = 1.5 / u_res.y;',
      '  float h = hf(p, t); float hx = hf(p + vec2(e, 0.0), t); float hy = hf(p + vec2(0.0, e), t);',
      '  float g = length(vec2(hx - h, hy - h)) / e;',
      '  float k = 18.0; float v = h * k; float fv = fract(v); float dl = min(fv, 1.0 - fv);',
      '  float px = 1.0 / u_res.y; float w = g * k * px * 1.1 + 0.0001;',
      '  float line = 1.0 - smoothstep(w * 0.5, w * 1.6, dl);',
      '  float major = 1.0 - step(0.5, mod(floor(v + 0.5), 5.0));',
      '  vec3 col = mix(vec3(0.025, 0.022, 0.02), vec3(0.07, 0.05, 0.025), smoothstep(0.3, 0.9, h));',
      '  col += vec3(0.88, 0.65, 0.29) * line * (0.22 + 0.38 * major);',
      '  vec2 gp = abs(fract(p * 4.0) - 0.5); float grid = 1.0 - smoothstep(0.0, px * 5.0, 0.5 - max(gp.x, gp.y));',
      '  col += vec3(0.88, 0.65, 0.29) * grid * 0.035;',
      '  return col; }',
      'vec3 scene(float m, vec2 uv, vec2 p, float t){',
      '  if (m < 0.5) return akasha(uv, p, t);',
      '  if (m < 1.5) return vayu(uv, p, t);',
      '  if (m < 2.5) return agni(uv, p, t);',
      '  if (m < 3.5) return jala(uv, p, t);',
      '  return prithvi(uv, p, t); }',
      'void main(){',
      '  vec2 uv = gl_FragCoord.xy / u_res;',
      '  vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y + (u_mouse - 0.5) * 0.025;',
      '  float t = u_time;',
      '  vec3 col = scene(u_a, uv, p, t);',
      '  if (u_mix > 0.001){',
      '    vec3 B = scene(u_b, uv, p, t);',
      '    float edge = fbm(p * 2.2 + 11.0) * 0.8 + uv.y * 0.2;',
      '    float w = smoothstep(edge - 0.1, edge + 0.1, u_mix * 1.24 - 0.12);',
      '    col = mix(col, B, w) + vec3(1.0, 0.85, 0.6) * 0.1 * (1.0 - abs(w * 2.0 - 1.0)) * step(0.02, u_mix) * step(u_mix, 0.98);',
      '  }',
      '  col *= 1.0 - 0.35 * pow(length(uv - 0.5) * 1.2, 2.0);',
      '  col += (h12(gl_FragCoord.xy + fract(t) * 97.0) - 0.5) * 0.02;',
      '  gl_FragColor = vec4(col * u_vis, 1.0);',
      '}'
    ].join('\n');

    try {
      gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false });
      if (gl) {
        var sh = function (type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
          if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
        var hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
        var prog = gl.createProgram();
        gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}'));
        gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, 'precision ' + (hp && hp.precision > 0 ? 'highp' : 'mediump') + ' float;\n' + FS));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
        gl.useProgram(prog);
        var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        var loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        ['u_res', 'u_time', 'u_mouse', 'u_a', 'u_b', 'u_mix', 'u_vis'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
      }
    } catch (e) { if (window.console) console.warn('element stage off:', e.message); gl = null; }
    if (!gl) canvas.style.display = 'none';

    function size() {
      if (!gl) return;
      var q = window.innerWidth < 760 ? 0.85 : 0.62;
      canvas.width = Math.round(canvas.clientWidth * q); canvas.height = Math.round(canvas.clientHeight * q);
    }
    size(); window.addEventListener('resize', size);
    window.addEventListener('pointermove', function (e) { mt[0] = e.clientX / window.innerWidth; mt[1] = 1 - e.clientY / window.innerHeight; }, { passive: true });

    var wcache = words.map(function () { return { o: -1, w: -1, s: 999, y: 999 }; });
    WX.onFrame(function (dt, T) {
      var r = stage.getBoundingClientRect(), H = window.innerHeight;
      WX.state.stageCover = r.top <= 0 && r.bottom >= H;
      if (r.bottom < 0 || r.top > H) return;
      var total = Math.max(1, r.height - H), praw = -r.top / total, p = clamp(praw, 0, 1);
      var x = clamp(p * 5 - 0.5, 0, 4), a = Math.min(3, Math.floor(x)), fr = x - a;
      if (x >= 4) { a = 4; fr = 0; }
      setActive(Math.round(x));
      if (bar) bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';

      // the giant word materialises: thin and spread out → heavy and tight, then dissolves again
      var xw = Math.min(praw * 5 - 0.5, 4);
      words.forEach(function (el, i) {
        var pr = (i === 0 && xw < 0) ? clamp((xw + 1.5) / 1.0, 0, 1) : clamp(1 - Math.abs(xw - i) * 1.6, 0, 1);
        var c = wcache[i], o = Math.round(smooth(0.25, 0.65, pr) * 100) / 100;
        if (o === 0 && c.o === 0) return;
        var w = Math.round(100 + 750 * smooth(0.2, 1, pr)), s = Math.round((-0.04 + (1 - pr) * 0.3) * 1000) / 1000, y = Math.round((xw - i) * -120);
        if (o !== c.o) { el.style.opacity = o; c.o = o; }
        if (w !== c.w) { el.style.fontVariationSettings = '"wght" ' + w + ', "wdth" ' + (window.innerWidth < 760 ? 76 : 112); c.w = w; }
        if (s !== c.s) { el.style.letterSpacing = s + 'em'; c.s = s; }
        if (y !== c.y) { el.style.transform = 'translate3d(0,' + y + 'px,0)'; c.y = y; }
      });

      if (!gl) return;
      mouse[0] += (mt[0] - mouse[0]) * Math.min(1, dt * 3); mouse[1] += (mt[1] - mouse[1]) * Math.min(1, dt * 3);
      var b = Math.min(4, a + 1), mixv = x >= 4 ? 0 : smooth(0.3, 0.7, fr);
      if (mixv >= 0.999) { a = b; mixv = 0; }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U.u_res, canvas.width, canvas.height);
      gl.uniform1f(U.u_time, T);
      gl.uniform2f(U.u_mouse, mouse[0], mouse[1]);
      gl.uniform1f(U.u_a, a); gl.uniform1f(U.u_b, b); gl.uniform1f(U.u_mix, mixv);
      gl.uniform1f(U.u_vis, smooth(H, H * 0.2, r.top) * smooth(-H * 0.02, H * 0.8, r.bottom));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
  })();

  /* ------------------------------------------------------------ the night sky behind the page (Akasha) */
  (function () {
    var c = $('#sky'); if (!c || RM) return;
    var ctx = c.getContext('2d'), dpr = 1, w = 0, h = 0, stars = [], shoots = [], nextShoot = 3, on = false;
    var ptr = { x: -999, y: -999, tx: -999, ty: -999 };
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2); w = window.innerWidth; h = window.innerHeight;
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = []; var n = Math.round(w * h / 4200);
      for (var i = 0; i < n; i++) stars.push({ x: Math.random() * w, y: Math.random() * h, z: Math.pow(Math.random(), 2), tw: rand(0, 6.28), s: rand(0.4, 2.2), warm: Math.random() < 0.12 });
    }
    size(); window.addEventListener('resize', size);
    window.addEventListener('pointermove', function (e) { ptr.tx = e.clientX; ptr.ty = e.clientY; }, { passive: true });
    WX.onFrame(function (dt, T) {
      var want = window.scrollY > heroEnd() - h * 0.5;
      if (want !== on) { on = want; c.classList.toggle('is-on', on); if (!on) ctx.clearRect(0, 0, w, h); }
      if (!on || WX.state.stageCover) return;
      ctx.clearRect(0, 0, w, h);
      ptr.x += (ptr.tx - ptr.x) * Math.min(1, dt * 4); ptr.y += (ptr.ty - ptr.y) * Math.min(1, dt * 4);
      var sy = window.scrollY, px = (ptr.x / w - 0.5), py = (ptr.y / h - 0.5);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i], depth = 0.03 + s.z * 0.16;
        var y = (s.y - sy * depth) % h; if (y < 0) y += h;
        var x = s.x - px * s.z * 18; var yy = y - py * s.z * 12;
        var a = (0.18 + 0.62 * s.z) * (0.62 + 0.38 * Math.sin(T * s.s + s.tw));
        var near = WX.fine ? Math.max(0, 1 - Math.hypot(x - ptr.x, yy - ptr.y) / 220) : 0;
        a = Math.min(1, a + near * 0.6);
        ctx.fillStyle = s.warm ? 'rgba(255,214,176,' + a.toFixed(3) + ')' : 'rgba(214,226,255,' + a.toFixed(3) + ')';
        var r = 0.5 + s.z * 1.3 + near * 0.8;
        ctx.fillRect(x - r / 2, yy - r / 2, r, r);
      }
      nextShoot -= dt;
      if (nextShoot <= 0) { var ang = rand(0.25, 0.55); shoots.push({ x: rand(w * 0.2, w * 1.05), y: rand(0, h * 0.45), dx: -Math.cos(ang), dy: Math.sin(ang), sp: rand(800, 1300), len: rand(90, 200), age: 0, life: rand(0.5, 0.9) }); nextShoot = rand(4, 9); }
      ctx.lineCap = 'round';
      for (var k = shoots.length - 1; k >= 0; k--) {
        var o = shoots[k]; o.age += dt; var q = o.age / o.life; if (q >= 1) { shoots.splice(k, 1); continue; }
        var hx = o.x + o.dx * o.sp * o.age, hy = o.y + o.dy * o.sp * o.age, f = Math.min(1, q * 6) * (1 - q), tl = o.len * Math.min(1, q * 3);
        var g = ctx.createLinearGradient(hx, hy, hx - o.dx * tl, hy - o.dy * tl);
        g.addColorStop(0, 'rgba(240,244,255,' + (0.9 * f).toFixed(3) + ')'); g.addColorStop(1, 'rgba(140,170,255,0)');
        ctx.strokeStyle = g; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - o.dx * tl, hy - o.dy * tl); ctx.stroke();
      }
      if (WX.fine && ptr.x > -500) {
        var gr = ctx.createRadialGradient(ptr.x, ptr.y, 0, ptr.x, ptr.y, 280);
        gr.addColorStop(0, 'rgba(91,141,235,0.07)'); gr.addColorStop(1, 'rgba(91,141,235,0)');
        ctx.fillStyle = gr; ctx.fillRect(ptr.x - 280, ptr.y - 280, 560, 560);
      }
    });
  })();

  /* ------------------------------------------------------------ contour maps (Prithvi) */
  (function () {
    var svgs = $$('svg[data-contours]'); if (!svgs.length) return;
    function hash(x, y, s) { var h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); }
    function noise(x, y, s) {
      var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
      var a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
      return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
    }
    function fbm(x, y, s) { var v = 0, a = 0.5; for (var i = 0; i < 4; i++) { v += a * noise(x, y, s + i * 19); x = x * 2.03 + 3.1; y = y * 2.01 - 1.7; a *= 0.5; } return v; }
    function field(x, y, s) { return fbm(x + 0.7 * fbm(x + 5.2, y + 1.3, s + 3), y + 0.7 * fbm(x + 1.7, y + 9.2, s + 7), s); }
    function build(svg, seed) {
      var w = svg.clientWidth, h = svg.clientHeight; if (!w || !h) return;
      svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h); svg.setAttribute('preserveAspectRatio', 'none');
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      var cell = Math.max(12, Math.round(Math.min(w, 1600) / 90)), cols = Math.ceil(w / cell) + 1, rows = Math.ceil(h / cell) + 1;
      var F = new Float32Array(cols * rows), sc = 1 / 520;
      for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) F[y * cols + x] = field(x * cell * sc, y * cell * sc, seed);
      var ns = 'http://www.w3.org/2000/svg', li = 0;
      for (var L = 0.3; L < 0.8; L += 0.034, li++) {
        var segs = [];
        for (y = 0; y < rows - 1; y++) for (x = 0; x < cols - 1; x++) {
          var v0 = F[y * cols + x], v1 = F[y * cols + x + 1], v2 = F[(y + 1) * cols + x + 1], v3 = F[(y + 1) * cols + x];
          var idx = (v0 > L ? 8 : 0) | (v1 > L ? 4 : 0) | (v2 > L ? 2 : 0) | (v3 > L ? 1 : 0);
          if (idx === 0 || idx === 15) continue;
          var X = x * cell, Y = y * cell;
          var top = [X + cell * (L - v0) / (v1 - v0), Y], right = [X + cell, Y + cell * (L - v1) / (v2 - v1)];
          var bot = [X + cell * (L - v3) / (v2 - v3), Y + cell], left = [X, Y + cell * (L - v0) / (v3 - v0)];
          switch (idx) {
            case 1: case 14: segs.push([left, bot]); break;
            case 2: case 13: segs.push([bot, right]); break;
            case 3: case 12: segs.push([left, right]); break;
            case 4: case 11: segs.push([top, right]); break;
            case 6: case 9: segs.push([top, bot]); break;
            case 7: case 8: segs.push([left, top]); break;
            case 5: segs.push([left, top]); segs.push([bot, right]); break;
            case 10: segs.push([top, right]); segs.push([left, bot]); break;
          }
        }
        // join the pieces into continuous lines, so each line can draw itself from one end
        var key = function (p) { return Math.round(p[0] * 4) + ',' + Math.round(p[1] * 4); };
        var ends = {}, used = new Uint8Array(segs.length);
        segs.forEach(function (s, i) { [0, 1].forEach(function (e) { var k = key(s[e]); (ends[k] = ends[k] || []).push(i); }); });
        for (var si = 0; si < segs.length; si++) {
          if (used[si]) continue; used[si] = 1;
          var line = [segs[si][0], segs[si][1]];
          [true, false].forEach(function (forward) {
            for (;;) {
              var tip = forward ? line[line.length - 1] : line[0], cand = ends[key(tip)] || [], next = -1;
              for (var c = 0; c < cand.length; c++) if (!used[cand[c]]) { next = cand[c]; break; }
              if (next < 0) break;
              used[next] = 1;
              var s2 = segs[next], other = key(s2[0]) === key(tip) ? s2[1] : s2[0];
              if (forward) line.push(other); else line.unshift(other);
            }
          });
          if (line.length < 6) continue;
          var d = 'M' + line.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L');
          var path = document.createElementNS(ns, 'path');
          path.setAttribute('d', d); path.setAttribute('pathLength', '1');
          if (li % 5 === 0) path.setAttribute('class', 'major');
          path.style.setProperty('--d', (line[0][0] / w * 1.6 + li * 0.03).toFixed(2) + 's');
          svg.appendChild(path);
        }
      }
    }
    function all() { svgs.forEach(function (s, i) { build(s, 11 + i * 23); }); }
    if (document.readyState === 'complete') all(); else window.addEventListener('load', all);
    var cw = window.innerWidth, ct = null;
    window.addEventListener('resize', function () { if (window.innerWidth === cw) return; cw = window.innerWidth; clearTimeout(ct); ct = setTimeout(all, 250); });
  })();

  /* ------------------------------------------------------------ 04 the flight path draws itself, steps light up */
  (function () {
    var flight = $('.flight'), lit = $('#flightLit'), steps = $$('.step'); if (!flight || RM) return;
    WX.onFrame(function () {
      var r = flight.getBoundingClientRect(), H = window.innerHeight; if (r.bottom < -50 || r.top > H + 50) return;
      var p = clamp((H * 0.62 - r.top) / r.height, 0, 1);
      flight.style.setProperty('--fl', (1 - p).toFixed(4));
      steps.forEach(function (s) { s.classList.toggle('is-lit', s.getBoundingClientRect().top < H * 0.66); });
    });
    if (lit) lit.style.strokeDashoffset = 'var(--fl,1)';
  })();

  /* ------------------------------------------------------------ 05 Jala: pictures ripple like water */
  (function () {
    var map = $('#waterMap'), turb = $('#waterTurb'), figs = $$('.ripple'); if (!map || !figs.length || RM) return;
    var cur = null, amt = 0, want = 0;
    figs.forEach(function (f) {
      var img = $('img', f);
      f.addEventListener('pointerenter', function () { if (cur && cur !== img) cur.style.filter = ''; cur = img; img.style.filter = 'url(#water)'; want = 22; });
      f.addEventListener('pointerleave', function () { want = 0; });
    });
    WX.onFrame(function (dt, T) {
      if (!cur) return;
      amt += (want - amt) * Math.min(1, dt * 3.2);
      map.setAttribute('scale', amt.toFixed(2));
      turb.setAttribute('baseFrequency', (0.009 + 0.002 * Math.sin(T * 0.9)).toFixed(4) + ' ' + (0.02 + 0.004 * Math.cos(T * 0.7)).toFixed(4));
      if (want === 0 && amt < 0.2) { cur.style.filter = ''; cur = null; amt = 0; }
    });
  })();

  /* ------------------------------------------------------------ 07 Agni: sparks rise, the sun comes up behind Let's talk */
  (function () {
    var sec = $('#contact'), c = $('#fire'), btn = $('#ctaFinal'); if (!sec || !c) return;
    var ctx = c.getContext('2d'), dpr = 1, w = 0, h = 0, P = [], seen = false, hot = 0;
    var ptr = { x: -999, y: -999, vx: 0, vy: 0, t: 0 };
    function size() { dpr = Math.min(window.devicePixelRatio || 1, 2); w = sec.clientWidth; h = sec.clientHeight; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    size(); window.addEventListener('resize', size);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }).observe(sec); else seen = true;
    sec.addEventListener('pointermove', function (e) { var r = sec.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, n = performance.now();
      if (ptr.t) { var d = Math.max(16, n - ptr.t) / 1000; ptr.vx = (x - ptr.x) / d; ptr.vy = (y - ptr.y) / d; } ptr.x = x; ptr.y = y; ptr.t = n; });
    sec.addEventListener('pointerleave', function () { ptr.x = ptr.y = -999; ptr.t = 0; });
    if (btn) { btn.addEventListener('pointerenter', function () { hot = 1; }); btn.addEventListener('pointerleave', function () { hot = 0; });
      btn.addEventListener('focus', function () { hot = 1; }); btn.addEventListener('blur', function () { hot = 0; }); }
    function spawn(fromBtn) {
      var p = { age: 0, life: rand(1.6, 4.6), s: rand(0.5, 1.9), seed: rand(0, 100) };
      if (fromBtn && btn) {
        var br = btn.getBoundingClientRect(), sr = sec.getBoundingClientRect();
        p.x = br.left - sr.left + rand(0, br.width); p.y = br.top - sr.top + rand(0, br.height * 0.6); p.vx = rand(-30, 30); p.vy = rand(-110, -40); p.life = rand(0.9, 2.2);
      } else { p.x = w * (0.5 + (Math.random() - 0.5) * Math.random() * 1.3); p.y = h + 6; p.vx = rand(-14, 14); p.vy = rand(-120, -50); }
      P.push(p);
    }
    WX.onFrame(function (dt, T) {
      var r = sec.getBoundingClientRect(), H = window.innerHeight;
      sec.style.setProperty('--rise', smooth(H, -H * 0.2, r.top).toFixed(3));
      if (!seen || RM) return;
      var rate = (w < 760 ? 22 : 40) * dt, rb = (hot ? 60 : 9) * dt;
      while (rate > 0) { if (Math.random() < rate) spawn(false); rate -= 1; }
      while (rb > 0) { if (Math.random() < rb) spawn(true); rb -= 1; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); ctx.globalCompositeOperation = 'lighter';
      var act = ptr.t && performance.now() - ptr.t < 900;
      for (var i = P.length - 1; i >= 0; i--) {
        var p = P[i]; p.age += dt; if (p.age > p.life || p.y < -20) { P.splice(i, 1); continue; }
        p.vx += Math.sin(p.y * 0.02 + T * 1.3 + p.seed) * 22 * dt;
        if (act) { var dx = p.x - ptr.x, dy = p.y - ptr.y, dd = Math.sqrt(dx * dx + dy * dy) + 0.01; if (dd < 200) { var f = (1 - dd / 200); f *= f; p.vx += (-dy / dd * 240 + ptr.vx * 0.6) * f * dt; p.vy += (dx / dd * 240 + ptr.vy * 0.6) * f * dt; } }
        p.vx *= 1 - 0.5 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        var q = p.age / p.life, a = Math.min(1, q * 6) * Math.pow(1 - q, 1.3), col = q < 0.3 ? '255,214,150' : q < 0.65 ? '255,128,48' : '255,86,29';
        ctx.fillStyle = 'rgba(' + col + ',' + (a * 0.3).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * 3, 0, 6.2832); ctx.fill();
        ctx.fillStyle = 'rgba(' + col + ',' + a.toFixed(3) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 6.2832); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    });
  })();

  /* ------------------------------------------------------------ footer: WEBESSY swells where the cursor is */
  (function () {
    var g = $('#footGiant'), foot = $('#foot'); if (!g || RM) return;
    var s = WX.split(g, 'chars'), ch = s.chars, cur = ch.map(function () { return 800; }), inside = false, mx = 0, seen = false;
    function fit() {
      g.style.fontSize = ''; ch.forEach(function (c, i) { c.style.fontVariationSettings = '"wght" 800, "wdth" 112'; cur[i] = 800; });
      var wNow = s.vis.getBoundingClientRect().width, want = g.clientWidth * 0.94;
      if (wNow > 0) g.style.fontSize = (parseFloat(getComputedStyle(g).fontSize) * want / wNow).toFixed(1) + 'px';
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit); else fit();
    window.addEventListener('resize', fit);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }).observe(foot); else seen = true;
    foot.addEventListener('pointermove', function (e) { inside = true; mx = e.clientX; });
    foot.addEventListener('pointerleave', function () { inside = false; });
    WX.onFrame(function (dt, T) {
      if (!seen) return;
      ch.forEach(function (c, i) {
        var target;
        if (inside && WX.fine) { var r = c.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - mx) / window.innerWidth; target = 260 + 640 * Math.exp(-d * d * 40); }
        else target = 520 + 380 * (0.5 + 0.5 * Math.sin(T * 1.1 - i * 0.65));
        var v = cur[i] + (target - cur[i]) * Math.min(1, dt * 6);
        if (Math.abs(v - cur[i]) > 0.5) { cur[i] = v; c.style.fontVariationSettings = '"wght" ' + Math.round(v) + ', "wdth" 112'; }
      });
    });
  })();

  /* ------------------------------------------------------------ nav state, floating button */
  (function () {
    var links = $$('.nav__links a'), fab = $('#fab'), contact = $('#contact'), contactSeen = false;
    if ('IntersectionObserver' in window) {
      var map = {}; links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
      var io2 = new IntersectionObserver(function (es) {
        es.forEach(function (e) { var a = map[e.target.id]; if (a && e.isIntersecting) { links.forEach(function (l) { l.classList.toggle('is-on', l === a); }); } });
      }, { rootMargin: '-45% 0px -50% 0px' });
      Object.keys(map).forEach(function (id) { var el = document.getElementById(id); if (el) io2.observe(el); });
      if (contact) new IntersectionObserver(function (es) { contactSeen = es[0].isIntersecting; }).observe(contact);
    }
    WX.onFrame(function () {
      if (!fab) return;
      var show = window.scrollY > heroEnd() - window.innerHeight * 0.2 && !contactSeen && !WX.state.stageCover && (!menu || menu.hidden);
      if (show !== fab.classList.contains('is-on')) fab.classList.toggle('is-on', show);
    });
  })();
})();
