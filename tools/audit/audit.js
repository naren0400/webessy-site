// Quality-pass audit (P8). Start the server first:  node tools/audit/server.js 8097
//   node tools/audit/audit.js <mode> [--vp=390,1440] [--pages=home,work] [--out=name]
// modes:  layout    sideways overflow, text under 14px, tap targets, console   (quick, no pictures)
//         contrast  all of the above + every text against the real pixels behind it (scroll pass + fine pass)
//         rm        reduced motion: hidden text, infinite animations, contrast
//         nojs      no JavaScript (scripts stripped by the server): hidden text, contrast
//         focus     Tab through every page on a computer: is there a focus ring, is it clipped or covered
//         menu      the phone menu opened: taps, contrast, focus, Esc
// Env: WXPORT (server port, 8097), WXPREFIX (address prefix, "" since launch: the pages are at /), WXCDP (Chrome port).
// Results: a summary on screen and the full JSON in the temp folder.
const { launch, connect, kill, sleep } = require('./cdp');
const fs = require('fs');
const os = require('os');
const path = require('path');

const BASE = 'http://127.0.0.1:' + (process.env.WXPORT || 8097);
const P = process.env.WXPREFIX !== undefined ? process.env.WXPREFIX : '';
const PAGES = { home: P + '/', services: P + '/services/', work: P + '/work/', pricing: P + '/pricing/', about: P + '/about/', contact: P + '/contact/', privacy: P + '/privacy.html', terms: P + '/terms.html', '404': P + '/404.html' };
const VPS = { 360: { w: 360, h: 780, phone: true }, 390: { w: 390, h: 844, phone: true }, 430: { w: 430, h: 932, phone: true }, 1440: { w: 1440, h: 900, phone: false } };
const INPAGE = fs.readFileSync(path.join(__dirname, 'inpage.js'), 'utf8');

let msgs = [];
const noisy = (t) => /cloudflareinsights|ERR_BLOCKED_BY_CLIENT/i.test(t);

async function setup(c, mode) {
  await c.send('Page.enable'); await c.send('Runtime.enable'); await c.send('Log.enable'); await c.send('Network.enable');
  await c.send('Network.setBlockedURLs', { urls: ['*cloudflareinsights.com*'] });
  await c.send('Network.setCacheDisabled', { cacheDisabled: true });
  await c.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await c.send('Page.addScriptToEvaluateOnNewDocument', { source: "try{sessionStorage.setItem('wx-intro','1');sessionStorage.setItem('wx-ign','1')}catch(e){}\n" + INPAGE });
  c.on('Runtime.consoleAPICalled', (p) => {
    if (p.type !== 'error' && p.type !== 'warning') return;
    const t = (p.args || []).map((a) => (a.value !== undefined ? a.value : a.description)).join(' ');
    if (!noisy(t)) msgs.push(p.type + ': ' + t.slice(0, 200));
  });
  c.on('Runtime.exceptionThrown', (p) => {
    const d = p.exceptionDetails; const t = (d.exception && d.exception.description) || d.text;
    if (!noisy(t)) msgs.push('exception: ' + String(t).slice(0, 200));
  });
  c.on('Log.entryAdded', (p) => {
    const e = p.entry; if (e.level !== 'error' && e.level !== 'warning') return;
    const t = e.text + ' ' + (e.url || '');
    if (!noisy(t)) msgs.push('log ' + e.level + ': ' + t.slice(0, 200));
  });
}

async function emulate(c, vp, rm) {
  await c.send('Emulation.setDeviceMetricsOverride', { width: vp.w, height: vp.h, deviceScaleFactor: 1, mobile: vp.phone });
  if (vp.phone) await c.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  else await c.send('Emulation.setTouchEmulationEnabled', { enabled: false });
  await c.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: rm ? 'reduce' : 'no-preference' }] });
}

async function load(c, url) {
  c.off('Page.loadEventFired');
  const loaded = new Promise((res) => { c.on('Page.loadEventFired', () => res()); setTimeout(res, 30000); });
  await c.send('Page.navigate', { url });
  await loaded;
  await sleep(2200);
  await c.evaluate('document.fonts.ready.then(function(){return true})');
}

async function sample(c, vp, shots = true) {
  await c.evaluate('window.__A.collect()');
  await c.evaluate('window.__A.touch()');
  await c.evaluate('window.__A.overScan()');
  if (vp.phone) await c.evaluate('window.__A.tapScan()');
  if (!shots) return;
  await c.evaluate("window.__A.mode('A')"); await sleep(90);
  const a = await c.send('Page.captureScreenshot', { format: 'png' });
  await c.evaluate("window.__A.mode('B')"); await sleep(90);
  const b = await c.send('Page.captureScreenshot', { format: 'png' });
  await c.evaluate("window.__A.mode('')");
  await c.evaluate(`window.__A.score('data:image/png;base64,${a.data}','data:image/png;base64,${b.data}')`);
}

