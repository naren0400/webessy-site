/* 01 · The ascent. The film (120 frames) plays as you scroll: bright sky, through the clouds, past the golden
   horizon into space. Three lines arrive on the way: Dominate your business game → Rise above the competition →
   Lead your industry. At the top the original sun picture takes over in WebGL and stays alive: the sun boils,
   embers swirl around the cursor, shooting stars cross the sky, the clouds drift. Every word picks its colour
   from the picture behind it, so it always passes contrast. */
(function () {
  'use strict';
  var WX = window.WX, clamp = WX.clamp, smooth = WX.smooth, rand = WX.rand;
  var wrap = document.getElementById('heroWrap'), hero = document.getElementById('top');
  if (!wrap || !hero) return;
  var HC = {{HEROCFG}};
  var PICK = HC.pick, N = PICK.length;
  var SET = (window.innerWidth < 760 || window.innerHeight > window.innerWidth * 1.15) ? 'mobile' : 'desktop';
  var CFG = HC[SET];
  CFG.focus = SET === 'mobile' ? [0.5, 0.5] : [0.8, 0.5];
  WX.state.heroEnd = function () { return Math.max(hero.offsetHeight, wrap.offsetHeight - hero.offsetHeight); };
  WX.state.filmEnd = function () { return Math.max(0, wrap.offsetHeight - 2 * hero.offsetHeight); };

  var beats = [document.getElementById('beat1'), document.getElementById('beat2'), document.getElementById('beat3')];
  var cue = document.getElementById('cue'), altV = document.getElementById('altV'), altL = document.getElementById('altL');
  var shade = document.getElementById('hShade'), lastShade = '';

  if (WX.RM) { beats.forEach(function (b) { b.classList.add('is-on', 'is-in'); }); return; }

  // split the beat lines into letters; each letter gets its own gust of wind for the exit
  beats.forEach(function (b) {
    [].forEach.call(b.querySelectorAll('[data-split="chars"]'), function (el) {
      var s = WX.split(el, 'chars');
      s.chars.forEach(function (c) {
        c.style.setProperty('--dx', rand(0.25, 1.6).toFixed(2) + 'em');
        c.style.setProperty('--dy', rand(-1.4, -0.3).toFixed(2) + 'em');
        c.style.setProperty('--r', rand(-14, 14).toFixed(1) + 'deg');
        c.style.setProperty('--j', Math.floor(rand(0, 14)));
      });
    });
  });

  var fcv = document.getElementById('hFrames'), fctx = fcv.getContext('2d');
  var live = document.getElementById('hLive'), fx = document.getElementById('hFx'), xctx = fx.getContext('2d');

  /* ------------------------------------------------------------ frames */
  function pad(n) { return ('00' + n).slice(-3); }
  var DIR = 'film/' + (SET === 'mobile' ? 'm' : 'd') + '/';   // the cleaned film (watermark taken out, 28 Nov)
  var frames = new Array(N), ready = new Array(N), dirty = true;
  function load(k) {
    var im = new Image(); im.decoding = 'async';
    im.onload = function () { ready[k] = true; dirty = true; };
    im.src = DIR + pad(k + 1) + '.webp'; frames[k] = im;
  }
  load(0); load(N - 1); for (var i = 1; i < N - 1; i++) load(i);
  var endImg = new Image(); endImg.decoding = 'async';
  endImg.onload = function () { initLive(); };
  endImg.src = 'img/end-' + (SET === 'mobile' ? 'm' : 'd') + '.jpg';
  function nearest(k) {
    if (ready[k]) return k;
    for (var d = 1; d < N; d++) { if (ready[k - d]) return k - d; if (ready[k + d]) return k + d; }
    return -1;
  }

  /* ------------------------------------------------------------ sizing and camera */
  var W = 1, H = 1, dpr = 1, gl = null;
  function size() {
    W = hero.clientWidth; H = hero.clientHeight; dpr = Math.min(window.devicePixelRatio || 1, 2);
    fcv.width = Math.round(W * dpr); fcv.height = Math.round(H * dpr);
    fx.width = Math.round(W * dpr); fx.height = Math.round(H * dpr);
    if (gl) { var q = W < 760 ? 0.85 : Math.min(1, 1.5 / dpr); live.width = Math.round(W * dpr * q); live.height = Math.round(H * dpr * q); }
    measure(); dirty = true;
  }
  var view = { zoom: 1, ox: 0, oy: 0 };
  function camera(time, motion) {
    var cover = Math.max(W / CFG.w, H / CFG.h);
    view.zoom = cover * (1 + (0.035 + 0.012 * Math.sin(time * 0.07)) * motion);
    view.ox = (CFG.w - W / view.zoom) * CFG.focus[0] + Math.sin(time * 0.05) * 6 * motion;
    view.oy = (CFG.h - H / view.zoom) * CFG.focus[1] + Math.cos(time * 0.04) * 6 * motion;
  }
  function horY(x) { return CFG.hor[1] + (x - CFG.hor[0]) * (x - CFG.hor[0]) / CFG.hor[2]; }

  var cur = 0, shown = -1;
  function drawFilm(f) {
    var a = nearest(Math.floor(f)); if (a < 0) return;
    var b = nearest(Math.min(N - 1, Math.floor(f) + 1)), t = f - Math.floor(f);
    camera(0, 0);
    var dw = CFG.w * view.zoom * dpr, dh = CFG.h * view.zoom * dpr, x = -view.ox * view.zoom * dpr, y = -view.oy * view.zoom * dpr;
    fctx.globalAlpha = 1; fctx.drawImage(frames[a], x, y, dw, dh);
    if (t > 0.02 && b !== a) { fctx.globalAlpha = t; fctx.drawImage(frames[b], x, y, dw, dh); fctx.globalAlpha = 1; }
    shown = a;
    inks();
  }

  /* ------------------------------------------------------------ word colours from the picture */
  function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  var CLOUD = hex('#EEEDE8'), SPACE = hex('#07080D'), SOLAR = hex('#FF561D');
  function lin(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function lum(c) { return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]); }
  var probe = document.createElement('canvas'), pctx = probe.getContext('2d', { willReadFrequently: true });
  probe.width = 96; probe.height = 54;
  var inkEls = [].slice.call(hero.querySelectorAll('.ink')).map(function (el) {
    var type = el.getAttribute('data-ink');
    return { el: el, beat: el.closest('.beat'), box: null, c: null,
      order: type === 'accent' ? [SOLAR, CLOUD, SPACE] : [CLOUD, SPACE], need: type === 'small' ? 4.6 : 3.2, small: type === 'small' };
  });
  function measure() {
    var hr = hero.getBoundingClientRect();
    inkEls.forEach(function (k) {
      var b = k.el.getBoundingClientRect();
      var pad = k.small ? 0 : b.height * 0.12;
      k.box = [(b.left - hr.left) / W, (b.top - hr.top + pad) / H, b.width / W, Math.max(1, b.height - 2 * pad) / H];
    });
  }
  function range(data, box) {
    var x0 = Math.max(0, Math.floor(box[0] * 96)), y0 = Math.max(0, Math.floor(box[1] * 54));
    var x1 = Math.min(96, Math.ceil((box[0] + box[2]) * 96)), y1 = Math.min(54, Math.ceil((box[1] + box[3]) * 54));
    var ls = [];
    for (var y = y0; y < y1; y++) for (var x = x0; x < x1; x++) { var i = (y * 96 + x) * 4; ls.push(lum([data[i], data[i + 1], data[i + 2]])); }
    if (!ls.length) return [0, 0];
    ls.sort(function (a, b) { return a - b; });
    return [ls[Math.floor(ls.length * 0.04)], ls[Math.floor(ls.length * 0.96)]];
  }
  function worst(c, r) { var l = lum(c); return Math.min((Math.max(l, r[0]) + 0.05) / (Math.min(l, r[0]) + 0.05), (Math.max(l, r[1]) + 0.05) / (Math.min(l, r[1]) + 0.05)); }
  function pick(order, r, need, now) {
    for (var i = 0; i < order.length && order[i] !== now; i++) if (worst(order[i], r) >= need + 0.25) return order[i];
    if (now && worst(now, r) >= need) return now;
    var best = order[0], bw = -1;
    for (i = 0; i < order.length; i++) { var w = worst(order[i], r); if (w >= need + 0.1) return order[i]; if (w > bw) { bw = w; best = order[i]; } }
    return best;
  }
  function veil(y) {   // the phone's dark veil behind the last line (see .hero__veil), as the sampler sees it
    var v = y / 0.5; if (v >= 1) return 0;
    return v < 0.55 ? 0.8 + (0.45 - 0.8) * v / 0.55 : 0.45 * (1 - (v - 0.55) / 0.45);
  }
  function inks() {
    pctx.drawImage(fcv, 0, 0, 96, 54);
    var data = pctx.getImageData(0, 0, 96, 54).data;
    if (SET === 'mobile' && hero.classList.contains('b3-on')) {
      for (var y = 0; y < 27; y++) { var a = veil(y / 54); for (var x = 0; x < 96; x++) { var i = (y * 96 + x) * 4;
        data[i] = data[i] * (1 - a) + 7 * a; data[i + 1] = data[i + 1] * (1 - a) + 8 * a; data[i + 2] = data[i + 2] * (1 - a) + 13 * a; } }
    }
    inkEls.forEach(function (k) {
      if (!k.box || (k.beat && !k.beat.classList.contains('is-on'))) return;
      var c = pick(k.order, range(data, k.box), k.need, k.c);
      if (c === k.c) return;
      k.c = c;
      k.el.style.setProperty('--c', 'rgb(' + c.join(',') + ')');
      if (k.small) k.el.style.setProperty('--halo', c === SPACE ? 'rgba(238,237,232,.55)' : 'rgba(7,8,13,.55)');
    });
  }

  /* ------------------------------------------------------------ the three beats */
  var state = [true, false, false], go = false, timers = [null, null, null];
  function setBeat(i, on) {
    if (state[i] === on) return;
    state[i] = on;
    var b = beats[i];
    clearTimeout(timers[i]);
    if (on) {
      b.classList.add('is-on'); b.classList.remove('is-out');
      void b.offsetWidth;
      b.classList.add('is-in');
      if (i === 2) hero.classList.add('b3-on');
      dirty = true;
    } else {
      b.classList.remove('is-in'); b.classList.add('is-out');
      if (i === 2) hero.classList.remove('b3-on');
      timers[i] = setTimeout(function () { if (!state[i]) { b.classList.remove('is-out'); if (i) b.classList.remove('is-on'); } }, 1500);
    }
  }
  beats[0].classList.add('is-on');
  window.addEventListener('wx:go', function () { go = true; state[0] = false; setBeat(0, cur < 14); });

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
    var k = Math.floor(f), t = f - k, fs = PICK[k] + ((PICK[Math.min(N - 1, k + 1)] - PICK[k]) * t);
    var km = altitude(fs), s = ('00' + km.toFixed(1)).slice(-5);
    if (s !== lastAlt) { altV.textContent = s; lastAlt = s; }
    var layer = km >= 99.95 ? 'Kármán line · Space' : km < 12 ? 'Troposphere' : km < 50 ? 'Stratosphere' : km < 85 ? 'Mesosphere' : 'Thermosphere';
    if (layer !== lastLayer) { altL.textContent = layer; lastLayer = layer; }
  }

  /* ------------------------------------------------------------ the living sun (WebGL) */
  var U = {}, liveReady = false;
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
  function initLive() {
    if (liveReady || gl === false) return;
    try { gl = live.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); } catch (e) { gl = null; }
    if (!gl) { gl = false; return; }
    try {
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
      ['u_tex', 'u_res', 'u_img', 'u_time', 'u_sun', 'u_hc', 'u_glow', 'u_motion', 'u_par', 'u_depth', 'u_zoom', 'u_origin']
        .forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
      var tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); });
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, endImg);   // the original sun picture: same framing as the last frame
      gl.uniform1i(U.u_tex, 0);
      gl.uniform2f(U.u_img, CFG.w, CFG.h);
      gl.uniform3f(U.u_sun, CFG.sun[0], CFG.sun[1], CFG.sun[2]);
      gl.uniform3f(U.u_hc, CFG.hor[0], CFG.hor[1], CFG.hor[2]);
      gl.uniform3f(U.u_depth, 2, 5, 14);
    } catch (e) { if (window.console) console.warn('living sun off:', e.message); gl = false; return; }
    liveReady = true;
    size();
  }

  /* ------------------------------------------------------------ embers and shooting stars */
  var par = { x: 0, y: 0, tx: 0, ty: 0 }, ptr = { x: 0, y: 0, vx: 0, vy: 0, on: false, t: 0 };
  function toScreen(x, y, shift) { return [(x - view.ox - par.x * shift) * view.zoom, (y - view.oy - par.y * shift) * view.zoom]; }
  var SUN = CFG.sun, embers = [], MAX = SET === 'mobile' ? 140 : 280, clock = 0, spawnAt = 0;
  function ember(e, x, y, vx, vy) {
    e = e || {};
    if (x === undefined) {
      var a = rand(0, Math.PI * 2), r = SUN[2] * rand(0.96, 1.08);
      e.x = SUN[0] + Math.cos(a) * r; e.y = SUN[1] + Math.sin(a) * r;
      var out = rand(6, 38), side = rand(-20, 20);
      e.vx = Math.cos(a) * out - Math.sin(a) * side; e.vy = Math.sin(a) * out + Math.cos(a) * side;
      e.life = rand(2.5, 7);
    } else {
      e.x = x + rand(-5, 5); e.y = y + rand(-5, 5);
      e.vx = vx * rand(0.15, 0.4) + rand(-26, 26); e.vy = vy * rand(0.15, 0.4) + rand(-26, 26);
      e.life = rand(1.2, 2.8);
    }
    e.age = 0; e.size = Math.random() < 0.12 ? rand(1.4, 2.4) : rand(0.5, 1.3); e.hot = Math.random(); e.seed = rand(0, 100);
    return e;
  }
  for (i = 0; i < MAX; i++) { var e0 = ember(); e0.age = rand(0, e0.life); embers.push(e0); }
  function stepEmbers(dt, glow) {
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
        if (dd < 240) { var f = 1 - dd / 240; f *= f;
          e.vx += (-dy / dd * 220 + ptr.vx * 0.9) * f * dt; e.vy += (dx / dd * 220 + ptr.vy * 0.9) * f * dt; }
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
      var sx = rand(W * 0.15, W * 0.85), img = view.ox + sx / view.zoom, floor = (horY(img) - view.oy) * view.zoom;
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

  /* ------------------------------------------------------------ scroll → film position */
  // the film is paced in four parts so each line gets time to be read
  var SEG = [[0, 0], [0.14, 13], [0.5, 72], [0.8, 99], [1, N - 1]];
  function sampleAt(p) {
    for (var i = 1; i < SEG.length; i++) if (p <= SEG[i][0]) { var a = SEG[i - 1], b = SEG[i]; return a[1] + (b[1] - a[1]) * (p - a[0]) / (b[0] - a[0]); }
    return N - 1;
  }
  function goal() { var r = WX.state.filmEnd(); return r > 0 ? sampleAt(clamp(window.scrollY / r, 0, 1)) : N - 1; }

  var alive = false, arrived = 0, t0 = performance.now();
  WX.onFrame(function (dt, T, now) {
    var sy = window.scrollY, he = WX.state.heroEnd(), fe = WX.state.filmEnd();
    if (sy > he + 10) { if (alive) { alive = false; hero.classList.remove('alive'); } return; }
    var sh = smooth(fe, fe + H * 0.95, sy).toFixed(3);
    if (sh !== lastShade) { shade.style.opacity = sh; lastShade = sh; }
    var g = goal();
    var nc = cur + (g - cur) * (1 - Math.exp(-dt * 10));
    if (Math.abs(g - nc) < 0.01) nc = g;
    if (nc !== cur || dirty) { cur = nc; dirty = false; drawFilm(cur); hud(cur); }
    if (go) { setBeat(0, cur < 14); setBeat(1, cur >= 70 && cur < 100); setBeat(2, cur >= 111); }
    if (cue) cue.classList.toggle('is-gone', sy > 30);

    var atEnd = liveReady && cur >= N - 1.02;
    if (atEnd && !alive) { alive = true; arrived = now; hero.classList.add('alive'); }
    if (!atEnd && alive) { alive = false; hero.classList.remove('alive'); stars.length = 0; nextStar = 2.5; }
    if (!alive) return;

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

  size();
  var lastW = window.innerWidth, lastH = window.innerHeight;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastW && Math.abs(window.innerHeight - lastH) < 120) return;
    lastW = window.innerWidth; lastH = window.innerHeight; size();
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); dirty = true; });
})();
