/* Shared helpers: one animation clock, text splitting that screen readers still read normally. */
window.WX = (function () {
  'use strict';
  var root = document.documentElement;
  var RM = root.classList.contains('rm');
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function rand(a, b) { return a + Math.random() * (b - a); }

  // one clock for everything that moves
  var tasks = [], last = 0, T = 0, running = false;
  function onFrame(fn, first) { if (first) tasks.unshift(fn); else tasks.push(fn); if (!running) { running = true; requestAnimationFrame(loop); } }
  function loop(now) {
    requestAnimationFrame(loop);
    if (!last) last = now;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (document.hidden) return;
    T += dt;
    for (var i = 0; i < tasks.length; i++) {
      try { tasks[i](dt, T, now); } catch (e) { if (window.console) console.error(e); tasks.splice(i--, 1); }
    }
  }

  // Wraps every character (or word) in a span. The visible copy is hidden from screen readers,
  // and a plain copy of the text is kept for them. Inline elements (like .accent) are kept.
  function split(el, mode) {
    if (el.__split) return el.__split;
    var full = el.textContent.replace(/\s+/g, ' ').trim();
    var vis = document.createElement('span');
    vis.setAttribute('aria-hidden', 'true');
    var chars = [], words = [];
    (function walk(src, dst) {
      Array.prototype.forEach.call(src.childNodes, function (n) {
        if (n.nodeType === 3) {
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { dst.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'wd'; words.push(w);
            if (mode === 'chars') {
              Array.from(part).forEach(function (c) { var s = document.createElement('span'); s.className = 'ch'; s.textContent = c; w.appendChild(s); chars.push(s); });
            } else { w.textContent = part; }
            dst.appendChild(w);
          });
        } else if (n.nodeType === 1) {
          var copy = n.cloneNode(false); copy.removeAttribute('id'); walk(n, copy); dst.appendChild(copy);
        }
      });
    })(el, vis);
    el.textContent = '';
    var sr = document.createElement('span'); sr.className = 'sr-only'; sr.textContent = full;
    el.appendChild(sr); el.appendChild(vis);
    chars.forEach(function (c, i) { c.style.setProperty('--i', i); });
    words.forEach(function (w, i) { w.style.setProperty('--w', i); });
    el.__split = { chars: chars, words: words, vis: vis };
    return el.__split;
  }

  // Paragraph split into lines (for the line-by-line rise). Runs again when the width changes.
  function splitLines(el) {
    if (el.__orig === undefined) el.__orig = el.textContent.replace(/\s+/g, ' ').trim();
    var full = el.__orig, words = full.split(' ');
    el.textContent = '';
    var sr = document.createElement('span'); sr.className = 'sr-only'; sr.textContent = full;
    var vis = document.createElement('span'); vis.setAttribute('aria-hidden', 'true');
    el.appendChild(sr); el.appendChild(vis);
    var spans = words.map(function (w, i) {
      var s = document.createElement('span'); s.className = 'wd'; s.textContent = w; vis.appendChild(s);
      if (i < words.length - 1) vis.appendChild(document.createTextNode(' '));
      return s;
    });
    var lines = [], top = null, cur = null;
    spans.forEach(function (s) { var t = s.offsetTop; if (top === null || Math.abs(t - top) > 4) { cur = []; lines.push(cur); top = t; } cur.push(s.textContent); });
    vis.textContent = '';
    lines.forEach(function (l, i) {
      var ln = document.createElement('span'); ln.className = 'ln';
      var inn = document.createElement('span'); inn.className = 'ln__in'; inn.style.setProperty('--i', i); inn.textContent = l.join(' ');
      ln.appendChild(inn); vis.appendChild(ln);
    });
  }

  return { RM: RM, clamp: clamp, smooth: smooth, rand: rand, onFrame: onFrame, split: split, splitLines: splitLines,
    fine: window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches, state: {} };
})();