async function walk(c, vp, o = {}) {
  const wait = o.wait || 450, shots = o.shots !== false;
  let y = 0, n = 0;
  const step = Math.round(vp.h * (o.stepFrac || 0.8));
  while (n < (o.max || 80)) {
    await c.evaluate(`window.scrollTo(0, ${y})`);
    await sleep(wait);
    await sample(c, vp, shots);
    const f = await c.evaluate('window.__A.facts()');
    const maxY = f.docH - f.innerH;
    if (y >= maxY - 2) break;
    y = Math.min(y + step, maxY); n++;
  }
  return n + 1;
}

async function tabWalk(c, max) {
  const stops = [];
  for (let i = 0; i < max; i++) {
    await c.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await sleep(Number(process.env.WXTAB || 160));   // WXTAB: how long to let a stop settle (Services' chapter words fade in over ~0.4s)
    const f = await c.evaluate('window.__A.focusInfo()');
    if (!f) { stops.push(null); continue; }
    if (stops.length > 2 && stops[0] && f.path === stops[0].path && f.rect.join() === stops[0].rect.join()) break;
    stops.push(f);
  }
  return stops;
}

async function runOne(c, name, vpName, mode) {
  const vp = VPS[vpName];
  msgs = [];
  await emulate(c, vp, mode === 'rm');
  const url = BASE + PAGES[name] + (mode === 'nojs' ? '?nojs' : '');
  await load(c, url);
  await c.evaluate('window.__A.phone=' + vp.phone);
  const out = { page: name, vp: vpName, mode };
  out.facts0 = await c.evaluate('window.__A.facts()');
  if (mode === 'focus') {
    out.stops = await tabWalk(c, 110);
  } else if (mode === 'menu') {
    await c.evaluate("document.getElementById('menuBtn').click()");
    await sleep(1800);
    await sample(c, vp);
    out.stops = await tabWalk(c, 9);
    await c.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await sleep(900);
    out.afterEsc = await c.evaluate("document.getElementById('menuBtn').getAttribute('aria-expanded')");
  } else if (mode === 'layout') {
    out.steps = await walk(c, vp, { wait: 350, shots: false });
    out.facts1 = await c.evaluate('window.__A.facts()');
  } else if (mode === 'contrast') {
    out.steps = await walk(c, vp, { wait: 1000, shots: true });
    // lap 2, back from the top: one-time reveals have played, so text is in its settled state
    await c.evaluate('window.__A.lap = 2; window.scrollTo(0, 0)');
    await sleep(900);
    out.steps2 = await walk(c, vp, { wait: 600, shots: true });
    // a finer pass (no pictures): how visible does each text get at its best? Scroll-linked scenes need small steps.
    const scrolly = ['home', 'services', 'work', 'pricing', 'about'].includes(name);
    out.fine = await walk(c, vp, { wait: scrolly ? 110 : 170, shots: false, stepFrac: scrolly ? 0.12 : 0.28, max: 300 });
    out.facts1 = await c.evaluate('window.__A.facts()');
  } else {
    // reduced motion and no script: everything is still, one pass is enough
    out.steps = await walk(c, vp, { wait: 450, shots: true });
    out.facts1 = await c.evaluate('window.__A.facts()');
  }
  if (mode !== 'focus') {
    out.contrast = await c.evaluate('window.__A.contrastReport()');
    out.over = await c.evaluate('Array.from(window.__A.over.values())');
    if (vp.phone) out.tap = await c.evaluate('window.__A.tapReport()');
  }
  if (mode === 'rm' || mode === 'nojs') out.hidden = await c.evaluate('window.__A.hiddenText()');
  if (mode === 'rm') out.anims = await c.evaluate('window.__A.anims()');
  if (name === 'contact' && mode === 'normal') {
    out.fields = await c.evaluate("Array.from(document.querySelectorAll('input,textarea')).filter(function(e){return e.type!=='checkbox'&&e.type!=='hidden'}).map(function(e){var s=getComputedStyle(e),p=getComputedStyle(e,'::placeholder');return {n:e.name||e.id,ph:p.color,col:s.color,bg:s.backgroundColor,fs:s.fontSize,bc:s.borderColor}})");
  }
  out.console = Array.from(new Set(msgs));
  return out;
}

