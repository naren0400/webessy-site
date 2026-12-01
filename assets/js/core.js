/* Webessy core: loaded on every page, after lenis.min.js.
   The one animation clock, smooth scroll, the text splitters, the data-fx text effects and the odometer.
   Other scripts use window.WX. With reduced motion there is no smooth scroll and no splitting:
   the page stays plain. If the head script took "js" away (we were too slow), nothing here runs. */
(function () {
  'use strict';
  var root = document.documentElement;
  if (!root.classList.contains('js')) return;
  root.classList.add('wx');
  var RM = root.classList.contains('rm');

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function el(tag, cls) { var n = document.createElement(tag); if (cls) n.className = cls; return n; }

  /* ------------------------------------------------------------ the one clock */
  // Everything that moves hangs on this. It sleeps while the tab is hidden and when nothing is
  // registered. Loops that belong to one section also check WX.visible(section).on.
  var tasks = [], pending = [], last = 0, T = 0, running = false, dirty = false;
  function onFrame(fn, first) {
    var task = { fn: fn, dead: false };
    pending.push({ task: task, first: !!first });
    wake();
    return function off() { task.dead = true; dirty = true; };
  }
  function wake() {
    if (running || document.hidden) return;
    running = true; last = 0;
    requestAnimationFrame(loop);
  }
  function loop(now) {
    if (pending.length) {
      pending.forEach(function (p) { if (p.first) tasks.unshift(p.task); else tasks.push(p.task); });
      pending.length = 0;
    }
    if (document.hidden || !tasks.length) { running = false; return; }
    requestAnimationFrame(loop);
    if (!last) last = now;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    T += dt;
    for (var i = 0; i < tasks.length; i++) {
      var t = tasks[i]; if (t.dead) continue;
      try { t.fn(dt, T, now); } catch (e) { t.dead = true; dirty = true; if (window.console) console.error(e); }
    }
    if (dirty) { tasks = tasks.filter(function (t) { return !t.dead; }); dirty = false; }
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) wake(); });

  // v.on is true while the element is on screen (or within margin of it, like '200px 0px').
  function visible(node, margin) {
    var v = { on: true };
    if (!('IntersectionObserver' in window)) return v;
    v.on = false;
    new IntersectionObserver(function (es) { v.on = es[es.length - 1].isIntersecting; }, { rootMargin: margin || '0px' }).observe(node);
    return v;
  }

  /* ------------------------------------------------------------ smooth scroll (Lenis) and the page lock */
  var lenis = null;
  if (!RM && window.Lenis) {
    try { lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 1 }); } catch (e) { lenis = null; }
  }
  if (lenis) onFrame(function (dt, t, now) { lenis.raf(now); }, true);

  // target: a number (page y) or an element. opts: duration (seconds), offset (px), immediate.
  function scrollTo(target, opts) {
    opts = opts || {};
    var y = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY;
    y = Math.max(0, y + (opts.offset || 0));
    if (lenis) lenis.scrollTo(y, { duration: opts.duration || 1.6, immediate: !!opts.immediate, force: true });
    else window.scrollTo({ top: y, behavior: (RM || opts.immediate) ? 'auto' : 'smooth' });
  }

  // The page change is a short fade and lift (base.css). The browser may skip it, in a background tab for
  // example. That is fine, so its promises must not log an error when it does.
  function quiet(e) {
    var t = e.viewTransition;
    if (!t) return;
    ['ready', 'finished', 'updateCallbackDone'].forEach(function (k) { if (t[k] && t[k].catch) t[k].catch(function () {}); });
  }
  window.addEventListener('pagereveal', quiet);
  window.addEventListener('pageswap', quiet);

  // Links to a place on the same page glide there (and keep the address and the keyboard focus right).
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || a.classList.contains('skip')) return;
    var id = a.getAttribute('href').slice(1), dest;
    try { id = decodeURIComponent(id); } catch (err) { return; }
    dest = id ? document.getElementById(id) : null;
    if (!dest && id !== 'top') return;
    e.preventDefault();
    var pad = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
    scrollTo(dest || 0, { offset: -pad });
    try { history.pushState(null, '', '#' + id); } catch (err) { /* file or private window */ }
    if (dest) { if (!dest.hasAttribute('tabindex')) dest.setAttribute('tabindex', '-1'); dest.focus({ preventScroll: true }); }
  });

  // lock() holds the page still behind a menu or dialog; the page does not jump when the scrollbar goes.
  var locks = 0;
  function lock() {
    if (locks++) return;
    root.style.setProperty('--sbw', Math.max(0, window.innerWidth - root.clientWidth) + 'px');
    root.classList.add('wx-lock');
    if (lenis) lenis.stop();
  }
  function unlock() {
    if (!locks || --locks) return;
    root.classList.remove('wx-lock');
    root.style.removeProperty('--sbw');
    if (lenis) lenis.start();
  }

  /* ------------------------------------------------------------ splitters (screen readers still get the plain text) */
  function textOf(node) {
    var out = '';
    (function walk(n) {
      Array.prototype.forEach.call(n.childNodes, function (c) {
        if (c.nodeType === 3) out += c.nodeValue;
        else if (c.nodeType === 1) { if (c.nodeName === 'BR') out += ' '; else walk(c); }
      });
    })(node);
    return out.replace(/\s+/g, ' ').trim();
  }

  // Wraps every word (and, with mode 'chars', every letter) in a span. The visible copy is hidden
  // from screen readers and a plain copy is kept for them. Inline elements like .accent are kept: a word
  // is everything between two spaces, so "ads" in a coloured span and the full stop after it stay one word.
  // Do not put links inside text that is split.
  function split(node, mode) {
    if (node.__split) return node.__split;
    var full = textOf(node), vis = el('span'), chars = [], words = [], items = [], word = null;
    vis.setAttribute('aria-hidden', 'true');
    // 1. flatten: pieces of text (with the inline elements they sit in), spaces and line breaks, in order
    (function walk(src, path) {
      Array.prototype.forEach.call(src.childNodes, function (n) {
        if (n.nodeType === 3) {
          n.nodeValue.split(/(\s+)/).forEach(function (part) {
            if (part) items.push(/^\s+$/.test(part) ? { gap: true } : { text: part, path: path });
          });
        } else if (n.nodeType === 1) {
          if (n.nodeName === 'BR') items.push({ br: n }); else walk(n, path.concat(n));
        }
      });
    })(node, []);
    // 2. build: pieces with no space between them share one .wd, each wearing its own copy of its elements
    items.forEach(function (it) {
      if (it.text === undefined) {
        word = null;
        vis.appendChild(it.br ? it.br.cloneNode(false) : document.createTextNode(' '));
        return;
      }
      if (!word) { word = el('span', 'wd'); words.push(word); vis.appendChild(word); }
      var host = word;
      it.path.forEach(function (n) {
        var c = n.cloneNode(false); c.removeAttribute('id'); c.removeAttribute('data-fx');
        host.appendChild(c); host = c;
      });
      if (mode === 'chars') {
        Array.from(it.text).forEach(function (ch) { var s = el('span', 'ch'); s.textContent = ch; host.appendChild(s); chars.push(s); });
      } else { host.appendChild(document.createTextNode(it.text)); }
    });
    node.textContent = '';
    var sr = el('span', 'sr-only'); sr.textContent = full;
    node.appendChild(sr); node.appendChild(vis);
    chars.forEach(function (c, i) { c.style.setProperty('--i', i); });
    words.forEach(function (w, i) { w.style.setProperty('--w', i); });
    return (node.__split = { chars: chars, words: words, vis: vis });
  }

  // Splits plain-text paragraphs into lines (for the line-by-line rise). All of them are measured
  // together, so the page lays out once, not once per paragraph. Run again when the width changes.
  // A paragraph that is not on the page right now (in a hidden panel) is left alone: it cannot be measured.
  function splitLines(nodes) {
    nodes = nodes.filter(function (node) { return node.getClientRects().length; });
    var jobs = nodes.map(function (node) {
      if (node.__orig === undefined) node.__orig = textOf(node);
      var text = node.__orig, vis = el('span'), sr = el('span', 'sr-only');
      vis.setAttribute('aria-hidden', 'true'); sr.textContent = text;
      node.textContent = ''; node.appendChild(sr); node.appendChild(vis);
      var spans = text.split(' ').map(function (w, i, all) {
        var s = el('span', 'wd'); s.textContent = w; vis.appendChild(s);
        if (i < all.length - 1) vis.appendChild(document.createTextNode(' '));
        return s;
      });
      return { vis: vis, spans: spans, lines: [] };
    });
    jobs.forEach(function (j) {
      var top = null, cur = null;
      j.spans.forEach(function (s) {
        var t = s.offsetTop;
        if (top === null || Math.abs(t - top) > 4) { cur = []; j.lines.push(cur); top = t; }
        cur.push(s.textContent);
      });
    });
    jobs.forEach(function (j) {
      j.vis.textContent = '';
      j.lines.forEach(function (l, i) {
        var ln = el('span', 'ln'), inn = el('span', 'ln__in');
        inn.style.setProperty('--i', i); inn.textContent = l.join(' ');
        ln.appendChild(inn); j.vis.appendChild(ln);
      });
    });
  }

  /* ------------------------------------------------------------ decode: labels resolve out of random glyphs */
  var GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+·';
  // stable: keep the label's width while it scrambles (the CSS reads data-t), for links that sit in a row.
  function prepDecode(node, stable) {
    if (node.__dec) return node.__dec;
    var text = textOf(node), sr = el('span', 'sr-only'), vis = el('span'), tn = document.createTextNode(text);
    sr.textContent = text; vis.setAttribute('aria-hidden', 'true'); vis.appendChild(tn);
    node.textContent = ''; node.appendChild(sr); node.appendChild(vis);
    if (stable) node.setAttribute('data-t', text);
    return (node.__dec = { text: text, tn: tn, off: null });
  }
  function decode(node, dur) {
    var d = prepDecode(node);
    if (RM) return;
    if (d.off) d.off();
    var L = d.text.length, t0 = 0;
    dur = dur || (650 + L * 16);
    d.off = onFrame(function (dt, t, now) {
      if (!t0) t0 = now;
      var k = (now - t0) / dur, out = '';
      for (var i = 0; i < L; i++) {
        var ch = d.text[i], at = (i / L) * 0.75;
        if (!/[A-Za-z0-9]/.test(ch) || k >= at + 0.25) out += ch;
        else if (k >= at) out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
        else out += ch === ' ' ? ' ' : '·';
      }
      d.tn.nodeValue = k >= 1 ? d.text : out;
      if (k >= 1) { d.off(); d.off = null; }
    });
  }

  /* ------------------------------------------------------------ odometer: prices roll up digit by digit */
  // <span class="odo" data-odo>₹9,999</span>: every digit becomes a reel of 0 to 9 that rolls to its number when
  // the price comes into view, or when roll() is called (a toggle showing it again: from0 starts from 0 again).
  // Screen readers get the plain price. Nothing is split with reduced motion.
  function odo(node) {
    if (node.__odo) return node.__odo;
    var text = textOf(node), sr = el('span', 'sr-only'), vis = el('span', 'odo__v'), reels = [];
    sr.textContent = text; vis.setAttribute('aria-hidden', 'true');
    Array.from(text).forEach(function (ch) {
      if (ch < '0' || ch > '9') { vis.appendChild(document.createTextNode(ch)); return; }
      var reel = el('span', 'reel'), inn = el('span', 'reel__in');
      for (var d = 0; d < 10; d++) { var s = el('span'); s.textContent = d; inn.appendChild(s); }
      inn.style.setProperty('--d', (reels.length * 0.08).toFixed(2) + 's');
      inn.__to = +ch; reel.appendChild(inn); vis.appendChild(reel); reels.push(inn);
    });
    node.textContent = ''; node.appendChild(sr); node.appendChild(vis);
    return (node.__odo = { reels: reels });
  }
  function roll(node, from0) {
    if (RM) return;
    var o = odo(node);
    if (from0) {
      node.classList.add('odo-snap');
      o.reels.forEach(function (r) { r.style.transform = 'none'; });
      void node.offsetWidth;   // the reels are at 0 now, so the roll below is animated
      node.classList.remove('odo-snap');
    }
    o.reels.forEach(function (r) { r.style.transform = 'translateY(' + (-r.__to) + 'em)'; });
  }

  /* ------------------------------------------------------------ embers on buttons marked data-embers (mouse devices) */
  var fine = !!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches);
  if (fine && !RM) {
    $$('[data-embers]').forEach(function (btn) {
      var wrap = el('span', 'embers');
      wrap.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < 9; i++) {
        var e = el('i', 'ember');
        e.style.cssText = '--x:' + Math.round(rand(10, 90)) + '%;--dx:' + Math.round(rand(-18, 18)) + 'px;--s:' +
          rand(2, 4).toFixed(1) + 'px;--t:' + rand(1.1, 1.9).toFixed(2) + 's;--d:' + (i * 0.17).toFixed(2) + 's';
        wrap.appendChild(e);
      }
      btn.appendChild(wrap);
    });
  }

  /* ------------------------------------------------------------ the public part (set before anything below can fail) */
  window.WX = {
    RM: RM, fine: fine, lenis: lenis, state: {},
    clamp: clamp, smooth: smooth, rand: rand, lerp: lerp,
    onFrame: onFrame, visible: visible,
    scrollTo: scrollTo, lock: lock, unlock: unlock,
    split: split, splitLines: splitLines, prepDecode: prepDecode, decode: decode, reveal: reveal, odo: odo, roll: roll
  };

  /* ------------------------------------------------------------ data-fx text effects */
  // title: letters rise in word masks · lines: a paragraph rises line by line · decode: a label resolves
  // out of glyphs · read: words light up as you scroll · rise: the block fades up · ignite: letters flicker alight.
  // Each is prepared as soon as the script runs (so there is no flash of plain text), then plays once when it
  // scrolls into view. It gets .is-in and fires a "wx:in" event on itself. Nothing here runs with reduced motion.
  var VH = window.innerHeight;
  var reads = [], lineBoxes = [], lineEls = [];

  function reveal(node) {
    if (node.classList.contains('is-in')) return;
    node.classList.add('is-in');
    if (node.getAttribute('data-fx') === 'decode') decode(node);
    node.dispatchEvent(new CustomEvent('wx:in'));
  }
  var revealIO = (!RM && 'IntersectionObserver' in window) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { revealIO.unobserve(e.target); reveal(e.target); } });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.01 }) : null;

  function ready(node) {
    node.classList.add('fx-ready');
    if (revealIO) revealIO.observe(node); else reveal(node);
  }

  function plain(node) { return !node.querySelector(':not(br)'); }   // text only, no links or other elements inside

  function prep(node) {
    var type = node.getAttribute('data-fx');
    try {
      if (type === 'title') split(node, 'chars');
      else if (type === 'ignite') split(node, 'chars').chars.forEach(function (c) { c.style.setProperty('--d', rand(0, 0.7).toFixed(2) + 's'); });
      else if (type === 'read') reads.push({ node: node, words: split(node, 'words').words, lit: 0, y: -1, vh: 0, v: visible(node, '100px 0px') });
      else if (type === 'decode') prepDecode(node);
      else if (type === 'lines') {
        // Its paragraphs (or itself) are cut into lines once the fonts are in. A paragraph with a link in it just appears.
        var ps = $$('p', node); if (!ps.length) ps = [node];
        ps.forEach(function (p) { if (plain(p)) lineEls.push(p); });
        lineBoxes.push(node);
        return;
      }
    } catch (err) { if (window.console) console.error(err); }
    ready(node);
  }

  var linesDone = false;
  function runLines() {   // first call: split everything, then let the blocks play; later calls: split again for the new width or font
    if (lineEls.length) { try { splitLines(lineEls); } catch (err) { if (window.console) console.error(err); } }
    if (!linesDone) { linesDone = true; lineBoxes.forEach(ready); }
  }

  function startFx() {
    if (RM) {
      var shown = $$('[data-fx]');
      shown.forEach(function (node) { node.classList.add('fx-ready', 'is-in'); });
      requestAnimationFrame(function () { shown.forEach(function (node) { node.dispatchEvent(new CustomEvent('wx:in')); }); });
      return;
    }
    $$('[data-fx]').forEach(prep);
    if (lineBoxes.length) {
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!linesDone) runLines(); }); else runLines();
      setTimeout(function () { if (!linesDone) runLines(); }, 1500);
      if (document.fonts && document.fonts.addEventListener) {
        document.fonts.addEventListener('loadingdone', function () { if (linesDone) runLines(); });
      }
      var lw = window.innerWidth, lt = null;
      window.addEventListener('resize', function () {
        if (window.innerWidth === lw) return;
        lw = window.innerWidth; clearTimeout(lt); lt = setTimeout(function () { if (linesDone) runLines(); }, 200);
      });
    }
  }
  try { startFx(); } catch (err) {
    if (window.console) console.error(err);
    $$('[data-fx]').forEach(function (node) { node.classList.add('fx-ready'); });   // never leave text hidden
  }

  // read: light up words in step with the scroll, only while the statement is near the screen
  window.addEventListener('resize', function () { VH = window.innerHeight; });
  if (reads.length) {
    onFrame(function () {
      var y = window.scrollY;
      reads.forEach(function (r) {
        if (!r.v.on) { r.y = -1; return; }
        if (r.y === y && r.vh === VH) return;
        r.y = y; r.vh = VH;
        var b = r.node.getBoundingClientRect();
        var p = clamp((VH * 0.84 - b.top) / (b.height + VH * 0.32), 0, 1), n = Math.round(p * (r.words.length + 2));
        if (n === r.lit) return;
        for (var i = Math.min(n, r.lit); i < Math.max(n, r.lit) && i < r.words.length; i++) r.words[i].classList.toggle('lit', i < n);
        r.lit = n;
      });
    });
  }

  // odometers: ready at once, rolling when they come into view (a price in a hidden panel rolls when shown)
  var odos = RM ? [] : $$('[data-odo]');
  if (odos.length) {
    try {
      odos.forEach(odo);
      var odoIO = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { odoIO.unobserve(e.target); roll(e.target); } });
      }, { rootMargin: '0px 0px -8% 0px' }) : null;
      odos.forEach(function (n) { if (odoIO) odoIO.observe(n); else roll(n); });
    } catch (err) { if (window.console) console.error(err); }
  }

  window.dispatchEvent(new Event('wx:ready'));
})();
