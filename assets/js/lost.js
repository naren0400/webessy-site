/* Webessy 404 (P7): the stars behind "Lost in space". 404 page only, after core.js.
   A few hundred stars drift slowly towards you from a point up and to the right, as if the page were floating
   away; each one twinkles a little and is replaced once it passes. The canvas only draws while it is on screen
   (and the shared clock sleeps in a hidden tab). Reduced motion: the stars are drawn once and stay still.
   No script: plain Space. Star colours are the Cloud and Star tokens. */
(function () {
  'use strict';
  var WX = window.WX, sec = document.querySelector('.lost'), cv = sec && sec.querySelector('.lost__sky');
  if (!WX || !cv || !cv.getContext) return;
  var cs = getComputedStyle(document.documentElement);
  function tone(name, fallback) {   // a colour token as "r,g,b"
    var h = cs.getPropertyValue(name).trim();
    return /^#[0-9a-f]{6}$/i.test(h) ? [1, 3, 5].map(function (k) { return parseInt(h.substr(k, 2), 16); }).join(',') : fallback;
  }
  var CLOUD = tone('--cloud', '238,237,232'), STAR = tone('--star', '184,200,240');
  var ctx = cv.getContext('2d'), dpr = 1, w = 0, h = 0, rand = WX.rand, S = [];
  var near = WX.visible(sec, '0px');

  function star(s, far) {
    s = s || {};
    s.x = rand(-1, 1); s.y = rand(-1, 1); s.z = far ? rand(0.75, 1) : rand(0.08, 1);
    s.t = rand(0, 6.283); s.c = Math.random() < 0.3 ? STAR : CLOUD;
    return s;
  }
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2); w = sec.clientWidth; h = sec.clientHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var n = Math.round(Math.min(340, Math.max(140, w * h / 4200)));
    while (S.length < n) S.push(star());
    S.length = n;
  }
  function draw(dt, T) {
    var cx = w * (w < 760 ? 0.5 : 0.68), cy = h * (w < 760 ? 0.24 : 0.34), f = Math.max(w, h) * 0.42;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < S.length; i++) {
      var s = S[i];
      s.z -= dt * 0.022;
      var x = cx + s.x / s.z * f, y = cy + s.y / s.z * f;
      if (s.z < 0.05 || x < -8 || x > w + 8 || y < -8 || y > h + 8) { star(s, true); continue; }
      var near1 = 1 - s.z, r = 0.35 + near1 * near1 * 1.9;
      var a = Math.min(1, near1 * 1.4 + 0.12) * (0.72 + 0.28 * Math.sin(T * 1.7 + s.t));
      ctx.fillStyle = 'rgba(' + s.c + ',' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
    }
  }

  size();
  if (WX.RM) { draw(0, 0); window.addEventListener('resize', function () { size(); draw(0, 0); }); return; }
  var t = null;
  window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(size, 150); });
  WX.onFrame(function (dt, T) { if (near.on) draw(Math.min(dt, 0.05), T); });
})();
