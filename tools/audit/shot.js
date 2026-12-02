// Screenshots of one page at chosen scroll positions (server running, see server.js):
//   node tools/audit/shot.js <page> <vp> <y,y,...> [rm] [nojs] [wait=900]   -> PNGs in the temp folder, paths printed
const { launch, connect, kill, sleep } = require('./cdp');
const fs = require('fs');
const os = require('os');
const path = require('path');
const P = process.env.WXPREFIX !== undefined ? process.env.WXPREFIX : '/v2';
const PAGES = { home: P + '/', services: P + '/services/', work: P + '/work/', pricing: P + '/pricing/', about: P + '/about/', contact: P + '/contact/', privacy: P + '/privacy.html', terms: P + '/terms.html', '404': P + '/404.html' };
const VPS = { 360: [360, 780, true], 390: [390, 844, true], 430: [430, 932, true], 1440: [1440, 900, false], 1024: [1024, 700, false] };
(async () => {
  const [page, vp, ys, ...rest] = process.argv.slice(2);
  const rm = rest.includes('rm');
  const nojs = rest.includes('nojs');
  const wait = Number((rest.find((r) => /^wait=/.test(r)) || 'wait=900').slice(5));
  const [w, h, phone] = VPS[vp];
  const port = 9420 + Math.floor(Math.random() * 20);
  const proc = await launch(port);
  const c = await connect(port);
  try {
    await c.send('Page.enable'); await c.send('Runtime.enable');
    await c.send('Network.enable');
    await c.send('Network.setBlockedURLs', { urls: ['*cloudflareinsights.com*'] });
    await c.send('Page.addScriptToEvaluateOnNewDocument', { source: "try{sessionStorage.setItem('wx-intro','1');sessionStorage.setItem('wx-ign','1')}catch(e){}" });
    await c.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: phone });
    if (phone) await c.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await c.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: rm ? 'reduce' : 'no-preference' }] });
    const loaded = new Promise((res) => { c.on('Page.loadEventFired', () => res()); setTimeout(res, 30000); });
    await c.send('Page.navigate', { url: 'http://127.0.0.1:8097' + PAGES[page] + (nojs ? '?nojs' : '') });
    await loaded; await sleep(2200);
    // walk down to the first y in small steps so scroll-linked scenes build up naturally
    const list = ys.split(',').map(Number);
    let cur = 0;
    for (const y of list) {
      while (cur < y) { cur = Math.min(y, cur + 160); await c.evaluate(`window.scrollTo(0,${cur})`); await sleep(60); }
      await c.evaluate(`window.scrollTo(0,${y})`);
      await sleep(wait);
      const s = await c.send('Page.captureScreenshot', { format: 'png' });
      const file = path.join(os.tmpdir(), `wx-shot-${page}-${vp}-${y}${rm ? '-rm' : ''}${nojs ? '-nojs' : ''}.png`);
      fs.writeFileSync(file, Buffer.from(s.data, 'base64'));
      console.log(file);
    }
  } finally { c.close(); kill(proc); }
  process.exit(0);
})();
