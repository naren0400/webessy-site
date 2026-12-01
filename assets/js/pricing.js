/* Webessy pricing (P5): the toggle between the two plan sets, and their levels (C10). Pricing page only, after core.js.
   - The toggle ("Website · one-time" / "Social media · per month") is a pair of tabs with a sliding Solar pill; the
     arrow keys move between the two. The address picks the set: /pricing/#websites or /pricing/#social (the Services
     page links there). Choosing a set writes it into the address, so the page can be shared open at that set.
   - Big screens (900×600 or more, motion allowed, everything fits): the levels are pinned (.is-pinned). The plans
     rise from the horizon like monoliths when the stage arrives (.is-up); then, as the page scrolls, a spotlight
     moves from plan to plan, and the lit plan (.is-lit) shows its best-for line under the horizon and rolls its
     price. The page scrolls normally the whole time: nothing snaps and nothing takes the scroll over.
   - Phones and narrow windows: a swipe row of cards that snap (CSS). The count under the row follows the cards,
     and a card's price rolls again each time you come back to it.
   - The comparison table: its rows draw in one by one as they come up the screen.
   Reduced motion: nothing is pinned, nothing rises or rolls; the toggle still works. No script: both sets show. */
(function () {
  'use strict';
  var WX = window.WX, sec = document.getElementById('plans');
  if (!WX || !sec) return;
  var RM = WX.RM, clamp = WX.clamp, smooth = WX.smooth, root = document.documentElement;
  var IO = 'IntersectionObserver' in window;
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function two(n) { return (n < 10 ? '0' : '') + n; }

  var bar = $('.ptab', sec), tabs = bar ? $$('[data-set]', bar) : [];
  var sets = tabs.map(function (t) { return document.getElementById(t.getAttribute('data-set')); });
  if (tabs.length !== 2 || sets.indexOf(null) >= 0) { giveUp(); return; }
  var ids = sets.map(function (s) { return s.id; });
  function giveUp() {   // something is missing: show both sets, as without script
    sec.classList.add('is-ready');
    sets.forEach(function (s) { if (s) s.hidden = false; });
    var tog = $('.pr__tog', sec); if (tog) tog.hidden = true;
  }

  /* ------------------------------------------------------------ each set's levels */
  var runs = sets.map(function (set) {
    var all = $$('.lv__it', set), items = all.filter(function (li) { return !li.classList.contains('lv__it--more'); });
    return {
      set: set, run: $('.lv-run', set), stage: $('.lv-stage', set), list: $('.lv', set), spot: $('.lv-spot', set),
      all: all, items: items, n: items.length,
      prices: items.map(function (li) { return $('[data-odo]', li); }),
      hudN: $('.lv-hud__n', set), hudBar: $('.lv-hud__bar i', set), swN: $('.lv-swipe b', set), swBar: $('.lv-swipe__bar i', set),
      pinned: false, swipe: false, up: false, s: 0, lit: -1, xs: [], x: null, fill: null, card: -1, near: -1
    };
  });
  if (runs.some(function (R) { return !R.run || !R.list || !R.n; })) { giveUp(); return; }

  // Pinned only if every plan's words fit its monolith (with a column wide enough to read), and every best-for
  // line fits the room under the horizon.
  function fits(R) {
    if (R.items[0].offsetWidth < 150) return false;
    var bottom = R.stage.getBoundingClientRect().bottom - 8;
    for (var i = 0; i < R.all.length; i++) {
      var li = R.all[i], head = $('.lv__head', li), best = $('.lv__best', li);
      if (head.offsetHeight > li.offsetHeight - 6 || head.scrollWidth > head.clientWidth + 1) return false;
      if (best && best.getBoundingClientRect().bottom - 10 > bottom) return false;   // (10: it waits 10px low)
    }
    return true;
  }
  function setMode(R) {
    if (R.set.hidden) return;
    var W = window.innerWidth, H = window.innerHeight, want = !RM && W >= 900 && H >= 600;
    R.run.classList.toggle('is-pinned', want);
    if (want && !fits(R)) { want = false; R.run.classList.remove('is-pinned'); }
    R.pinned = want;
    R.swipe = W < 900;
    if (R.swipe) R.list.tabIndex = 0; else R.list.removeAttribute('tabindex');   // a swipe row can be scrolled with the keys
    R.x = null; R.fill = null;
    if (want) {
      R.xs = R.items.map(function (li) { return li.offsetLeft; });
      if (R.lit < 0) light(R, 0, true);
      var r = R.stage.getBoundingClientRect();
      if (r.top < H * 0.75 && r.bottom > H * 0.25) rise(R);
    }
    if (R.swipe) { R.card = -1; swiped(R); }
  }

  /* ------------------------------------------------------------ pinned: rise, the spotlight, the lit plan */
  function rise(R) {
    if (R.up || !R.pinned) return;
    R.up = true;
    R.run.classList.add('is-up');
    R.prices.forEach(function (p, i) {
      if (p) setTimeout(function () { if (R.up) WX.roll(p, true); }, 520 + i * 110);   // as its words appear
    });
  }
  function sink(R) {   // back under the horizon at once (its set was put away), so it rises again next time
    if (!R.up) return;
    R.up = false;
    R.run.classList.add('no-tr');
    R.run.classList.remove('is-up');
    void R.run.offsetWidth;
    R.run.classList.remove('no-tr');
  }
  function light(R, i, quiet) {
    var was = R.lit;
    R.lit = i;
    R.items.forEach(function (li, k) { li.classList.toggle('is-lit', k === i); });
    if (R.hudN) R.hudN.textContent = two(i + 1);
    if (!quiet && was >= 0 && R.up && R.prices[i]) WX.roll(R.prices[i], true);
  }
  if (IO) {
    var upIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) runs.forEach(function (R) { if (R.stage === e.target) rise(R); });
      });
    }, { threshold: 0.25 });
    runs.forEach(function (R) { upIO.observe(R.stage); });
  }
  var near = runs.map(function (R) { return WX.visible(R.run, '100px 0px'); });
  WX.onFrame(function (dt) {
    var H = window.innerHeight;
    runs.forEach(function (R, k) {
      if (!R.pinned || R.set.hidden || !near[k].on) return;
      if (!IO && !R.up) rise(R);
      // where the reader is in the run: a short wait on LEVEL 01, the levels, a short wait on the top one.
      // Between two levels the light glides; on a level it rests.
      var r = R.run.getBoundingClientRect(), p = clamp(-r.top / Math.max(1, r.height - H), 0, 1);
      var to = 0;
      if (R.n > 1) {
        var u = clamp((p - 0.05) / 0.85, 0, 1) * (R.n - 1), j = Math.min(R.n - 2, Math.floor(u));
        to = j + smooth(0.25, 0.75, u - j);
      }
      R.s += (to - R.s) * Math.min(1, dt * 9);
      if (Math.abs(to - R.s) < 0.0005) R.s = to;
      var a = Math.floor(R.s), b = Math.min(R.n - 1, a + 1), x = R.xs[a] + (R.xs[b] - R.xs[a]) * (R.s - a);
      if (R.x === null || Math.abs(x - R.x) > 0.05) { R.x = x; R.spot.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)'; }
      var f = (R.s + 1) / R.n;
      if (R.fill === null || Math.abs(f - R.fill) > 0.0005) { R.fill = f; if (R.hudBar) R.hudBar.style.transform = 'scaleX(' + f.toFixed(4) + ')'; }
      var lit = Math.round(R.s);
      if (lit !== R.lit) light(R, lit);
    });
  });

  /* ------------------------------------------------------------ phones: the swipe row */
  function swiped(R) {
    if (!R.swipe) return;
    var L = R.list, max = L.scrollWidth - L.clientWidth, f = max > 1 ? clamp(L.scrollLeft / max, 0, 1) : 0;
    if (R.swBar) R.swBar.style.transform = 'translateX(' + (f * (R.all.length - 1) * 100).toFixed(1) + '%)';
    var lr = L.getBoundingClientRect(), mid = lr.left + lr.width * 0.4, best = 0, bd = Infinity;
    R.all.forEach(function (li, i) {
      var b = li.getBoundingClientRect(), d = Math.abs(b.left + b.width / 2 - mid);
      if (d < bd) { bd = d; best = i; }
    });
    var i = Math.min(best, R.n - 1);
    if (i !== R.card) { R.card = i; if (R.swN) R.swN.textContent = two(i + 1); }
    if (best !== R.near) {
      R.near = best;
      var li = R.all[best], p = R.prices[best];
      if (li.__seen && p && !RM) WX.roll(p, true);   // the first time, core.js rolls it as it comes in
      li.__seen = true;
    }
  }
  runs.forEach(function (R) {
    var ticking = false;
    R.list.addEventListener('scroll', function () {
      if (ticking || !R.swipe) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; swiped(R); });
    }, { passive: true });
  });

  /* ------------------------------------------------------------ the table: rows draw in one by one */
  var table = $('.cmp__t', sec), rows = table ? $$('.cmp__r', table) : [];
  if (rows.length && !RM && IO) {
    table.classList.add('cmp-fx');
    var rowIO = new IntersectionObserver(function (es) {
      var k = 0;
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        rowIO.unobserve(e.target);
        e.target.style.setProperty('--d', (k++ * 0.08).toFixed(2) + 's');   // rows that arrive together still take turns
        e.target.classList.add('is-in');
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    rows.forEach(function (r) { rowIO.observe(r); });
  }

  /* ------------------------------------------------------------ the toggle */
  var cur = -1;
  function clearance() {   // how far below the top of the screen a set's start sits, clear of the nav and the toggle
    return (parseFloat(getComputedStyle(root).getPropertyValue('--nav-h')) || 64) + 22 + bar.offsetHeight + 24;
  }
  function show(i, how) {   // how: 'key' or 'click' (the reader chose it), nothing (the start, the address)
    if (how === 'key') tabs[i].focus();
    if (i === cur) return;
    var first = cur < 0;
    cur = i;
    tabs.forEach(function (t, k) { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    sets.forEach(function (s, k) { s.hidden = k !== i; });
    bar.classList.toggle('is-2', i === 1);
    sec.classList.add('is-ready');
    sink(runs[1 - i]);
    var R = runs[i];
    setMode(R);   // it can be measured now that it is on the page
    if (first) return;
    if (how) { try { history.replaceState(null, '', '#' + ids[i]); } catch (err) { /* file or private window */ } }
    if (sets[i].getBoundingClientRect().top < 0) WX.scrollTo(sets[i], { immediate: true, offset: -clearance() });   // start the new set at its top
    var W = window.innerWidth, H = window.innerHeight;
    $$('[data-odo]', sets[i]).forEach(function (node) {   // prices on screen roll again (pinned levels roll as they rise)
      if (R.pinned && R.run.contains(node)) return;
      var b = node.getBoundingClientRect();
      if (b.width && b.bottom > 0 && b.top < H && b.right > 0 && b.left < W) WX.roll(node, true);
    });
  }
  bar.setAttribute('role', 'tablist');
  tabs.forEach(function (t, i) {
    t.setAttribute('role', 'tab');
    t.setAttribute('aria-controls', ids[i]);
    sets[i].setAttribute('role', 'tabpanel');
    sets[i].setAttribute('aria-labelledby', t.id);
    sets[i].tabIndex = 0;
    t.addEventListener('click', function () { show(i, 'click'); });
    t.addEventListener('keydown', function (e) {
      var k = e.key, j = -1;
      if (k === 'ArrowRight' || k === 'ArrowDown') j = (i + 1) % tabs.length;
      else if (k === 'ArrowLeft' || k === 'ArrowUp') j = (i + tabs.length - 1) % tabs.length;
      else if (k === 'Home') j = 0;
      else if (k === 'End') j = tabs.length - 1;
      if (j < 0) return;
      e.preventDefault();
      show(j, 'key');
    });
  });

  /* ------------------------------------------------------------ the address: #websites or #social */
  function fromHash() { var h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch (err) { /* bad address */ } return ids.indexOf(h); }
  function toSets() {   // the toggle at the top of the screen, under the nav
    WX.scrollTo(sec, { immediate: true, offset: -(parseFloat(getComputedStyle(root).scrollPaddingTop) || 0) });
  }
  var hi = fromHash();
  try { show(hi >= 0 ? hi : 0); } catch (err) { if (window.console) console.error(err); giveUp(); return; }
  if (hi >= 0) {
    toSets();
    window.addEventListener('load', function () { if (fromHash() === hi) toSets(); });
  }
  window.addEventListener('hashchange', function () { var j = fromHash(); if (j >= 0) { show(j); toSets(); } });

  /* ------------------------------------------------------------ when the window or the fonts change */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { runs.forEach(setMode); });
  var W0 = window.innerWidth, H0 = window.innerHeight, rt = null;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      var W = window.innerWidth, H = window.innerHeight;
      if (W === W0 && Math.abs(H - H0) < 80 && !runs.some(function (R) { return R.pinned; })) return;   // a phone's bar
      W0 = W; H0 = H;
      runs.forEach(setMode);
    }, 200);
  });
})();
