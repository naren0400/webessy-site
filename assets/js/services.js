/* Webessy services (P4): the five chapters on one WebGL stage. Services page only, after core.js.
   - Big screens (900px wide, 600px tall, every chapter fits): the stage is pinned. The scene and the chapters
     hold still while the page scrolls and the chapters take turns (.is-pinned). A link that gets keyboard focus
     brings its chapter forward; the chapter links in the title glide to the right place.
   - Phones, short screens, reduced motion: the chapters follow each other and the scene stays pinned behind them.
   - The scene is one WebGL canvas (one scene on screen at a time): Akasha nebula and stars, Vayu moonlit clouds
     and wind, Agni real fire (C7), Jala deep-water caustics, Prithvi terrain at sunrise with the route to the
     highest point (C8). Each changes into the next with a soft dissolve (no bright seam). It is built just before
     the stage comes near, while the page is still, and draws only while the stage is on screen.
   - The motifs are in the page (services.njk) and play from CSS when their chapter is .is-on; the SEO search
     types itself here. Reduced motion: no animation, every motif finished, the scene a still picture per chapter.
   - The scene colours are the tokens, as numbers (a shader cannot read CSS). */
(function () {
  'use strict';
  var WX = window.WX, stage = document.getElementById('stage');
  if (!WX || !stage) return;
  var RM = WX.RM, clamp = WX.clamp, smooth = WX.smooth;
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }

  var chs = $$('.chp', stage), N = chs.length;
  if (!N) return;
  var ids = chs.map(function (c) { return c.id; });
  var EL = ['var(--star)', 'var(--cloud)', 'var(--solar)', 'var(--cobalt-lite)', 'var(--ochre)'];
  var LAND = ids.indexOf('paid-ads'), SEO = ids.indexOf('seo');
  var box = $('.stage__chs', stage), canvas = $('.stage__gl', stage);
  var countEl = $('.stage__count b', stage), barEl = $('.stage__bar i', stage);
  stage.classList.add('is-live');
  if (!RM) stage.classList.add('is-anim');

  /* ------------------------------------------------------------ pinned or flowing */
  var pinned = false, W0 = 0, H0 = 0;
  function fitsAll() {   // every chapter's words fit the pinned screen, clear of the nav and the counter
    for (var i = 0; i < N; i++) {
      var cs = getComputedStyle(chs[i]), room = chs[i].clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      if ($('.chp__text', chs[i]).offsetHeight > room + 1) return false;
    }
    return true;
  }
  function setMode() {
    var want = !RM && window.innerWidth >= 900 && window.innerHeight >= 600;
    stage.classList.toggle('is-pinned', want);
    if (want && !fitsAll()) { want = false; stage.classList.remove('is-pinned'); }
    pinned = want;
    W0 = window.innerWidth; H0 = window.innerHeight;
    size(); aim(); still = '';
  }
  function chapterY(i) {   // the scroll position where chapter i is fully on (pinned)
    var top = stage.getBoundingClientRect().top + window.scrollY;
    return top + (i + 0.5) / N * (stage.offsetHeight - window.innerHeight);
  }

  // where the reader is, as one number: 0 = the first chapter, 1.5 = halfway from the second to the third
  function where(H) {
    var r = stage.getBoundingClientRect();
    if (pinned) {
      var p = clamp(-r.top / Math.max(1, r.height - H), 0, 1);
      return { x: clamp(p * N - 0.5, 0, N - 1), p: p, r: r };
    }
    var L = H * 0.55, zone = H * 0.4, x = N - 1;
    for (var i = 0; i < N; i++) {
      var b = chs[i].getBoundingClientRect().bottom;
      if (b > L) { x = i + (i < N - 1 ? smooth(L + zone, L, b) : 0); break; }
    }
    return { x: x, p: 0, r: r };
  }

  /* ------------------------------------------------------------ the chapter that is on */
  var active = -1, onAt = 0;
  var seo = $('.mo-seo', stage), seoQ = seo && $('.sb__q', seo), QUERY = seoQ ? seoQ.textContent : '', seoStep = -1, typed = -1;
  function seoArm() {
    if (!seo || RM) return;
    seo.setAttribute('data-p', '0'); seoQ.textContent = ''; seoStep = 0; typed = 0;
  }
  function seoTick(T) {   // the query types itself, the results rise, then "Your business" rises to the top
    if (seoStep < 0 || seoStep > 1 || active !== SEO) return;
    var ct = T - onAt, n = clamp(Math.floor((ct - 0.6) / 0.085), 0, QUERY.length);
    if (n !== typed) { typed = n; seoQ.textContent = QUERY.slice(0, n); }
    var doneAt = 0.6 + QUERY.length * 0.085;
    if (seoStep === 0 && ct > doneAt + 0.35) { seoStep = 1; seo.setAttribute('data-p', '1'); }
    if (seoStep === 1 && ct > doneAt + 1.7) { seoStep = 2; seo.setAttribute('data-p', '2'); }
  }
  function setActive(i, T) {
    if (i === active) return;
    var was = active;
    active = i; onAt = T;
    chs.forEach(function (c, k) { c.classList.toggle('is-on', k === i); });
    stage.style.setProperty('--el', EL[i] || 'var(--cloud)');
    if (countEl) countEl.textContent = '0' + (i + 1);
    if (was === SEO || (i === SEO && seoStep !== 0)) seoArm();
  }
  seoArm();

  /* ------------------------------------------------------------ keyboard and the chapter links (pinned only) */
  var kbdT = 0;
  stage.addEventListener('focusin', function (e) {
    if (!pinned) return;
    var c = e.target.closest && e.target.closest('.chp'), i = chs.indexOf(c);
    if (i >= 0 && i !== active && e.target !== c) {
      stage.classList.add('is-kbd');   // show that chapter's words at once (services.css), not after the slow reveal
      clearTimeout(kbdT); kbdT = setTimeout(function () { stage.classList.remove('is-kbd'); }, 1800);
      WX.scrollTo(chapterY(i), { immediate: true });
    }
  });
  document.addEventListener('click', function (e) {
    if (!pinned || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href^="#"]'), i = a ? ids.indexOf(a.getAttribute('href').slice(1)) : -1;
    if (i < 0) return;
    e.preventDefault(); e.stopPropagation();   // before core.js: a pinned chapter's place is not where its box is
    WX.scrollTo(chapterY(i));
    try { history.pushState(null, '', '#' + ids[i]); } catch (err) { /* file or private window */ }
    if (!chs[i].hasAttribute('tabindex')) chs[i].setAttribute('tabindex', '-1');
    chs[i].focus({ preventScroll: true });
  }, true);
  var hashI = ids.indexOf(location.hash.slice(1));
  function toHash() {   // arriving at /services/#seo on a pinned stage: the chapter's place, not its box
    if (hashI >= 0 && pinned) WX.scrollTo(chapterY(hashI), { immediate: true });
  }

  /* ------------------------------------------------------------ the scene */
  var FS = [
    'uniform vec2 u_res; uniform float u_time; uniform vec2 u_mouse; uniform float u_a; uniform float u_b; uniform float u_mix;',
    'uniform float u_vis; uniform vec3 u_fa; uniform vec3 u_fb; uniform float u_ct;',
    'float h12(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }',
    'float vn(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(h12(i), h12(i + vec2(1.0, 0.0)), u.x), mix(h12(i + vec2(0.0, 1.0)), h12(i + vec2(1.0, 1.0)), u.x), u.y); }',
    'const mat2 R = mat2(1.6, 1.2, -1.2, 1.6);',
    'float fbm(vec2 p){ float v = 0.0; float a = 0.5; for (int i = 0; i < 5; i++){ v += a * vn(p); p = R * p; a *= 0.5; } return v; }',
    'float fbm3(vec2 p){ float v = 0.0; float a = 0.5; for (int i = 0; i < 3; i++){ v += a * vn(p); p = R * p; a *= 0.5; } return v * 1.1428; }',
    // Akasha: a cobalt nebula, two layers of stars, the curve of a planet under the motif
    'vec3 akasha(vec2 uv, vec2 p, float t, vec3 fo){',
    '  vec3 col = vec3(0.027, 0.031, 0.051);',
    '  vec2 q = vec2(fbm(p * 2.2 + vec2(0.0, t * 0.015)), fbm(p * 2.2 + vec2(5.2, 1.3) - t * 0.012));',
    '  float n = fbm(p * 1.8 + 2.4 * q + vec2(t * 0.01, 0.0));',
    '  col += vec3(0.06, 0.16, 0.42) * smoothstep(0.42, 0.9, n) * 0.85;',
    '  col += vec3(0.24, 0.09, 0.03) * smoothstep(0.55, 0.95, fbm(p * 3.1 - q * 1.7 + 7.0)) * smoothstep(-0.2, 0.6, p.x - fo.x * 0.5) * 0.5;',
    '  for (int i = 0; i < 2; i++){',
    '    float fi = float(i); float sc = 46.0 + fi * 58.0;',
    '    vec2 g = p * sc + fi * 13.7; vec2 id = floor(g); vec2 f = fract(g) - 0.5;',
    '    float r = h12(id + fi * 7.1); vec2 o = vec2(h12(id + 3.1), h12(id + 9.7)) - 0.5;',
    '    float d = length(f - o * 0.7); float tw = 0.55 + 0.45 * sin(t * (1.0 + r * 3.0) + r * 50.0);',
    '    col += vec3(0.82, 0.88, 1.0) * step(0.88, r) * smoothstep(0.08 - fi * 0.03, 0.0, d) * (r - 0.88) * 8.0 * tw * (1.0 - fi * 0.45);',
    '  }',
    '  float pr = length(p - vec2(fo.x + 0.1, -2.05)) - 1.75;',
    '  float body = smoothstep(0.002, -0.002, pr);',
    '  col = mix(col, vec3(0.01, 0.012, 0.02), body * 0.92);',
    '  col += vec3(0.25, 0.45, 1.0) * exp(-abs(pr) * 140.0) * 0.5;',
    '  col += vec3(0.08, 0.18, 0.55) * exp(-max(pr, 0.0) * 14.0) * 0.22 * (1.0 - body);',
    '  return col; }',
    // Vayu: moonlit clouds in three layers, each at its own speed, and streaks of wind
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
    // Agni (C7): one temperature ramp, black, deep red, orange, yellow-white. Tall, thin noise carried upwards
    // makes the flames, and they lean and lick higher up; the higher a point, the stronger the noise must be to
    // burn there, so the tongues narrow as they rise. A slow breath, no strobe. Above the flames the air wavers (heat shimmer), bending the smoke, the
    // tips and the embers; the embers drift up slowly, sway, glow softly and cool.
    'vec3 ramp(float T){ T = clamp(T, 0.0, 1.0); return vec3(min(1.0, T * 1.7), min(1.0, 1.1 * pow(T, 2.2)), 0.9 * pow(T, 5.0)); }',
    'vec3 agni(vec2 uv, vec2 p, float t, vec3 fo){',
    '  float y = p.y - fo.z; float under = smoothstep(-0.16, 0.0, y);',
    '  float fx = p.x - fo.x; float bed = exp(-fx * fx * 3.0);',
    '  float cool = fo.x > 0.05 ? mix(0.5, 1.0, smoothstep(0.44, 0.64, uv.x)) : 1.0;',
    '  float hz = smoothstep(0.04, 0.4, y);',
    '  vec2 sh = vec2(vn(vec2(p.x * 9.0, p.y * 7.0 - t * 2.3)), vn(vec2(p.x * 7.0 + 7.3, p.y * 9.0 - t * 2.8))) - 0.5;',
    '  vec2 q = p + sh * 0.03 * hz;',
    '  q.x += (fbm3(vec2(q.x * 1.8, q.y * 1.6 - t * 1.3) + 2.7) - 0.5) * 0.3 * y;',
    '  float s = fbm(vec2(q.x * 7.0, q.y * 2.4 - t * 2.1));',
    '  float n = s * 0.8 + vn(vec2(q.x * 16.0, q.y * 6.0 - t * 3.8)) * 0.2;',
    '  float fl = 1.0 + 0.045 * sin(t * 1.3) + 0.06 * (vn(vec2(t * 0.55, 1.7)) - 0.5);',
    '  float reach = (0.14 + 0.5 * bed) * fl * mix(0.72, 1.0, smoothstep(0.6, 1.2, u_res.x / u_res.y));',
    '  float top = reach * (0.05 + 2.2 * n * n);',
    '  float T = clamp(1.0 - (q.y - fo.z) / max(top, 0.001), 0.0, 1.0);',
    '  T = pow(T, 0.75) * (0.6 + 0.32 * bed) * (0.82 + 0.3 * s) * cool * under;',
    '  vec3 col = vec3(0.03, 0.017, 0.013);',
    '  col += vec3(0.32, 0.07, 0.015) * exp(-max(y, 0.0) * 3.0) * (0.2 + 0.6 * bed) * fl * under;',
    '  float sm = fbm3(vec2(q.x * 2.0, q.y * 1.3 - t * 0.2) + 7.0);',
    '  col += vec3(0.055, 0.03, 0.022) * smoothstep(0.5, 0.85, sm) * hz * (1.0 - y * 0.8) * (0.3 + 0.7 * bed);',
    '  col += ramp(T);',
    '  for (int i = 0; i < 3; i++){',
    '    float fi = float(i); float sc = 5.0 + fi * 4.0;',
    '    vec2 g = vec2(q.x * sc, (q.y - fo.z - t * (0.06 + fi * 0.03)) * sc);',
    '    g.x += sin(g.y * 0.6 + fi * 1.9 + t * 0.45) * 0.4;',
    '    vec2 id = floor(g); vec2 f = fract(g) - 0.5;',
    '    float r = h12(id + fi * 31.7);',
    '    if (r > 0.86 + fi * 0.03){',
    '      vec2 o = (vec2(h12(id + 4.1), h12(id + 8.3)) - 0.5) * 0.5;',
    '      float d = length(f - o) / sc;',
    '      float life = 0.5 + 0.5 * sin(t * (0.3 + r * 0.5) + r * 40.0);',
    '      float m = (0.3 + 0.7 * life) * smoothstep(1.0, 0.2, y) * under * (0.25 + 0.75 * bed) * (1.0 - fi * 0.22);',
    '      col += ramp((0.5 + 0.35 * life) * cool) * m * (exp(-d * d * 9.0e4) + 0.22 * exp(-d * d * 4.0e3));',
    '    }',
    '  }',
    '  return col; }',
    // Jala: deep-water caustics, and a ripple where the cursor is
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
    // Prithvi (C8): a ridged-noise terrain seen at a slight tilt, lit by a low warm sun that rises when the
    // chapter arrives (first light sweeps across the land), ochre contours with every fifth one stronger, and a
    // route that draws itself to the highest point with a marker at each step.
    'float ridge(vec2 p){ float v = 0.0; float a = 0.55; float w = 1.0;',
    '  for (int i = 0; i < 5; i++){ float n = 1.0 - abs(vn(p) * 2.0 - 1.0); n *= n; n *= w; w = clamp(n * 1.6, 0.0, 1.0); v += n * a; a *= 0.5; p = R * p; }',
    '  return v; }',
    'const vec2 PK = vec2(0.0, 0.5);',
    'float land(vec2 g){ vec2 d = g - PK; float G = exp(-dot(d, d) * 1.7);',
    '  return ridge(g * 1.2 + vec2(3.1, 1.7)) * (0.5 + 0.5 * G) + 0.22 * fbm3(g * 0.8 + 9.0) + 1.05 * G; }',
    'void leg(vec2 g, vec2 a, vec2 b, float prog, inout float acc, inout float dr, inout float dm, inout vec2 head){',
    '  vec2 ba = b - a; float len = length(ba); vec2 pa = g - a;',
    '  float s = clamp(dot(pa, ba) / (len * len), 0.0, 1.0); float upto = clamp((prog - acc) / len, 0.0, 1.0);',
    '  if (upto > 0.0) dr = min(dr, length(pa - ba * min(s, upto)));',
    '  if (prog >= acc) dm = min(dm, length(pa));',
    '  if (prog >= acc && prog < acc + len) head = a + ba * upto;',
    '  acc += len; }',
    'vec3 prithvi(vec2 uv, vec2 p, float t, vec3 fo){',
    '  float zm = clamp(u_res.x / u_res.y * 0.95, 0.5, 1.0);',
    '  vec2 c = p - fo.xy;',
    '  float z = 1.0 / (1.0 - 0.7 * clamp(c.y, -0.9, 0.9));',
    '  vec2 g = vec2(c.x * 1.1, c.y * 1.6) * z / zm;',
    '  float e = 0.006;',
    '  float h = land(g); float hx = land(g + vec2(e, 0.0)); float hy = land(g + vec2(0.0, e));',
    '  vec2 gr = vec2(hx - h, hy - h) / e;',
    '  vec3 nr = normalize(vec3(-gr * 0.55, 1.0));',
    '  float rise = smoothstep(0.0, 7.0, u_ct);',
    '  float el = mix(0.06, 0.42, rise); float az = 2.45 + 0.025 * t;',
    '  vec3 L = normalize(vec3(cos(az) * cos(el), sin(az) * cos(el), sin(el)));',
    '  float dif = max(dot(nr, L), 0.0);',
    '  float sweep = smoothstep(-0.35, 0.35, mix(-2.2, 2.6, smoothstep(0.0, 6.0, u_ct)) - (g.x * 0.8 - g.y * 0.35));',
    '  vec3 col = mix(vec3(0.03, 0.026, 0.024), vec3(0.085, 0.06, 0.036), smoothstep(0.1, 1.1, h));',
    '  vec3 sunC = mix(vec3(1.0, 0.45, 0.2), vec3(1.0, 0.7, 0.42), rise);',
    '  col += sunC * pow(dif, 1.5) * (0.12 + 0.3 * rise) * sweep;',
    '  col += vec3(0.04, 0.05, 0.08) * (1.0 - dif) * 0.3;',
    '  float k = 15.0; float v = h * k; float fv = fract(v); float dl = min(fv, 1.0 - fv);',
    '  float J = z * 1.6 / zm; float px = J / u_res.y;',
    '  float w = length(gr) * k * px + 1e-4;',
    '  float line = 1.0 - smoothstep(w * 0.7, w * 1.9, dl);',
    '  float major = 1.0 - step(0.5, mod(floor(v + 0.5), 5.0));',
    '  col += vec3(0.878, 0.647, 0.29) * line * (0.15 + 0.32 * major) * (0.4 + 0.6 * sweep);',
    '  col = mix(col, vec3(0.035, 0.03, 0.035), smoothstep(1.1, 1.6, z) * 0.5);',
    '  float prog = smoothstep(1.2, 6.5, u_ct) * 1.96; float acc = 0.0; float dr = 9.0; float dm = 9.0; vec2 head = vec2(9.0);',
    '  leg(g, vec2(-0.30, -0.62), vec2(0.16, -0.40), prog, acc, dr, dm, head);',
    '  leg(g, vec2(0.16, -0.40), vec2(-0.18, -0.16), prog, acc, dr, dm, head);',
    '  leg(g, vec2(-0.18, -0.16), vec2(0.20, 0.06), prog, acc, dr, dm, head);',
    '  leg(g, vec2(0.20, 0.06), vec2(-0.06, 0.27), prog, acc, dr, dm, head);',
    '  leg(g, vec2(-0.06, 0.27), PK, prog, acc, dr, dm, head);',
    '  float done = smoothstep(1.86, 1.95, prog);',
    '  col += vec3(1.0, 0.94, 0.83) * (1.0 - smoothstep(px * 0.8, px * 1.8, dr)) * 0.85 + vec3(1.0, 0.34, 0.11) * exp(-dr / (px * 7.0)) * 0.28;',
    '  col += vec3(0.878, 0.647, 0.29) * (1.0 - smoothstep(px * 0.7, px * 1.7, abs(dm - px * 7.0)));',
    '  float ds = length(g - PK); float pulse = 0.5 + 0.5 * sin(t * 1.6);',
    '  col += vec3(1.0, 0.34, 0.11) * done * ((1.0 - smoothstep(px * 0.8, px * 2.0, abs(ds - px * (10.0 + 3.0 * pulse)))) * 0.9 + exp(-ds / (px * 14.0)) * 0.35);',
    '  float dh = length(g - head);',
    '  col += vec3(1.0, 0.94, 0.83) * exp(-dh * dh / (px * px * 6.0)) * (1.0 - done) * step(0.001, prog);',
    '  return col; }',
    'vec3 scene(float m, vec2 uv, vec2 p, float t, vec3 fo){',
    '  if (m < 0.5) return akasha(uv, p, t, fo);',
    '  if (m < 1.5) return vayu(uv, p, t);',
    '  if (m < 2.5) return agni(uv, p, t, fo);',
    '  if (m < 3.5) return jala(uv, p, t);',
    '  return prithvi(uv, p, t, fo); }',
    'void main(){',
    '  vec2 uv = gl_FragCoord.xy / u_res;',
    '  vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y + (u_mouse - 0.5) * 0.02;',
    '  float t = u_time;',
    '  vec3 col = scene(u_a, uv, p, t, u_fa);',
    '  if (u_mix > 0.001){',   // a soft dissolve along a noise edge, nothing added on the edge
    '    vec3 B = scene(u_b, uv, p, t, u_fb);',
    '    float edge = fbm3(p * 1.7 + 11.0) * 0.6 + uv.y * 0.15;',
    '    col = mix(col, B, smoothstep(edge - 0.22, edge + 0.22, u_mix * 1.5 - 0.25));',
    '  }',
    '  col *= 1.0 - 0.32 * pow(length(uv - 0.5) * 1.2, 2.0);',
    '  col += (h12(gl_FragCoord.xy + fract(t) * 97.0) - 0.5) * 0.018;',
    '  gl_FragColor = vec4(mix(vec3(0.027, 0.031, 0.051), col, u_vis), 1.0);',
    '}'
  ].join('\n');

  var gl = null, U = {}, tried = false;
  var NAMES = ['u_res', 'u_time', 'u_mouse', 'u_a', 'u_b', 'u_mix', 'u_vis', 'u_fa', 'u_fb', 'u_ct'];
  function initGL() {
    tried = true;
    try {
      var g = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false });
      if (!g) throw new Error('WebGL is not available');
      var sh = function (type, src) {
        var s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s);
        if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s) || 'shader');
        return s;
      };
      var hp = g.getShaderPrecisionFormat(g.FRAGMENT_SHADER, g.HIGH_FLOAT), prog = g.createProgram();
      g.attachShader(prog, sh(g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}'));
      g.attachShader(prog, sh(g.FRAGMENT_SHADER, 'precision ' + (hp && hp.precision > 0 ? 'highp' : 'mediump') + ' float;\n' + FS));
      g.linkProgram(prog);
      if (!g.getProgramParameter(prog, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(prog) || 'link');
      g.useProgram(prog);
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
      g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
      var loc = g.getAttribLocation(prog, 'a');
      g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
      NAMES.forEach(function (n) { U[n] = g.getUniformLocation(prog, n); });
      gl = g;
    } catch (e) {
      gl = null; stage.classList.add('no-gl');
      if (window.console) console.warn('Services: the element scene is off (' + e.message + ')');
    }
    if (gl) {
      canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); gl = null; stage.classList.add('no-gl'); });
      size(); aim();
    }
  }

  // the canvas is drawn at a fraction of the screen's size (the scenes are soft), never more than ~1.3 MP
  function size() {
    if (!gl) return;
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    var s = Math.min(w < 760 ? 0.9 : 0.7, Math.sqrt(1.3e6 / (w * h)));
    var cw = Math.max(1, Math.round(w * s)), ch = Math.max(1, Math.round(h * s));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  }
  // where the motif sits, in the shader's units: its middle (x, y) and its lower edge (the fire burns under it,
  // the route climbs there). Pinned, all five sit in the same place and the fire rises from the bottom of the
  // screen. Flowing, each scene follows its own chapter's motif as the page scrolls. Still pictures: fixed.
  var focus = [0, 0.12], fa = [0, 0.12, -0.5], fb = [0, 0.12, -0.5], motifs = chs.map(function (c) { return $('.chp__motif', c); });
  function follow(k, out) {
    out[0] = focus[0]; out[1] = focus[1]; out[2] = -0.5;
    if (pinned || RM || !motifs[k]) return;
    var c = canvas.getBoundingClientRect(), r = motifs[k].getBoundingClientRect(), H = c.height || 1;
    out[0] = (r.left + r.width / 2 - c.left - c.width / 2) / H;
    out[1] = (H / 2 - (r.top + r.height * 0.56 - c.top)) / H;   // a little low: the box has room on top
    out[2] = (H / 2 - (r.bottom - c.top)) / H - 0.02;
  }
  function aim() {
    var m = $('.chp__motif', chs[0]), Hc = canvas.clientHeight, Wc = canvas.clientWidth;
    if (!pinned || !m || !Hc) { focus = [0, 0.12]; return; }
    var r = m.getBoundingClientRect(), c = box.getBoundingClientRect();
    focus = [(r.left + r.width / 2 - c.left - Wc / 2) / Hc, (Hc / 2 - (r.top + r.height / 2 - c.top)) / Hc];
  }

  var mouse = [0.5, 0.5], mt = [0.5, 0.5];
  if (WX.fine && !RM) window.addEventListener('pointermove', function (e) { mt[0] = e.clientX / window.innerWidth; mt[1] = 1 - e.clientY / window.innerHeight; }, { passive: true });

  function draw(a, b, mix, vis, t, ct) {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(U.u_res, canvas.width, canvas.height);
    gl.uniform1f(U.u_time, t);
    gl.uniform2f(U.u_mouse, mouse[0], mouse[1]);
    gl.uniform1f(U.u_a, a); gl.uniform1f(U.u_b, b); gl.uniform1f(U.u_mix, mix);
    gl.uniform1f(U.u_vis, vis);
    gl.uniform3f(U.u_fa, fa[0], fa[1], fa[2]); gl.uniform3f(U.u_fb, fb[0], fb[1], fb[2]);
    gl.uniform1f(U.u_ct, ct);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ------------------------------------------------------------ the loop */
  var near = WX.visible(stage, '100% 0px'), seen = WX.visible(stage);
  var lastScroll = 0, lastBar = -1, still = '', landAt = -1;
  window.addEventListener('scroll', function () { lastScroll = performance.now(); }, { passive: true });

  WX.onFrame(function (dt, T, now) {
    if (!near.on) return;
    // build the scene before the stage arrives, while the page is still (compiling stalls the page briefly);
    // the first draw is unseen
    if (!tried && (seen.on || now - lastScroll > 220)) { initGL(); if (gl) draw(0, 0, 0, 0, 0, 0); }
    if (!seen.on) return;
    var H = window.innerHeight, w = where(H), x = w.x;
    setActive(Math.round(x), T);
    seoTick(T);
    if (pinned && barEl) {
      var pb = Math.round(w.p * 1000) / 1000;
      if (pb !== lastBar) { lastBar = pb; barEl.style.transform = 'scaleX(' + pb + ')'; }
    }
    if (!gl) return;

    // the scene shows in full while the stage is on screen, then goes as the end of the stage rises (and arrives the same way)
    var r = w.r, vis = smooth(H, H * 0.2, r.top) * smooth(H * 0.6, H, r.bottom);
    if (RM) {   // still pictures: the chapter's scene, drawn again only when the chapter, the size or the fade changes
      var key = active + ':' + canvas.width + 'x' + canvas.height + ':' + Math.round(vis * 24);
      if (key !== still) { still = key; follow(active, fa); follow(active, fb); draw(active, active, 0, vis, 7, 40); }
      return;
    }
    var a = Math.min(N - 2, Math.floor(x)), fr = x - a, b;
    if (x >= N - 1) { a = N - 1; fr = 0; }
    b = Math.min(N - 1, a + 1);
    var mix = fr <= 0 ? 0 : pinned ? smooth(0.3, 0.7, fr) : smooth(0.15, 0.85, fr);
    if (mix >= 0.999) { a = b; mix = 0; }
    follow(a, fa); follow(b, fb);
    // the earth's own clock: the sun starts to rise as soon as the land begins to show
    var land = a === LAND || (b === LAND && mix > 0);
    if (land && landAt < 0) landAt = T;
    if (!land) landAt = -1;
    mouse[0] += (mt[0] - mouse[0]) * Math.min(1, dt * 3); mouse[1] += (mt[1] - mouse[1]) * Math.min(1, dt * 3);
    draw(a, b, mix, vis, T, land ? T - landAt : 0);
  });

  /* ------------------------------------------------------------ start, and when the window changes */
  setMode();
  toHash();
  window.addEventListener('load', function () { toHash(); hashI = -1; });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setMode(); toHash(); });
  var rt = null;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      if (window.innerWidth === W0 && Math.abs(window.innerHeight - H0) < 80) { size(); return; }   // a phone's bar: no new layout
      setMode();
    }, 200);
  });
})();
