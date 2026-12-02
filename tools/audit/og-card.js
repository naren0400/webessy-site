// The link-preview card (assets/img/og-image.jpg, 1200x630): the hero's last frame, the logo exactly as in the footer
// (digits + lockup-name.svg), and the Home words "Dominate your business game." and the sub-line, from CONTENT.md.
// Run it again if those words change. Needs the server (node tools/audit/server.js 8097) and a built _site.
//   node tools/audit/og-card.js            -> saves the JPEG in the temp folder (path printed)
//   DEST=assets/img/og-image.jpg node tools/audit/og-card.js    -> replaces the site's card
// The page is written to _site/__og.html (build output) so /assets/... paths resolve, and deleted afterwards.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { launch, connect, kill, sleep } = require('./cdp');

const ROOT = path.resolve(__dirname, '..', '..');
const digits = fs.readFileSync(path.join(ROOT, '_src/_includes/v2/digits.njk'), 'utf8').replace(/\{#[\s\S]*?#\}/g, '');

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<link rel="stylesheet" href="/assets/fonts/fonts.css">
<link rel="stylesheet" href="/assets/css/tokens.css">
<style>
  html, body { margin: 0; width: 1200px; height: 630px; background: var(--space); overflow: hidden; }
  .card { position: relative; width: 1200px; height: 630px; color: var(--cloud); font-family: var(--sans); overflow: hidden;
    background: var(--space) url(/assets/img/end-d.jpg) 62% 18% / cover no-repeat; }
  .card::before { content: ""; position: absolute; inset: 0;
    background: linear-gradient(90deg, rgba(7,8,13,.94) 0%, rgba(7,8,13,.82) 38%, rgba(7,8,13,.3) 66%, rgba(7,8,13,0) 82%); }
  .logo { position: absolute; left: 72px; top: 54px; width: 196px; aspect-ratio: 522 / 323; }
  .logo svg, .logo img { position: absolute; inset: 0; width: 100%; height: 100%; }
  .power { position: absolute; left: 68px; top: 250px; margin: 0; font-weight: 850; font-stretch: 100%; text-transform: uppercase;
    letter-spacing: -.04em; line-height: .86; }
  .power b { display: block; font-weight: 850; font-size: 150px; }
  .power i { display: block; font-style: normal; font-size: 63px; margin-top: 14px; letter-spacing: -.035em; }
  .sub { position: absolute; left: 72px; top: 520px; margin: 0; font-size: 29px; line-height: 1.3; font-weight: 450; color: var(--cloud); letter-spacing: -.005em; }
</style></head>
<body><div class="card">
  <div class="logo" role="img" aria-label="0400, The Webessy Studios">
    <svg viewBox="346.7 200 521.6 323.472" fill="none" xmlns="http://www.w3.org/2000/svg"><g fill="#DFD9C9">${digits}</g></svg>
    <img src="/assets/img/lockup-name.svg" alt="">
  </div>
  <h1 class="power"><b>Dominate</b><i>your business game.</i></h1>
  <p class="sub">Give your business an unfair advantage online.</p>
</div></body></html>`;

(async () => {
  const outHtml = path.join(ROOT, '_site/__og.html');
  fs.writeFileSync(outHtml, html);
  const port = 9399;
  const proc = await launch(port);
  const c = await connect(port);
  try {
    await c.send('Page.enable');
    await c.send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
    const loaded = new Promise((res) => { c.on('Page.loadEventFired', () => res()); setTimeout(res, 20000); });
    await c.send('Page.navigate', { url: 'http://127.0.0.1:' + (process.env.WXPORT || 8097) + '/__og.html' });
    await loaded;
    await c.evaluate('document.fonts.ready.then(function(){return true})');
    await sleep(800);
    const shot = await c.send('Page.captureScreenshot', { format: 'jpeg', quality: Number(process.env.Q || 84) });
    const dest = process.env.DEST ? path.resolve(process.env.DEST) : path.join(os.tmpdir(), 'wx-og-image.jpg');
    fs.writeFileSync(dest, Buffer.from(shot.data, 'base64'));
    console.log('saved', dest, fs.statSync(dest).size, 'bytes');
  } finally {
    c.close(); kill(proc);
    fs.rmSync(outHtml, { force: true });
  }
  process.exit(0);
})();
