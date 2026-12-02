/* Webessy work (P7): the Yauvana case study. Work page only, after core.js.
   - The still under the title comes up to meet you: it grows from 90% to full size and brightens as it rises into
     view (transform and opacity only).
   - "What was built" is a film viewer. On screens at least 900 wide and 600 tall the five views share one frame
     that stays in the middle of the screen (.is-viewer, work.css) while the notes scroll past beside it; the view
     whose note crosses the middle of the screen is shown (.is-on). Note 1 is the scroll sequence itself: its three
     frames take turns as you scroll through it. Smaller screens: each view sits above its note, and the sequence's
     frames take turns as it travels up the screen.
   Nothing snaps and nothing takes the scroll over. Reduced motion or no script: everything is still (work.css). */
(function () {
  'use strict';
  var WX = window.WX;
  if (!WX || WX.RM) return;
  var clamp = WX.clamp;
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }

  /* ------------------------------------------------------------ the still */
  var still = $('.wk-still');
  if (still) {
    var sv = WX.visible(still, '120px 0px'), lastP = -1;
    WX.onFrame(function () {
      if (!sv.on) return;
      var H = window.innerHeight, p = WX.smooth(H, H * 0.25, still.getBoundingClientRect().top);
      p = Math.round(p * 1000) / 1000;
      if (p === lastP) return;
      lastP = p;
      still.style.transform = 'scale(' + (0.9 + 0.1 * p).toFixed(4) + ')';
      still.style.opacity = (0.4 + 0.6 * p).toFixed(3);
    });
  }

  /* ------------------------------------------------------------ the viewer */
  var box = document.getElementById('built');
  if (!box) return;
  var views = $$('.view', box), parts = $$('.part', box);
  var seqView = $('.view--seq', box), frames = $$('.view--seq .view__img', box), ticks = $$('.view__ticks i', box);
  var big = window.matchMedia('(min-width: 900px) and (min-height: 600px)');
  var near = WX.visible(box, '200px 0px'), mode = '', cur = -2, curF = -1;

  function show(i) {
    cur = i;
    views.forEach(function (v, k) { v.classList.toggle('is-on', k === i); });
    parts.forEach(function (p, k) { p.classList.toggle('is-on', k === i); });
  }
  function frame(f) {
    curF = f;
    frames.forEach(function (img, k) { img.classList.toggle('is-on', k === f); });
    ticks.forEach(function (t, k) { t.classList.toggle('is-on', k === f); });
  }
  // The frame sits in the middle of the screen, never under the nav, and each note holds with its middle level
  // with the middle of the picture (--pt).
  function place() {
    var nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 64;
    var vt = Math.max(nav + 16, Math.round((window.innerHeight - views[0].offsetHeight) / 2));
    var pic = $('.view__pic', views[0]);
    var mid = vt + pic.getBoundingClientRect().top - views[0].getBoundingClientRect().top + pic.offsetHeight / 2;
    box.style.setProperty('--vt', vt + 'px');
    parts.forEach(function (p) {
      var inner = $('.part__in', p);
      if (inner) p.style.setProperty('--pt', Math.max(nav + 16, Math.round(mid - inner.offsetHeight / 2)) + 'px');
    });
  }
  function setMode() {
    var m = big.matches ? 'viewer' : 'flow';
    if (m !== mode) {
      mode = m;
      box.classList.toggle('is-viewer', m === 'viewer');
      if (m === 'flow') { views.forEach(function (v) { v.classList.remove('is-on'); }); parts.forEach(function (p) { p.classList.remove('is-on'); }); }
      cur = -2;
    }
    if (m === 'viewer') place();
  }

  function tick() {
    if (!near.on) return;
    var H = window.innerHeight, mid = H / 2, f;
    if (mode === 'viewer') {
      var i = 0;
      for (var k = 1; k < parts.length; k++) if (parts[k].getBoundingClientRect().top <= mid) i = k;
      if (i !== cur) show(i);
      var r = parts[0].getBoundingClientRect();
      f = Math.floor((mid - r.top) / r.height * frames.length);
    } else {
      var v = seqView.getBoundingClientRect();
      f = Math.floor((H * 0.9 - v.top) / (H * 0.6) * frames.length);
    }
    f = clamp(f, 0, frames.length - 1);
    if (f !== curF) frame(f);
  }

  setMode();
  WX.onFrame(tick);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (mode === 'viewer') place(); });
  var t = null;
  window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(setMode, 120); });
  if (big.addEventListener) big.addEventListener('change', setMode);
})();
