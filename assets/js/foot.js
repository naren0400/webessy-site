/* Webessy foot: the end of every page. Loaded on every page, after core.js.
   - "Let's talk" (v2/talk.njk): sparks rise from the bottom, more of them at the button while it is pointed at,
     and the low sun comes up as the section does.
   - C5 the logo: a thin line of light draws the 0400 mark, fire fills it from the bottom and throws a few
     embers, then it settles to its exact colours and "THE WEBESSY STUDIOS" fades in.
   - C6 WEBESSY: the word is sized to the width; its letters rise one by one from behind the horizon line and a
     band of sunlight crosses them. Then everything holds still.
   The logo plays once per visit to the site (sessionStorage "wx-ign"), the first time it comes into view; on
   the pages after that it is simply there. If the browser keeps no session storage, it plays every time.
   The word rises once per page view. With reduced motion (or no script) nothing moves: the logo and the word
   are simply there. Fire colours are the --fire tokens. */
(function () {
  'use strict';
  var WX = window.WX;
  if (!WX) return;
  var RM = WX.RM, rand = WX.rand, cs = getComputedStyle(document.documentElement);
  function $(s, c) { return (c || document).querySelector(s); }
  function tone(name, fallback) {   // a colour token as "r,g,b", for the canvases
    var h = cs.getPropertyValue(name).trim();
    return /^#[0-9a-f]{6}$/i.test(h) ? [1, 3, 5].map(function (k) { return parseInt(h.substr(k, 2), 16); }).join(',') : fallback;
  }
  var C = {
    white: tone('--fire-white', '255,240,212'), gold: tone('--fire-gold', '255,176,74'), solar: tone('--solar', '255,86,29'),
    red: tone('--fire-red', '184,36,10'), deep: tone('--fire-deep', '92,11,3')
  };
  // the colour of a spark or ember as it cools: yellow-white, gold, Solar, red
  function heat(q) { return q < 0.25 ? C.white : q < 0.5 ? C.gold : q < 0.78 ? C.solar : C.red; }

  /* ------------------------------------------------------------ "Let's talk": the low sun and the sparks */
  (function () {
    var talk = $('.talk');
    if (!talk || RM) return;
    var near = WX.visible(talk, '200px 0px'), H = window.innerHeight, lastRise = -1;
    window.addEventListener('resize', function () { H = window.innerHeight; });
    WX.onFrame(function () {
      if (!near.on) return;
      var v = Math.round(WX.smooth(H, -H * 0.2, talk.getBoundingClientRect().top) * 1000) / 1000;
      if (v !== lastRise) { lastRise = v; talk.style.setProperty('--rise', v); }
    });

    var cv = $('.talk__fire', talk), btn = $('.btn', talk);
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d'), dpr = 1, w = 0, h = 0, P = [], hot = false, drawn = false, sized = false;
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2); w = talk.clientWidth; h = talk.clientHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    }
    if ('ResizeObserver' in window) new ResizeObserver(function () { if (sized) size(); }).observe(talk);
    else window.addEventListener('resize', function () { if (sized) size(); });
    if (btn) {
      if (WX.fine) {
        btn.addEventListener('pointerenter', function () { hot = true; });
        btn.addEventListener('pointerleave', function () { hot = false; });
      }
      btn.addEventListener('focus', function () { hot = btn.matches(':focus-visible'); });
      btn.addEventListener('blur', function () { hot = false; });
    }
    function spawn(fromBtn) {
      var p = { age: 0, life: rand(1.6, 4.6), s: rand(0.5, 1.9), seed: rand(0, 100) };
      if (fromBtn && btn) {
        var br = btn.getBoundingClientRect(), sr = talk.getBoundingClientRect();
        p.x = br.left - sr.left + rand(0, br.width); p.y = br.top - sr.top + rand(0, br.height * 0.6);
        p.vx = rand(-30, 30); p.vy = rand(-110, -40); p.life = rand(0.9, 2.2);
      } else {
        p.x = w * (0.5 + (Math.random() - 0.5) * Math.random() * 1.3); p.y = h + 6;
        p.vx = rand(-14, 14); p.vy = rand(-120, -50);
      }
      P.push(p);
    }
    WX.onFrame(function (dt, T) {
      if (!near.on) {   // off screen: drop everything once, then sleep
        if (drawn) { drawn = false; P.length = 0; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); }
        return;
      }
      if (!sized) { sized = true; size(); }
      drawn = true;
      var rate = (w < 760 ? 20 : 38) * dt, rb = (hot ? 60 : 0) * dt;
      for (; rate > 0; rate--) if (Math.random() < rate) spawn(false);
      for (; rb > 0; rb--) if (Math.random() < rb) spawn(true);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (var i = P.length - 1; i >= 0; i--) {
        var p = P[i];
        p.age += dt;
        if (p.age > p.life || p.y < -20) { P.splice(i, 1); continue; }
        p.vx += Math.sin(p.y * 0.02 + T * 1.3 + p.seed) * 22 * dt;
        p.vx *= 1 - 0.5 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        var q = p.age / p.life, a = Math.min(1, q * 6) * Math.pow(1 - q, 1.3), col = heat(q + 0.15);
        ctx.fillStyle = 'rgba(' + col + ',' + (a * 0.3).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.s * 3, 0, 6.2832); ctx.fill();
        ctx.fillStyle = 'rgba(' + col + ',' + a.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 6.2832); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    });
  })();

  /* ------------------------------------------------------------ C6: WEBESSY rises from behind the horizon */
  (function () {
    var rise = $('.foot__rise'), word = rise && $('.foot__word', rise);
    if (!word) return;
    var parts = null;
    if (!RM) {
      try {
        parts = WX.split(word, 'chars');
        parts.chars.forEach(function (c) { c.setAttribute('data-c', c.textContent); });   // the sunlight sweep repeats the letter
      } catch (e) { parts = null; }
    }
    // the word fills the width: measure it at the stylesheet's size, then scale
    var fitW = 0;
    function fit() {
      var avail = rise.clientWidth;
      if (!avail || avail === fitW) return;
      fitW = avail;
      word.style.fontSize = '';
      var base = parseFloat(getComputedStyle(word).fontSize), r;
      if (parts) r = parts.vis.getBoundingClientRect();
      else { var range = document.createRange(); range.selectNodeContents(word); r = range.getBoundingClientRect(); }
      if (r.width > 0) word.style.fontSize = (base * avail * 0.94 / r.width).toFixed(2) + 'px';
    }
    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitW = 0; fit(); });
    window.addEventListener('resize', fit);
    if (!parts || !('IntersectionObserver' in window)) return;
    rise.classList.add('is-armed');
    var io = new IntersectionObserver(function (es) {
      if (!es[es.length - 1].isIntersecting) return;
      io.disconnect();
      rise.classList.add('is-in');
    }, { threshold: 0.5 });
    io.observe(rise);
  })();

  /* ------------------------------------------------------------ C5: the logo ignition */
  (function () {
    var box = $('.ign'), svg = box && $('svg', box), solid = svg && $('.ign__solid', svg);
    if (!solid || RM || !('IntersectionObserver' in window) || !window.Path2D) return;
    var KEY = 'wx-ign';
    try { if (sessionStorage.getItem(KEY) === '1') return; } catch (e) { /* no storage: play it */ }
    var digits = Array.prototype.slice.call(solid.querySelectorAll('path'));
    var NS = 'http://www.w3.org/2000/svg', line = document.createElementNS(NS, 'g'), shape = new Path2D();
    // the line of light: the outlines of the four digits, a soft wide stroke under a thin bright one
    line.setAttribute('class', 'ign__line');
    ['glow', 'core'].forEach(function (k) {
      digits.forEach(function (p) {
        var c = document.createElementNS(NS, 'path');
        c.setAttribute('d', p.getAttribute('d')); c.setAttribute('pathLength', '1'); c.setAttribute('class', k);
        line.appendChild(c);
      });
    });
    svg.appendChild(line);
    digits.forEach(function (p) { shape.addPath(new Path2D(p.getAttribute('d'))); });
    var cv = document.createElement('canvas');
    cv.className = 'ign__fire'; cv.setAttribute('aria-hidden', 'true');
    box.appendChild(cv);
    box.classList.add('is-armed');
    var io = new IntersectionObserver(function (es) {
      if (!es[es.length - 1].isIntersecting) return;
      io.disconnect();
      burn();
    }, { threshold: 0.75 });
    io.observe(box);

    // value noise, for the flame tongues
    function hash(x, y) { var h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
    function noise(x, y) {
      var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
      var a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
      return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
    }
    // how far a flame reaches above the fire front at x: narrow peaks, slow flicker (no strobing)
    function tongue(x, t) {
      var v = 0.55 * noise(x * 0.05, t * 1.6) + 0.3 * noise(x * 0.13 + 9.1, t * 2.7) + 0.15 * noise(x * 0.31 + 3.7, t * 4.3);
      return 30 * Math.pow(v, 2.4);
    }

    function burn() {
      try { sessionStorage.setItem(KEY, '1'); } catch (e) { /* no storage: it plays again on the next page */ }
      var bw = box.clientWidth, bh = box.clientHeight;
      if (!bw || !bh) { box.classList.add('is-settled', 'is-named'); return; }
      // the canvas reaches 12% past each side and 60% above the box (CSS); the logo's own units are the
      // lockup's viewBox: x from 346.7, y from 200, 521.6 wide. The digits stand from y 200 to 344.
      var dpr = Math.min(window.devicePixelRatio || 1, 2), s = bw / 521.6, ox = bw * 0.12, oy = bh * 0.6;
      cv.width = Math.round(bw * 1.24 * dpr); cv.height = Math.round(bh * 1.6 * dpr);
      var ctx = cv.getContext('2d');
      function view() { ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (ox - 346.7 * s), dpr * (oy - 200 * s)); }
      function px(x, y) { return [dpr * (ox + (x - 346.7) * s), dpr * (oy + (y - 200) * s)]; }
      var t = 0, embers = [], acc = 0, burst = false, step = 0;
      box.classList.add('is-drawing');   // 0 s: the line of light (CSS, 1.4 s)
      var off = WX.onFrame(function (dt) {
        t += dt;
        // 0.9 s the fire starts to climb (1.7 s) · 2.65 it settles to the logo colours · 3.35 the name fades in
        if (step === 0 && t > 0.9) { step = 1; box.classList.add('is-burning'); }
        if (step === 1 && t > 2.65) { step = 2; box.classList.add('is-settled'); box.classList.remove('is-burning'); }
        if (step === 2 && t > 3.35) { step = 3; box.classList.add('is-named'); }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, cv.width, cv.height);
        var k = WX.clamp((t - 0.9) / 1.7, 0, 1), front = 352 - k * k * (3 - 2 * k) * 182, x;
        if (t > 0.9) {
          view();
          // the fire: everything under the flame line, coloured by height on one temperature ramp (the tips of the
          // tongues are deep red, the body yellow-white), then cut to the shape of the digits
          var g = ctx.createLinearGradient(0, front - 32, 0, front + 46);
          g.addColorStop(0, 'rgba(' + C.deep + ',0)'); g.addColorStop(0.14, 'rgba(' + C.deep + ',.9)');
          g.addColorStop(0.34, 'rgb(' + C.red + ')'); g.addColorStop(0.55, 'rgb(' + C.solar + ')');
          g.addColorStop(0.78, 'rgb(' + C.gold + ')'); g.addColorStop(1, 'rgb(' + C.white + ')');
          ctx.beginPath();
          ctx.moveTo(410, 350);
          for (x = 410; x <= 806; x += 3) ctx.lineTo(x, front - tongue(x, t));
          ctx.lineTo(806, 350);
          ctx.closePath();
          ctx.fillStyle = g;
          ctx.fill();
          ctx.globalCompositeOperation = 'destination-in';   // keep only what is inside the digits (an opaque fill)
          ctx.fillStyle = 'rgb(' + C.white + ')';
          ctx.fill(shape);
          ctx.globalCompositeOperation = 'source-over';
          // a few embers thrown off the front, only where it is inside a digit; a last handful at the top
          acc += dt * (k < 1 ? 15 : 0);
          if (!burst && k >= 1) { burst = true; acc += 8; }
          for (; acc >= 1; acc--) {
            var ex = 413 + Math.random() * 389, ey = Math.max(200, front - tongue(ex, t)) + 3, pp = px(ex, ey);
            if (ctx.isPointInPath(shape, pp[0], pp[1])) {
              embers.push({ x: ex, y: ey, vx: rand(-16, 16), vy: rand(-62, -26), age: 0, life: rand(1.2, 2.6), r: rand(0.9, 2.1), seed: rand(0, 50) });
            }
          }
        }
        if (embers.length) {
          view();
          ctx.globalCompositeOperation = 'lighter';
          for (var i = embers.length - 1; i >= 0; i--) {
            var e = embers[i];
            e.age += dt;
            if (e.age > e.life) { embers.splice(i, 1); continue; }
            e.vx += Math.sin(e.y * 0.05 + e.seed + t * 1.5) * 26 * dt;
            e.vx *= 1 - 0.6 * dt; e.vy *= 1 - 0.25 * dt;
            e.x += e.vx * dt; e.y += e.vy * dt;
            var q = e.age / e.life, a = Math.min(1, q * 8) * Math.pow(1 - q, 1.2), col = heat(q);
            ctx.fillStyle = 'rgba(' + col + ',' + (a * 0.28).toFixed(3) + ')';
            ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 3.2, 0, 6.2832); ctx.fill();
            ctx.fillStyle = 'rgba(' + col + ',' + a.toFixed(3) + ')';
            ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, 6.2832); ctx.fill();
          }
          ctx.globalCompositeOperation = 'source-over';
        }
        if (step === 3 && t > 3.6 && !embers.length) {   // done: stop, and give the canvas memory back
          off();
          cv.width = cv.height = 0;
        }
      });
    }
  })();
})();
