// In-page audit library. Injected before every page load; the runner calls window.__A.*
(function () {
  'use strict';
  if (window.__A) return;
  const A = window.__A = { rec: new Map(), tap: new Map(), over: new Map(), cur: [], phone: false, lap: 1 };

  // ---------------------------------------------------------------- colour helpers
  const LIN = new Float32Array(256);
  for (let i = 0; i < 256; i++) { const s = i / 255; LIN[i] = s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); }
  const cl = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const lum = (r, g, b) => 0.2126 * LIN[cl(r)] + 0.7152 * LIN[cl(g)] + 0.0722 * LIN[cl(b)];
  const ratio = (a, b) => { const hi = Math.max(a, b), lo = Math.min(a, b); return (hi + 0.05) / (lo + 0.05); };
  let cctx = null;
  function parseColor(str) {
    let m = /^rgba?\(([^)]*)\)$/.exec(str);
    if (m) { const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; }
    m = /^color\(srgb ([^)]*)\)$/.exec(str);
    if (m) { const p = m[1].split(/[\s\/]+/).filter(Boolean).map(parseFloat); return [p[0] * 255, p[1] * 255, p[2] * 255, p.length > 3 ? p[3] : 1]; }
    if (!cctx) { const c = document.createElement('canvas'); c.width = c.height = 1; cctx = c.getContext('2d', { willReadFrequently: true }); }
    cctx.clearRect(0, 0, 1, 1); cctx.fillStyle = '#000'; cctx.fillStyle = str; cctx.fillRect(0, 0, 1, 1);
    const d = cctx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255];
  }
  function effOpacity(el) {
    let o = 1;
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const v = parseFloat(getComputedStyle(e).opacity); if (v < 1) o *= v; }
    return o;
  }
  function pathOf(el) {
    const parts = [];
    let e = el;
    for (let i = 0; e && e !== document.body && i < 4; i++, e = e.parentElement) {
      let s = e.tagName.toLowerCase();
      if (e.id) { parts.unshift(s + '#' + e.id); break; }
      const c = Array.from(e.classList).filter((x) => !/^(is-|fx-|lit$|js$)/.test(x)).slice(0, 2);
      if (c.length) s += '.' + c.join('.');
      parts.unshift(s);
    }
    return parts.join(' > ');
  }
  const SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEMPLATE: 1, TITLE: 1 };

  // ---------------------------------------------------------------- text items (visible part of the screen)
  A.collect = function (wholePage) {
    const vw = document.documentElement.clientWidth, vh = window.innerHeight;
    const groups = new Map();
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const rg = document.createRange();
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const t = n.nodeValue;
      if (!t || !/[^\s ]/.test(t)) continue;
      const el = n.parentElement;
      if (!el || SKIP[el.tagName]) continue;
      if (el.closest('.sr-only')) continue;
      rg.selectNodeContents(n);
      const rects = [];
      for (const q of rg.getClientRects()) {
        if (q.width < 1 || q.height < 1) continue;
        if (!wholePage && (q.bottom <= 0 || q.top >= vh || q.right <= 0 || q.left >= vw)) continue;
        rects.push([q.left, q.top, q.width, q.height]);
      }
      if (!rects.length) continue;
      const key = el.closest('.wd') || el;
      let g = groups.get(key);
      if (!g) { g = { key, el, rects: [], text: '' }; groups.set(key, g); }
      for (const q of rects) g.rects.push(q);
      if (g.text.length < 60) g.text += t.trim() + ' ';
    }
    const out = [];
    for (const g of groups.values()) {
      const cs = getComputedStyle(g.el);
      if (cs.visibility === 'hidden') continue;
      g.eff = effOpacity(g.el);
      if (g.eff < 0.03) continue;
      g.fs = parseFloat(cs.fontSize);
      g.fw = parseInt(cs.fontWeight, 10) || 400;
      g.ff = (cs.fontFamily || '').split(',')[0].replace(/["']/g, '').trim();
      g.col = parseColor(cs.webkitTextFillColor && cs.webkitTextFillColor !== cs.color ? cs.webkitTextFillColor : cs.color);
      g.fillDiffers = cs.webkitTextFillColor && cs.webkitTextFillColor !== cs.color;
      g.path = pathOf(g.key);
      g.thr = (g.fs >= 24 || (g.fs >= 18.66 && g.fw >= 700)) ? 3 : 4.5;
      out.push(g);
    }
    A.cur = out;
    return out.length;
  };

  // small text: update the record with the smallest size seen
  A.sizes = function () {
    for (const g of A.cur) {
      let r = A.rec.get(g.key);
      if (!r) { r = newRec(g); A.rec.set(g.key, r); }
    }
  };
  function newRec(g) {
    return { path: g.path, text: g.text.trim().slice(0, 56), fs: g.fs, fw: g.fw, ff: g.ff, thr: g.thr, best: -1, bestEff: 1, bestFull: -1, worst: 1e9, worstEff: 1,
      worstY: 0, stableWorst: 1e9, stableY: 0, steps: 0, col: g.col.map(Math.round).join(','), fillDiffers: !!g.fillDiffers, scored: 0, maxEff: 0,
      ghost: g.col[3] < 0.05, coveredN: 0 };
  }
  // fine pass: no pictures, only how visible each text gets
  A.touch = function () {
    for (const g of A.cur) {
      let r = A.rec.get(g.key);
      if (!r) { r = newRec(g); A.rec.set(g.key, r); }
      if (g.eff > r.maxEff) r.maxEff = g.eff;
    }
    return A.cur.length;
  };
  // is something else (nav, a sticky bar) on top of this text right now?
  function covered(g) {
    const q = g.rects[0];
    const x = Math.min(Math.max(q[0] + q[2] / 2, 1), innerWidth - 1), y = Math.min(Math.max(q[1] + q[3] / 2, 1), innerHeight - 1);
    const t = document.elementFromPoint(x, y);
    return !!t && !g.key.contains(t) && !t.contains(g.key);
  }

  // ---------------------------------------------------------------- pixel contrast
  let styleEl = null;
  A.mode = function (m) {
    if (!styleEl) { styleEl = document.createElement('style'); styleEl.id = '__audit_style'; document.head.appendChild(styleEl); }
    if (m === 'A') styleEl.textContent = '*,*::before,*::after{-webkit-text-fill-color:transparent!important}svg text{fill:transparent!important}[class*="glint"]{background:none!important}';
    else if (m === 'B') styleEl.textContent = '*,*::before,*::after{-webkit-text-fill-color:#00ff00!important;text-shadow:none!important;-webkit-text-stroke:0!important}svg text{fill:#00ff00!important}';
    else styleEl.textContent = '';
    return true;
  };
  async function decode(url) {
    const img = new Image(); img.src = url; await img.decode();
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
    return { w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data };
  }
  A.score = async function (urlA, urlB) {
    const a = await decode(urlA), b = await decode(urlB);
    const W = a.w, H = a.h, da = a.d, db = b.d;
    let scored = 0, hidden = 0;
    for (const g of A.cur) {
      const mp = [];
      for (const q of g.rects) {
        const x0 = Math.max(0, Math.floor(q[0])), y0 = Math.max(0, Math.floor(q[1]));
        const x1 = Math.min(W, Math.ceil(q[0] + q[2])), y1 = Math.min(H, Math.ceil(q[1] + q[3]));
        for (let y = y0; y < y1; y++) {
          for (let x = x0; x < x1; x++) {
            const i = (y * W + x) * 4;
            if (db[i + 1] >= 190 && db[i + 1] - Math.max(db[i], db[i + 2]) >= 140) mp.push(i);
          }
        }
      }
      const n = mp.length;
      let r = A.rec.get(g.key);
      if (!r) { r = newRec(g); A.rec.set(g.key, r); }
      if (g.eff > r.maxEff) r.maxEff = g.eff;
      if (n < 8) { hidden++; continue; }
      if (r.ghost) continue;                       // a see-through copy (the name glint): not text to read
      if (covered(g)) { r.coveredN++; continue; }  // under the nav or a sticky bar at this moment
      const alpha = Math.min(1, g.col[3] * g.eff);
      const alphaFull = Math.min(1, g.col[3]);
      const ratios = new Float32Array(n);
      const ratiosFull = new Float32Array(n);
      let sumR = 0, sumG = 0, sumB = 0;
      for (let k = 0; k < n; k++) {
        const px = (mp[k] >> 2) % W, py = Math.floor((mp[k] >> 2) / W);
        let sr = 0, sg = 0, sb = 0, c = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const yy = py + dy; if (yy < 0 || yy >= H) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const xx = px + dx; if (xx < 0 || xx >= W) continue;
            const j = (yy * W + xx) * 4; sr += da[j]; sg += da[j + 1]; sb += da[j + 2]; c++;
          }
        }
        const br = sr / c, bg = sg / c, bb = sb / c;
        const fr = alpha * g.col[0] + (1 - alpha) * br, fg = alpha * g.col[1] + (1 - alpha) * bg, fb = alpha * g.col[2] + (1 - alpha) * bb;
        const bl = lum(br, bg, bb);
        sumR += br; sumG += bg; sumB += bb;
        ratios[k] = ratio(lum(fr, fg, fb), bl);
        ratiosFull[k] = ratio(lum(alphaFull * g.col[0] + (1 - alphaFull) * br, alphaFull * g.col[1] + (1 - alphaFull) * bg, alphaFull * g.col[2] + (1 - alphaFull) * bb), bl);
      }
      ratios.sort(); ratiosFull.sort();
      const c5 = ratios[Math.floor(0.05 * (n - 1))];
      const c5f = ratiosFull[Math.floor(0.05 * (n - 1))];
      scored++; r.scored++; r.steps++;
      if (c5f > r.bestFull) r.bestFull = c5f;
      if (c5 > r.best) { r.best = c5; r.bestEff = g.eff; }
      const avg = Math.round(sumR / n) + ',' + Math.round(sumG / n) + ',' + Math.round(sumB / n);
      if (c5 < r.worst) { r.worst = c5; r.worstEff = g.eff; r.worstY = Math.round(scrollY); }
      // "stable" only counts on the second lap, when one-time reveals (ignite, rise) have played and settled
      if (A.lap === 2 && g.eff >= 0.99 && c5 < r.stableWorst) { r.stableWorst = c5; r.stableY = Math.round(scrollY); r.stableBg = avg; r.stableCol = g.col.map(Math.round).join(','); }
      if (c5f <= r.bestFull + 1e-9) { r.bestBg = avg; r.bestCol = g.col.map(Math.round).join(','); r.bestFullY = Math.round(scrollY); }
    }
    return { scored, hidden };
  };
  A.contrastReport = function () {
    const never = [], stable = [], small = [], ghost = [], stuck = [];
    const minPhone = A.phone ? 14 : 12;
    for (const r of A.rec.values()) {
      const o = { path: r.path, text: r.text, fs: Math.round(r.fs * 10) / 10, fw: r.fw, ff: r.ff, thr: r.thr, col: r.col };
      if (r.fs < minPhone) small.push(Object.assign({}, o));
      if (r.ghost) { ghost.push(Object.assign({}, o)); continue; }
      if (r.maxEff < 0.9) stuck.push(Object.assign({ maxEff: +r.maxEff.toFixed(2) }, o));
      if (r.scored === 0) continue;
      // never: even at full strength the colour fails on the picture behind it
      if (r.bestFull < r.thr) never.push(Object.assign({ full: +r.bestFull.toFixed(2), best: +r.best.toFixed(2), eff: +r.bestEff.toFixed(2), y: r.bestFullY, bg: r.bestBg, nowCol: r.bestCol }, o));
      // stable: at full strength it passes somewhere and fails somewhere else
      else if (r.stableWorst < r.thr) stable.push(Object.assign({ worst: +r.stableWorst.toFixed(2), best: +r.best.toFixed(2), y: r.stableY, bg: r.stableBg, nowCol: r.stableCol }, o));
    }
    return { total: A.rec.size, scored: Array.from(A.rec.values()).filter((r) => r.scored > 0).length, never, stable, small, ghost, stuck };
  };

  // ---------------------------------------------------------------- sideways overflow (what is really visible past the screen edge)
  function visRect(el) {
    const r = el.getBoundingClientRect();
    let L = r.left, R = r.right;
    for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (cs.overflowX !== 'visible') { const pr = p.getBoundingClientRect(); L = Math.max(L, pr.left); R = Math.min(R, pr.right); }
    }
    return [L, R];
  }
  A.overScan = function () {
    const vw = document.documentElement.clientWidth;
    for (const g of A.cur) {
      for (const q of g.rects) {
        // the text's own box, clipped by any clipping parent, still reaching past the screen edge
        let L = q[0], R = q[0] + q[2];
        for (let p = g.el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
          const cs = getComputedStyle(p);
          if (cs.overflowX !== 'visible') { const pr = p.getBoundingClientRect(); L = Math.max(L, pr.left); R = Math.min(R, pr.right); }
        }
        if (R > L && (R > vw + 0.5 || L < -0.5) && !A.over.has(g.key)) {
          A.over.set(g.key, { kind: 'text', path: g.path, text: g.text.trim().slice(0, 40), L: Math.round(L), R: Math.round(R), vw, y: Math.round(scrollY) });
        }
      }
    }
    for (const el of document.querySelectorAll('img,svg,video,a[href],button,input,textarea,.btn')) {
      if (A.over.has(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      if (effOpacity(el) < 0.05) continue;
      if (el.closest('.sr-only')) continue;
      const v = visRect(el);
      if (v[1] > v[0] && (v[1] > vw + 0.5 || v[0] < -0.5)) {
        A.over.set(el, { kind: el.tagName.toLowerCase(), path: pathOf(el), text: (el.textContent || el.getAttribute('alt') || '').trim().slice(0, 30), L: Math.round(v[0]), R: Math.round(v[1]), vw, y: Math.round(scrollY) });
      }
    }
  };

  // ---------------------------------------------------------------- tap targets
  const TAP = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=tab],[role=button],label:has(> input[type=checkbox]),label:has(> input[type=radio]),[tabindex]:not([tabindex="-1"])';
  A.tapScan = function () {
    const vw = document.documentElement.clientWidth, vh = window.innerHeight;
    for (const el of document.querySelectorAll(TAP)) {
      if (A.tap.has(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || cs.pointerEvents === 'none') continue;
      if (effOpacity(el) < 0.05 || el.closest('.sr-only')) continue;
      let hw = Math.round(r.width), hh = Math.round(r.height), how = 'box';
      if (r.width < 44 || r.height < 44) {
        // the real tappable area can be bigger than the box (a pseudo-element): sample what a finger would hit
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, hits = 0;
        for (let dy = -40; dy <= 40; dy += 2) {
          for (let dx = -40; dx <= 40; dx += 2) {
            const x = cx + dx, y = cy + dy;
            if (x < 0 || y < 0 || x >= vw || y >= vh) continue;
            const t = document.elementFromPoint(x, y);
            if (t && (t === el || el.contains(t))) { hits++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
          }
        }
        if (hits) { hw = Math.round(x1 - x0 + 2); hh = Math.round(y1 - y0 + 2); how = 'hit'; }
        else { hw = 0; hh = 0; how = 'covered'; }
      }
      A.tap.set(el, { path: pathOf(el), text: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height), hw, hh, how,
        display: cs.display, y: Math.round(scrollY) });
    }
  };
  A.tapReport = function () {
    const bad = [];
    for (const v of A.tap.values()) if (v.hw < 44 || v.hh < 44) bad.push(v);
    return { total: A.tap.size, bad };
  };

  // ---------------------------------------------------------------- text that is not visible (reduced motion, no script)
  A.hiddenText = function () {
    const out = [];
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const rg = document.createRange();
    const seen = new Set();
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const t = n.nodeValue;
      if (!t || !/[^\s ]/.test(t)) continue;
      const el = n.parentElement;
      if (!el || SKIP[el.tagName] || el.closest('.sr-only')) continue;
      const key = el.closest('.wd') || el;
      if (seen.has(key)) continue;
      rg.selectNodeContents(n);
      const q = rg.getClientRects();
      if (!q.length) continue;                       // not displayed at all (a hidden tab panel, for example)
      seen.add(key);
      const cs = getComputedStyle(el);
      const eff = effOpacity(el);
      if (cs.visibility === 'hidden' || eff < 0.5) out.push({ path: pathOf(key), text: t.trim().slice(0, 40), eff: +eff.toFixed(2), vis: cs.visibility });
    }
    return out;
  };

  // ---------------------------------------------------------------- focus ring of the element that has focus now
  A.focusInfo = function () {
    const focused = document.activeElement;
    if (!focused || focused === document.body || focused === document.documentElement) return null;
    // a see-through checkbox (the Contact chips) draws its ring on the pill beside it
    const el = (focused.tagName === 'INPUT' && effOpacity(focused) < 0.05 && focused.nextElementSibling) ? focused.nextElementSibling : focused;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const ow = parseFloat(cs.outlineWidth) || 0, off = parseFloat(cs.outlineOffset) || 0;
    const ringed = cs.outlineStyle !== 'none' && ow > 0;
    const ext = Math.max(0, off) + ow;
    let clipped = 0;
    for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
      const pc = getComputedStyle(p);
      if (pc.overflowX === 'visible' && pc.overflowY === 'visible') continue;
      const pr = p.getBoundingClientRect();
      const lost = Math.max(0, pr.left - (r.left - ext), (r.right + ext) - pr.right, pr.top - (r.top - ext), (r.bottom + ext) - pr.bottom);
      if (lost > clipped) clipped = lost;
    }
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const top = document.elementFromPoint(Math.min(Math.max(cx, 1), innerWidth - 1), Math.min(Math.max(cy, 1), innerHeight - 1));
    // the see-through checkbox lies over its own pill: that is the same control, not something in the way
    const covered = !!top && !(el === top || el.contains(top) || top.contains(el) || top === focused);
    return { path: pathOf(el), text: (el.textContent || el.getAttribute('aria-label') || el.value || '').trim().slice(0, 30), tag: el.tagName.toLowerCase(),
      fv: focused.matches(':focus-visible'), ringed, outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor + ' +' + cs.outlineOffset,
      shadow: cs.boxShadow === 'none' ? '' : cs.boxShadow.slice(0, 40), rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)],
      inView: r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth, covered, eff: +effOpacity(el).toFixed(2), vis: cs.visibility, clipped: Math.round(clipped) };
  };

  // ---------------------------------------------------------------- simple page facts
  A.facts = function () {
    const de = document.documentElement;
    return { docW: de.scrollWidth, clientW: de.clientWidth, bodyW: document.body.scrollWidth, docH: Math.max(de.scrollHeight, document.body.scrollHeight), innerH: innerHeight, scrollbar: innerWidth - de.clientWidth };
  };
  A.anims = function () {
    return document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations === Infinity)
      .map((a) => (a.animationName || a.transitionProperty || 'anim') + '@' + ((a.effect.target && (a.effect.target.className && a.effect.target.className.baseVal === undefined ? String(a.effect.target.className).slice(0, 30) : a.effect.target.tagName)) || ''));
  };
})();
