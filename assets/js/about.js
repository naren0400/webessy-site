/* Webessy about (P6): the crew as a film (C11). About page only, after core.js.
   - Motion allowed and every title card fits the screen: the crew is pinned (.is-pinned). One stage, as tall as the
     screen, holds still while the page scrolls through a run made long enough for the whole film:
     1. The title cards. Each founder's card takes its turn (.is-on; the cards before it are .is-past), one card for
        every third of a screen scrolled. It comes into focus with a small upward move, a band of light crosses the
        name and a glint runs along the line under it (about.css).
     2. The end credits. They roll up the screen in step with the scroll (a pixel for a pixel). Each credit comes
        into focus as it rises past the lower part of the screen, until "Starring: Your business" stands in the
        middle. It holds there for a while (.is-lit: the light crosses it, a low sun glows behind it).
     The page scrolls normally the whole time: nothing snaps, nothing takes the scroll over, and nothing slides
     sideways (C9: only opacity, blur and a small upward move).
   - A screen too short for the cards (a phone on its side): the cards and the credits are blocks, one under the
     other, each coming into focus as it comes up the screen (.is-flow).
   Reduced motion, or no script: plain blocks, nothing moves (about.css). */
(function () {
  'use strict';
  var WX = window.WX, sec = document.getElementById('crew');
  if (!WX || !sec || WX.RM) return;
  var clamp = WX.clamp, root = document.documentElement;
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function two(n) { return (n < 10 ? '0' : '') + n; }

  var run = $('.crew__run', sec), stage = $('.crew__stage', sec), box = $('.cards', sec), cards = $$('.card', sec);
  var list = $('.roll__list', sec), items = $$('.roll__it', sec), star = $('.roll__it--star', sec);
  var head = $('.crew__h', sec), hudN = $('.crew__n b', sec), bar = $('.crew__bar i', sec);
  if (!run || !stage || !box || !cards.length || !list || !star) return;

  var N = cards.length;
  var DWELL = 0.33;  // screens of scroll for each title card (0.8 until 2 Dec 2026: the film was ~8 screens, now ~5)
  var HOLD = 0.45;   // screens of scroll that "Starring: Your business" stands still in the middle
  var LINE = 0.86;   // a credit comes into focus when it rises above this part of the screen
  var mode = '', H = 0, A = 0, B = 0, span = 1, y0 = 0, y1 = 0, mids = [];
  var cur = -2, lastY = null, lastF = null, lit = false, named = false, io = null;
  var near = WX.visible(run, '150px 0px');

  // Pinned only if every card's words fit between the nav and the HUD, and no name is wider than the screen.
  function fits() {
    var room = box.clientHeight, wide = box.clientWidth;
    if (room < 260) return false;
    for (var i = 0; i < N; i++) {
      var kids = cards[i].children, top = Infinity, bot = -Infinity;
      for (var k = 0; k < kids.length; k++) {
        var c = kids[k];
        if (c.offsetWidth > wide + 1 || c.scrollWidth > c.clientWidth + 1) return false;
        top = Math.min(top, c.offsetTop); bot = Math.max(bot, c.offsetTop + c.offsetHeight);
      }
      if (bot - top > room - 8) return false;
    }
    return true;
  }

  function layout() {
    sec.classList.remove('is-flow');
    sec.classList.add('is-pinned');
    if (!fits()) { flow(); return; }
    mode = 'pin';
    if (io) { io.disconnect(); io = null; }
    H = stage.offsetHeight;
    A = N * DWELL * H;
    y0 = Math.round(H * 1.02);   // the credits wait just under the stage
    mids = items.map(function (it) { return it.offsetTop + it.offsetHeight / 2; });
    y1 = Math.round(H / 2 - (star.offsetTop + star.offsetHeight / 2));   // "Starring: Your business" in the middle
    B = Math.max(0, y0 - y1);
    var total = Math.round(H + A + B + HOLD * H);
    run.style.height = total + 'px';
    span = Math.max(1, total - H);
    cur = -2; lastY = null; lastF = null;
    items.forEach(function (it) { it.__on = undefined; });
    tick();
  }

  function flow() {
    mode = 'flow';
    sec.classList.remove('is-pinned');
    sec.classList.add('is-flow');
    run.style.height = ''; list.style.transform = '';
    stage.classList.remove('is-roll');
    cards.forEach(function (c) { c.classList.remove('is-on', 'is-past'); });
    star.classList.remove('is-lit'); lit = false;
    var all = cards.concat(items);
    if (!('IntersectionObserver' in window)) { all.forEach(function (n) { n.classList.add('is-in'); }); return; }
    if (!io) io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px' });
    all.forEach(function (n) { if (!n.classList.contains('is-in')) io.observe(n); });
  }

  function show(i) {
    cur = i;
    for (var k = 0; k < N; k++) {
      cards[k].classList.toggle('is-on', k === i);
      cards[k].classList.toggle('is-past', k < i);
    }
    stage.classList.toggle('is-roll', i >= N);
    if (hudN && i >= 0 && i < N) hudN.textContent = two(i + 1);
    if (i >= 0 && !named && head) { named = true; WX.decode(head); }
  }

  function tick() {
    if (mode !== 'pin' || !near.on) return;
    var d = -run.getBoundingClientRect().top;
    // the cards: the first comes up with the stage, then one for every DWELL screens; after the last, the credits
    var i = d < -H * 0.5 ? -1 : d < A ? clamp(Math.floor(Math.max(0, d) / (DWELL * H)), 0, N - 1) : N;
    if (i !== cur) show(i);
    var y = d <= A ? y0 : Math.max(y1, Math.round((y0 - (d - A)) * 10) / 10);
    if (y !== lastY) {
      lastY = y;
      list.style.transform = 'translate3d(0,' + y + 'px,0)';
      for (var k = 0; k < items.length; k++) {
        var on = y + mids[k] < H * LINE;
        if (on !== items[k].__on) { items[k].__on = on; items[k].classList.toggle('is-in', on); }
      }
    }
    var end = A + B;
    if (!lit && d >= end - 2) { lit = true; star.classList.add('is-lit'); }
    else if (lit && d < end - H * 0.3) { lit = false; star.classList.remove('is-lit'); }
    var f = clamp(d / span, 0, 1);
    if (bar && (lastF === null || Math.abs(f - lastF) > 0.0008)) { lastF = f; bar.style.transform = 'scaleX(' + f.toFixed(4) + ')'; }
  }

  layout();
  WX.onFrame(tick);

  // Lay out again when the fonts are in (the names' sizes) and when the window really changes size. A phone's
  // toolbar sliding in and out changes neither the width nor the small screen height (svh), so it is ignored.
  var lw = window.innerWidth, lh = root.clientHeight, t = null;
  function again() { clearTimeout(t); t = setTimeout(layout, 120); }
  if (document.fonts) {
    if (document.fonts.ready) document.fonts.ready.then(again);
    if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', again);
  }
  window.addEventListener('resize', function () {
    var w = window.innerWidth, h = root.clientHeight;
    if (w === lw && h === lh) return;
    lw = w; lh = h; again();
  });
})();
