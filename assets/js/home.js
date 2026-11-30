/* Webessy home (P3): what the sections after the hero do. Home page only, loaded after core.js.
   - How it works: contour lines (Prithvi) drawn behind the heading, and the flight line that draws itself as
     you scroll, lighting each step's waypoint and number as you reach it.
   - Pricing: the two plan sets become one toggle ("Website · one-time" / "Social media · per month") with a
     sliding Solar pill. Arrow keys move between the two. The prices roll again when shown (core.js odometer).
   The text effects (data-fx) and the odometer are core.js. With reduced motion the toggle still works and
   nothing else moves. */
(function () {
  'use strict';
  var WX = window.WX;
  if (!WX) return;
  var RM = WX.RM;
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }

  /* ------------------------------------------------------------ contour lines (from the prototype) */
  // Marching squares over a warped noise field. Built once when the section is near (and again when the width
  // changes); the lines draw themselves the first time it comes into view.
  (function () {
    var svgs = $$('svg[data-contours]');
    if (!svgs.length) return;
    function hash(x, y, s) { var h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); }
    function noise(x, y, s) {
      var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
      var a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
      return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
    }
    function fbm(x, y, s) { var v = 0, a = 0.5; for (var i = 0; i < 4; i++) { v += a * noise(x, y, s + i * 19); x = x * 2.03 + 3.1; y = y * 2.01 - 1.7; a *= 0.5; } return v; }
    function field(x, y, s) { return fbm(x + 0.7 * fbm(x + 5.2, y + 1.3, s + 3), y + 0.7 * fbm(x + 1.7, y + 9.2, s + 7), s); }
    function key(p) { return Math.round(p[0] * 4) + ',' + Math.round(p[1] * 4); }
    function build(svg, seed) {
      var w = svg.clientWidth, h = svg.clientHeight;
      if (!w || !h) return;
      svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h); svg.setAttribute('preserveAspectRatio', 'none');
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      var cell = Math.max(12, Math.round(Math.min(w, 1600) / 90)), cols = Math.ceil(w / cell) + 1, rows = Math.ceil(h / cell) + 1;
      var F = new Float32Array(cols * rows), sc = 1 / 520, x, y, frag = document.createDocumentFragment();
      for (y = 0; y < rows; y++) for (x = 0; x < cols; x++) F[y * cols + x] = field(x * cell * sc, y * cell * sc, seed);
      for (var L = 0.3, li = 0; L < 0.8; L += 0.034, li++) {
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
        // join the pieces into long lines, so each one can draw itself from one end
        var ends = {}, used = new Uint8Array(segs.length);
        segs.forEach(function (sg, i) { [0, 1].forEach(function (e) { var k = key(sg[e]); (ends[k] = ends[k] || []).push(i); }); });
        for (var si = 0; si < segs.length; si++) {
          if (used[si]) continue;
          used[si] = 1;
          var line = [segs[si][0], segs[si][1]];
          [true, false].forEach(function (fwd) {
            for (;;) {
              var tip = fwd ? line[line.length - 1] : line[0], cand = ends[key(tip)] || [], next = -1;
              for (var c = 0; c < cand.length; c++) if (!used[cand[c]]) { next = cand[c]; break; }
              if (next < 0) break;
              used[next] = 1;
              var s2 = segs[next], other = key(s2[0]) === key(tip) ? s2[1] : s2[0];
              if (fwd) line.push(other); else line.unshift(other);
            }
          });
          if (line.length < 6) continue;
          var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          path.setAttribute('d', 'M' + line.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L'));
          path.setAttribute('pathLength', '1');
          if (li % 5 === 0) path.setAttribute('class', 'major');   // every fifth line is stronger
          path.style.setProperty('--d', (line[0][0] / w * 1.6 + li * 0.03).toFixed(2) + 's');
          frag.appendChild(path);
        }
      }
      svg.appendChild(frag);
    }
    var built = false;
    function all() { built = true; svgs.forEach(function (s, i) { build(s, 11 + i * 23); }); }
    if ('IntersectionObserver' in window) {
      var near = new IntersectionObserver(function (es) {
        if (!es.some(function (e) { return e.isIntersecting; })) return;
        near.disconnect(); all();
      }, { rootMargin: '600px 0px' });
      svgs.forEach(function (s) { near.observe(s); });
      var seen = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { seen.unobserve(e.target); e.target.classList.add('is-in'); } });
      }, { rootMargin: '0px 0px -15% 0px' });
      svgs.forEach(function (s) { seen.observe(s); });
    } else { all(); svgs.forEach(function (s) { s.classList.add('is-in'); }); }
    var cw = window.innerWidth, ct = null;
    window.addEventListener('resize', function () {
      if (window.innerWidth === cw) return;
      cw = window.innerWidth; clearTimeout(ct);
      ct = setTimeout(function () { if (built) all(); }, 250);
    });
  })();

  /* ------------------------------------------------------------ the flight line and its waypoints */
  // The lit line ends 62% down the screen; a step lights up when its waypoint is above that point.
  (function () {
    var flight = $('.flight'), steps = $$('.step', flight || document);
    if (!flight || RM) return;
    var near = WX.visible(flight, '120px 0px'), H = window.innerHeight, last = -1;
    window.addEventListener('resize', function () { H = window.innerHeight; });
    WX.onFrame(function () {
      if (!near.on) return;
      var r = flight.getBoundingClientRect(), tip = H * 0.62, tops = steps.map(function (s) { return s.getBoundingClientRect().top; });
      var fl = Math.round((1 - WX.clamp((tip - r.top) / r.height, 0, 1)) * 1000) / 1000;
      if (fl !== last) { last = fl; flight.style.setProperty('--fl', fl); }
      steps.forEach(function (s, i) {
        var on = tops[i] + 20 < tip;
        if (on !== !!s.__lit) { s.__lit = on; s.classList.toggle('is-lit', on); }
      });
    });
  })();

  /* ------------------------------------------------------------ pricing: one toggle for the two plan sets */
  $$('[data-tabs]').forEach(function (box) {
    var bar = $('.ptab__bar', box), tabs = bar ? $$('[data-panel]', bar) : [];
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('data-panel')); });
    if (tabs.length !== 2 || panels.indexOf(null) >= 0) return;
    var cur = -1;
    function show(i, focus) {
      if (focus) tabs[i].focus();
      if (i === cur) return;
      var again = cur >= 0;
      cur = i;
      tabs.forEach(function (t, k) { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
      panels.forEach(function (p, k) { p.hidden = k !== i; p.classList.toggle('is-on', k === i); });
      box.classList.toggle('is-2', i === 1);
      if (again) $$('[data-odo]', panels[i]).forEach(function (n) { WX.roll(n, true); });
    }
    bar.setAttribute('role', 'tablist');
    tabs.forEach(function (t, i) {
      t.setAttribute('role', 'tab');
      t.setAttribute('aria-controls', panels[i].id);
      panels[i].setAttribute('role', 'tabpanel');
      panels[i].setAttribute('aria-labelledby', t.id);
      panels[i].tabIndex = 0;
      t.addEventListener('click', function () { show(i, false); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, j = -1;
        if (k === 'ArrowRight' || k === 'ArrowDown') j = (i + 1) % tabs.length;
        else if (k === 'ArrowLeft' || k === 'ArrowUp') j = (i + tabs.length - 1) % tabs.length;
        else if (k === 'Home') j = 0;
        else if (k === 'End') j = tabs.length - 1;
        if (j < 0) return;
        e.preventDefault();
        show(j, true);
      });
    });
    show(0, false);
  });
})();
