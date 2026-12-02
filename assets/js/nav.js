/* Webessy nav (C12): what the glass bar does. Loaded on every page, after core.js.
   The Solar scroll-progress line, hide on scroll down and back on scroll up, one line that slides to the
   page you are on (and to the link you point at), letters that scramble on hover, and the phone menu. */
(function () {
  'use strict';
  var WX = window.WX, nav = document.getElementById('nav');
  if (!WX || !nav) return;
  var root = document.documentElement, RM = WX.RM;
  nav.classList.add('is-fx');

  var hidden = false, menuOpen = false;
  function setHidden(h) {
    if (h === hidden) return;
    if (h) {   // never hide the bar from someone who is tabbing through it, or behind the open menu
      var a = document.activeElement;
      if (menuOpen || (a && nav.contains(a) && a.matches(':focus-visible'))) return;
    }
    hidden = h;
    nav.classList.toggle('is-hidden', h);
  }
  nav.addEventListener('focusin', function () { setHidden(false); });

  /* ------------------------------------------------------------ progress line, hide on scroll down */
  var bar = nav.querySelector('.nav__progress i'), maxY = 1, lastP = -1, lastY = window.scrollY, acc = 0;
  function measure() { maxY = Math.max(1, root.scrollHeight - window.innerHeight); }
  measure();
  window.addEventListener('resize', measure);
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(document.body);
  WX.onFrame(function () {
    var y = window.scrollY, p = WX.clamp(y / maxY, 0, 1);
    if (bar && Math.abs(p - lastP) > 0.0004) { lastP = p; bar.style.transform = 'scaleX(' + p.toFixed(4) + ')'; }
    var dy = y - lastY; lastY = y;
    if (!dy || RM) return;   // with reduced motion the bar never moves away
    acc = (dy > 0) === (acc > 0) ? acc + dy : dy;   // how far we have gone in the same direction
    if (y < 80 || acc < -14) setHidden(false);
    else if (acc > 14 && y > 120) setHidden(true);
  });

  /* ------------------------------------------------------------ the sliding line, and letters that scramble on hover */
  var box = nav.querySelector('.nav__links'), ind = box && box.querySelector('.nav__ind');
  if (box && ind) {
    var links = Array.prototype.slice.call(box.querySelectorAll('a')), current = box.querySelector('a[aria-current="page"]'), at = null;
    var place = function (a, jump) {   // put the line under a (or fade it out); jump = no slide
      at = a;
      if (!a) { ind.classList.remove('is-on'); return; }
      var instant = jump || !ind.classList.contains('is-on');
      if (instant) ind.classList.add('no-slide');
      ind.style.setProperty('--x', a.offsetLeft + 'px');
      ind.style.setProperty('--w', a.offsetWidth);
      if (instant) { void ind.offsetWidth; ind.classList.remove('no-slide'); }
      ind.classList.add('is-on');
    };
    var over = function (a) { place(a); if (!RM) WX.decode(a, 520); };
    if (!RM) links.forEach(function (a) { WX.prepDecode(a, true); });
    links.forEach(function (a) {
      if (WX.fine) a.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') over(a); });
      a.addEventListener('focus', function () { if (a.matches(':focus-visible')) over(a); });
    });
    box.addEventListener('pointerleave', function () { place(current); });
    box.addEventListener('focusout', function (e) { if (!box.contains(e.relatedTarget)) place(current); });
    place(current, true);
    window.addEventListener('resize', function () { if (at) place(at, true); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (at) place(at, true); });
  }

  /* ------------------------------------------------------------ the phone menu */
  var btn = document.getElementById('menuBtn'), menu = document.getElementById('menu'), settle = 0;
  if (btn && menu) {
    var rest = Array.prototype.slice.call(document.querySelectorAll('.skip, main, .foot'));   // switched off while the menu is open
    var setMenu = function (open, focusBtn) {
      if (open === menuOpen) return;
      menuOpen = open;
      clearTimeout(settle);
      menu.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      rest.forEach(function (n) { n.inert = open; });
      if (open) {
        setHidden(false);
        WX.lock();
        settle = setTimeout(function () { menu.classList.add('is-settled'); }, 1400);   // after the links have risen
        var first = menu.querySelector('a');
        if (first) first.focus({ preventScroll: true });
      } else {
        menu.classList.remove('is-settled');
        WX.unlock();
        if (focusBtn) btn.focus({ preventScroll: true });
      }
    };
    btn.addEventListener('click', function () { setMenu(!menuOpen); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menuOpen) setMenu(false, true); });
    menu.addEventListener('click', function (e) {   // a link to a place on this page: the menu steps aside
      var a = e.target.closest && e.target.closest('a');
      if (a && a.getAttribute('href').charAt(0) === '#') setMenu(false);
    });
    var wide = window.matchMedia('(min-width: 981px)');
    var onWide = function () { if (wide.matches) setMenu(false); };
    if (wide.addEventListener) wide.addEventListener('change', onWide); else wide.addListener(onWide);
    window.addEventListener('pageshow', function (e) { if (e.persisted) setMenu(false); });   // back button
  }
})();