function show(o) {
  const L = [];
  const head = `\n##### ${o.page} @${o.vp} [${o.mode}]` + (o.steps ? ` steps=${o.steps}` : '');
  L.push(head);
  if (o.facts1) L.push(`  doc ${o.facts1.docW}/${o.facts1.clientW} (scrollW/clientW) height ${o.facts1.docH}` + (o.facts1.docW > o.facts1.clientW + 1 ? '  <<< SIDEWAYS SCROLL' : ''));
  if (o.console && o.console.length) L.push('  CONSOLE: ' + o.console.join(' | '));
  if (o.over && o.over.length) L.push(`  OVERFLOW (${o.over.length}): ` + o.over.slice(0, 8).map((v) => `${v.kind} [${v.path}] "${v.text}" L${v.L} R${v.R} (vw ${v.vw}) y${v.y}`).join('\n    '));
  const c = o.contrast;
  if (c) {
    // odometer reel digits are only ever seen mid-roll (the resting digit is measured on its own)
    const reel = (v) => /reel__in/.test(v.path);
    c.never = c.never.filter((v) => !reel(v));
    c.stable = c.stable.filter((v) => !reel(v));
    c.stuck = (c.stuck || []).filter((v) => !reel(v));
    L.push(`  contrast items ${c.total} (pixel-scored ${c.scored}): never-pass ${c.never.length}, stable-fail ${c.stable.length}, never-fully-visible ${c.stuck.length}, small-text ${c.small.length}, ghost ${c.ghost.length}`);
    for (const v of c.never.slice(0, 14)) L.push(`    NEVER full-strength ${v.full}:1 (need ${v.thr}) ${v.fs}px/${v.fw} ${v.ff} text(${v.nowCol}) on bg(${v.bg}) y${v.y} [${v.path}] "${v.text}"`);
    for (const v of c.stable.slice(0, 14)) L.push(`    STABLE-FAIL worst ${v.worst}:1 best ${v.best} (need ${v.thr}) ${v.fs}px/${v.fw} text(${v.nowCol}) on bg(${v.bg}) y${v.y} [${v.path}] "${v.text}"`);
    for (const v of c.stuck.slice(0, 14)) L.push(`    STUCK maxVisible ${v.maxEff} ${v.fs}px [${v.path}] "${v.text}"`);
    for (const v of c.small.slice(0, 12)) L.push(`    SMALL ${v.fs}px ${v.ff} [${v.path}] "${v.text}"`);
  }
  if (o.tap) {
    L.push(`  taps checked ${o.tap.total}, under 44px: ${o.tap.bad.length}`);
    for (const v of o.tap.bad.slice(0, 14)) L.push(`    TAP ${v.hw}x${v.hh} (box ${v.w}x${v.h}, ${v.how}, ${v.display}) y${v.y} [${v.path}] "${v.text}"`);
  }
  if (o.hidden) {
    L.push(`  hidden text: ${o.hidden.length}`);
    for (const v of o.hidden.slice(0, 12)) L.push(`    HIDDEN eff${v.eff} ${v.vis} [${v.path}] "${v.text}"`);
  }
  if (o.anims) L.push(`  running infinite animations under reduced motion: ${o.anims.length}` + (o.anims.length ? ' ' + o.anims.slice(0, 8).join(', ') : ''));
  if (o.fields) for (const f of o.fields) L.push(`  FIELD ${f.n}: placeholder ${f.ph} text ${f.col} bg ${f.bg} ${f.fs} border ${f.bc}`);
  if (o.stops) {
    const bad = o.stops.filter((s) => s && (!s.ringed || s.clipped > 1 || !s.inView || s.covered || s.eff < 0.5 || s.vis === 'hidden'));
    L.push(`  focus stops ${o.stops.length}, problems ${bad.length}` + (o.afterEsc !== undefined ? ` (menu aria-expanded after Esc: ${o.afterEsc})` : ''));
    for (const s of bad.slice(0, 20)) L.push(`    FOCUS ${s.ringed ? '' : 'NO-RING '}${s.clipped > 1 ? 'clipped' + s.clipped + ' ' : ''}${s.inView ? '' : 'off-screen '}${s.covered ? 'covered ' : ''}${s.eff < 0.5 ? 'faint(' + s.eff + ') ' : ''}${s.vis === 'hidden' ? 'hidden ' : ''}[${s.path}] "${s.text}" ${s.outline}`);
    if (process.env.WXVERBOSE) for (const s of o.stops) if (s) L.push(`      stop ${s.tag} "${s.text}" ${s.outline}`);
  }
  return L.join('\n');
}

(async () => {
  const args = process.argv.slice(2);
  const mode = args[0] || 'normal';
  const opt = Object.fromEntries(args.slice(1).map((a) => a.replace(/^--/, '').split('=')));
  const vps = (opt.vp || (mode === 'layout' ? '360,390,430,1440' : mode === 'menu' ? '360,390,430' : mode === 'focus' ? '1440' : '390,1440')).split(',');
  const pages = opt.pages ? opt.pages.split(',') : (mode === 'menu' ? ['home'] : Object.keys(PAGES));
  const port = Number(process.env.WXCDP) || (9340 + Math.floor(Math.random() * 40));
  const proc = await launch(port);
  const c = await connect(port);
  const results = [];
  try {
    await setup(c, mode);
    for (const vpName of vps) {
      for (const name of pages) {
        try {
          const o = await runOne(c, name, vpName, mode);
          results.push(o);
          console.log(show(o));
        } catch (e) { console.log(`\n##### ${name} @${vpName} [${mode}] FAILED: ${e.message}`); }
      }
    }
  } finally {
    const file = path.join(os.tmpdir(), `wx-audit-${opt.out || mode}.json`);
    fs.writeFileSync(file, JSON.stringify(results, null, 1));
    console.log('\nsaved', file);
    c.close(); kill(proc);
  }
  process.exit(0);
})();
