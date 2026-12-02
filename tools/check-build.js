/* Checks the built site, _site/, before it is published.

       npm run build      (first)
       npm run check

   It is also the last step before publishing in the GitHub workflow, so a broken build never goes
   live. It reads the files the way a visitor's browser would ask for them and prints each problem
   with the page it is on. Exit code 0: nothing to fix. 1: something is wrong.

   What it checks:
   - the pages, sitemap.xml, robots.txt, CNAME, the icons and the link-preview picture exist;
   - nothing else is in _site/ (no old css/ or frames/ folder, no notes, no zips);
   - every link, picture, script, font and CSS url() points at a file that exists, spelled with the
     same capitals (GitHub's server cares: Photo.webp and photo.webp are two files), and every
     "/page/#part" link points at a part that exists;
   - nothing is loaded from another website except the analytics script;
   - each page has one title (all different), a description and a canonical address on the right
     domain; the 404 has noindex and no canonical;
   - the analytics snippet is on every page, once, last before </body>;
   - no "[TODO", "[CONFIRM", "/v2/", "localhost", "lorem ipsum" or "small businesses";
   - sitemap.xml lists exactly the pages that are not noindex, and robots.txt points at it;
   - the hero film has all its frames.

   A new page needs no change here: it is checked like the others. Only REQUIRED_PAGES lists the
   pages that must always exist. Nothing on the site runs this file. */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, '_site');
const SITE = require(path.join(ROOT, '_src', '_data', 'site.js')).url;
const HOST = new URL(SITE).host;

const REQUIRED_PAGES = ['index.html', 'services/index.html', 'work/index.html', 'pricing/index.html',
  'about/index.html', 'contact/index.html', 'privacy.html', 'terms.html', '404.html'];
const REQUIRED_FILES = ['sitemap.xml', 'robots.txt', 'CNAME', 'favicon.ico', 'favicon.svg',
  'apple-touch-icon.png', 'assets/img/og-image.jpg'];
const FRAMES = 120;                                    // hero film frames in assets/film/d and assets/film/m
const LOAD_HOSTS = ['static.cloudflareinsights.com'];  // the only other website a page may load a file from
const FORM_HOSTS = ['api.web3forms.com'];              // the only place a form may post to
const SKIP_NAMES = new Set(['desktop.ini', 'Thumbs.db', '.DS_Store']); // Windows/Mac litter, never in the repo
const BAD_FILES = /(^|\/)(\.htaccess|RATES[^/]*)$|\.(md|zip|map|py|njk|ps1|sh|log)$/i;
const BANNED = [
  [/\[TODO/i, '"[TODO" left in the page'],
  [/\[CONFIRM/i, '"[CONFIRM" left in the page'],
  [/\/v2\//, 'a /v2/ address (the pages moved out of /v2/)'],
  [/localhost/i, '"localhost"'],
  [/lorem ipsum/i, '"lorem ipsum"'],
  [/small businesses/i, '"small businesses" (copy rule)'],
];
// Attributes that hold an address, per tag.
const URL_ATTRS = {
  a: ['href'], area: ['href'], link: ['href'], script: ['src'], img: ['src', 'srcset'],
  source: ['src', 'srcset'], video: ['src', 'poster'], audio: ['src'], track: ['src'], iframe: ['src'],
  embed: ['src'], form: ['action'], use: ['href', 'xlink:href'], image: ['href', 'xlink:href'],
};

const problems = [];
const bad = (where, msg) => { problems.push(where + ': ' + msg); };

if (!fs.existsSync(OUT)) {
  console.error('There is no _site/ folder. Run "npm run build" first.');
  process.exit(1);
}

// ---- every file in _site/
function walk(dir, base) {
  let out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_NAMES.has(e.name)) continue;
    const rel = base ? base + '/' + e.name : e.name;
    if (e.isDirectory()) out = out.concat(walk(path.join(dir, e.name), rel));
    else out.push(rel);
  }
  return out;
}
const files = walk(OUT, '');
const fileSet = new Set(files);                                   // the real names, so a lookup is exact about capitals
const lowerOf = new Map(files.map((f) => [f.toLowerCase(), f]));  // to say how a file is really spelled
const folders = new Set();
for (const f of files) {
  const parts = f.split('/');
  for (let i = 1; i < parts.length; i++) folders.add(parts.slice(0, i).join('/'));
}
const read = (rel) => fs.readFileSync(path.join(OUT, rel), 'utf8');

for (const f of REQUIRED_PAGES.concat(REQUIRED_FILES)) if (!fileSet.has(f)) bad(f, 'is missing from _site/');

// Nothing else belongs in _site/.
for (const f of files) {
  const top = f.split('/')[0];
  if (BAD_FILES.test(f)) bad(f, 'should never be published');
  else if (f === top) {
    if (f !== 'CNAME' && !/\.(html|xml|txt|ico|svg|png|jpg|webp)$/i.test(f)) bad(f, 'an unexpected file at the top of _site/');
  } else if (top !== 'assets' && !fileSet.has(top + '/index.html')) {
    bad(f, 'is in a folder that is not a page (an old folder left behind?)');
  }
}

// ---- read every page once
const pages = files.filter((f) => f.endsWith('.html'));
const urlOf = (f) => (f === 'index.html' ? '/' : f.endsWith('/index.html') ? '/' + f.slice(0, -10) : '/' + f);

const TAG = /<([a-zA-Z][\w-]*)\b([^>]*)>/g;
const ATTR = /([a-zA-Z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
const noComments = (html) => html.replace(/<!--[\s\S]*?-->/g, '');
const noScriptBodies = (html) => noComments(html)
  .replace(/(<script\b[^>]*>)[\s\S]*?(<\/script>)/gi, '$1$2')
  .replace(/(<style\b[^>]*>)[\s\S]*?(<\/style>)/gi, '$1$2');

function tagsOf(html) {
  const out = [];
  for (const m of noScriptBodies(html).matchAll(TAG)) {
    const attrs = {};
    for (const a of m[2].matchAll(ATTR)) attrs[a[1].toLowerCase()] = a[2] !== undefined ? a[2] : a[3];
    out.push({ name: m[1].toLowerCase(), attrs });
  }
  return out;
}

const info = {};
for (const f of pages) {
  const html = read(f);
  const tags = tagsOf(html);
  const ids = new Set();
  for (const t of tags) {
    if (t.attrs.id) ids.add(t.attrs.id);
    if (t.name === 'a' && t.attrs.name) ids.add(t.attrs.name);
  }
  const base = tags.find((t) => t.name === 'base');
  info[f] = { html, tags, ids, atRoot: !!(base && base.attrs.href === '/') };
}

// ---- does an address point at something real?
// where: the file it is written in. ref: the address as written. what: a word for the message.
// fromPath: the address of the page or CSS file it is written in. opts: load / form / onSite.
function point(where, ref, what, fromPath, atRoot, opts) {
  ref = (ref || '').trim();
  if (!ref) return;
  let u;
  try { u = new URL(ref, 'https://' + HOST + (atRoot ? '/' : fromPath)); } catch (e) { bad(where, what + ' "' + ref + '" is not a valid address'); return; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return;   // mailto:, tel:, data: ...
  if (u.host !== HOST) {
    if (opts.load && !LOAD_HOSTS.includes(u.host)) bad(where, what + ' loads a file from another website: ' + u.host);
    if (opts.form && !FORM_HOSTS.includes(u.host)) bad(where, 'a form posts to another website: ' + u.host);
    if (opts.onSite) bad(where, what + ' is not on ' + HOST + ': ' + ref);
    return;
  }
  if (u.protocol === 'http:') bad(where, what + ' ' + ref + ' uses http:// (use https://)');
  let pathname = u.pathname;
  try { pathname = decodeURIComponent(pathname); } catch (e) { /* keep it as written */ }
  let rel = pathname.replace(/^\//, '');
  if (rel === '' || rel.endsWith('/')) rel += 'index.html';
  else if (!fileSet.has(rel) && folders.has(rel)) { bad(where, what + ' ' + ref + ' needs a slash at the end'); return; }
  if (!fileSet.has(rel)) {
    const real = lowerOf.get(rel.toLowerCase());
    bad(where, what + ' ' + ref + ' points at nothing' + (real ? ' (the file is spelled "' + real + '")' : ''));
    return;
  }
  if (u.hash.length > 1 && rel.endsWith('.html') && info[rel]) {
    let id = u.hash.slice(1);
    try { id = decodeURIComponent(id); } catch (e) { /* keep it as written */ }
    if (id !== 'top' && !info[rel].ids.has(id)) bad(where, what + ' ' + ref + ' points at a part that is not there (no id="' + id + '")');
  }
}

// "/assets/…" file names written as text inside a script.
function jsPaths(where, text) {
  for (const m of text.matchAll(/(["'`])(\/assets\/[^"'`\s?#]+\.[A-Za-z0-9]{2,5})\1/g)) {
    if (m[2].includes('${')) continue;
    point(where, m[2], 'file name in a script', '/', false, { load: true });
  }
}

// ---- every page
const titles = new Map();
const noindexPages = new Set();
for (const f of pages) {
  const { html, tags, atRoot } = info[f];
  const here = urlOf(f);

  for (const t of tags) {
    const names = URL_ATTRS[t.name] || [];
    for (const a of names) {
      const v = t.attrs[a];
      if (v === undefined) continue;
      if (t.name === 'link' && /\bcanonical\b/i.test(t.attrs.rel || '')) continue;   // checked below
      const opts = (t.name === 'a' || t.name === 'area') ? {} : t.name === 'form' ? { form: true } : { load: true };
      const what = t.name === 'a' ? 'link' : t.name === 'form' ? 'form action' : '<' + t.name + '> ' + a;
      if (a === 'srcset') v.split(',').forEach((c) => point(f, c.trim().split(/\s+/)[0], what, here, atRoot, opts));
      else point(f, v, what, here, atRoot, opts);
    }
    // any other attribute that holds a path into /assets/ (a data-… attribute)
    for (const k of Object.keys(t.attrs)) {
      if (names.includes(k)) continue;
      if (/^\/assets\/\S+\.[A-Za-z0-9]{2,5}$/.test(t.attrs[k])) point(f, t.attrs[k], '<' + t.name + '> ' + k, here, atRoot, { load: true });
    }
    if (t.name === 'meta') {
      const key = t.attrs.property || t.attrs.name;
      if (key === 'og:image' || key === 'twitter:image') point(f, t.attrs.content, key, here, atRoot, { onSite: true, load: true });
    }
  }
  for (const m of noScriptBodies(html).matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)) point(f, m[2], 'url()', here, atRoot, { load: true });
  for (const m of noComments(html).matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)) jsPaths(f, m[1]);

  // title, description, canonical, noindex
  const meta = (key) => tags.find((t) => t.name === 'meta' && (t.attrs.name === key || t.attrs.property === key));
  const titleTags = [...html.matchAll(/<title>([\s\S]*?)<\/title>/gi)];
  const title = titleTags.length === 1 ? titleTags[0][1].trim() : '';
  if (!title) bad(f, 'needs exactly one <title> with words in it');
  else if (titles.has(title)) bad(f, 'has the same title as ' + titles.get(title));
  else titles.set(title, f);
  const desc = meta('description');
  if (!desc || !(desc.attrs.content || '').trim()) bad(f, 'has no meta description');
  const robots = meta('robots');
  const noindex = !!(robots && /noindex/i.test(robots.attrs.content || ''));
  if (noindex) noindexPages.add(f);
  const canon = tags.find((t) => t.name === 'link' && /\bcanonical\b/i.test(t.attrs.rel || ''));
  if (f === '404.html') {
    if (!noindex) bad(f, 'should say noindex');
    if (canon) bad(f, 'should have no canonical address');
  } else {
    if (noindex) bad(f, 'is set to noindex, so search engines would skip it');
    const want = SITE + here;
    if (!canon || canon.attrs.href !== want) bad(f, 'canonical address should be ' + want + ', but is ' + (canon ? canon.attrs.href : 'missing'));
    const ogUrl = meta('og:url');
    if (!ogUrl || ogUrl.attrs.content !== want) bad(f, 'og:url should be ' + want);
    const ogImg = meta('og:image');
    if (!ogImg || !(ogImg.attrs.content || '').startsWith(SITE + '/')) bad(f, 'og:image should be a picture on ' + SITE);
  }

  // analytics: once, and last before </body>
  const beacons = html.match(/static\.cloudflareinsights\.com\/beacon\.min\.js/g) || [];
  if (beacons.length !== 1) bad(f, 'the analytics snippet appears ' + beacons.length + ' times (should be once)');
  else {
    const after = html.slice(html.indexOf('beacon.min.js'));
    if (/<script/i.test(after) || !/<\/script>\s*(<!--[\s\S]*?-->\s*)*<\/body>/i.test(after)) bad(f, 'the analytics snippet is not the last thing before </body>');
  }

  for (const [re, msg] of BANNED) if (re.test(html)) bad(f, msg);
}

// ---- scripts and styles
for (const f of files.filter((x) => x.endsWith('.js'))) jsPaths(f, read(f));
for (const f of files.filter((x) => x.endsWith('.css'))) {
  const css = read(f).replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)) point(f, m[2], 'url()', '/' + f, false, { load: true });
  for (const m of css.matchAll(/@import\s+(?:url\(\s*)?(['"])([^'"]+)\1/g)) point(f, m[2], '@import', '/' + f, false, { load: true });
}
for (const f of files.filter((x) => /\.(js|css|xml|txt|svg)$/.test(x))) {
  if (/\/v2\//.test(read(f))) bad(f, 'a /v2/ address (the pages moved out of /v2/)');
}

// ---- sitemap, robots, CNAME, hero frames
if (fileSet.has('sitemap.xml')) {
  const locs = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const want = pages.filter((f) => !noindexPages.has(f)).map((f) => SITE + urlOf(f));
  for (const w of want) if (!locs.includes(w)) bad('sitemap.xml', 'is missing ' + w);
  for (const l of locs) if (!want.includes(l)) bad('sitemap.xml', 'lists ' + l + ', which is not a page that search engines should see');
  if (new Set(locs).size !== locs.length) bad('sitemap.xml', 'lists a page twice');
}
if (fileSet.has('robots.txt')) {
  const robots = read('robots.txt');
  if (!robots.includes('Sitemap: ' + SITE + '/sitemap.xml')) bad('robots.txt', 'should point at ' + SITE + '/sitemap.xml');
  if (/^\s*Disallow:\s*\/\s*$/m.test(robots)) bad('robots.txt', 'blocks the whole site');
}
if (fileSet.has('CNAME') && read('CNAME').trim() !== HOST) bad('CNAME', 'says "' + read('CNAME').trim() + '" but the site address is ' + HOST);
for (const d of ['d', 'm']) {
  const n = files.filter((f) => f.startsWith('assets/film/' + d + '/')).length;
  if (n !== FRAMES) bad('assets/film/' + d, n + ' hero frames, expected ' + FRAMES);
}

// ---- the answer
const bytes = files.reduce((sum, f) => sum + fs.statSync(path.join(OUT, f)).size, 0);
console.log('Checked _site/ for ' + SITE + ': ' + pages.length + ' pages, ' + files.length + ' files, ' + (bytes / 1048576).toFixed(1) + ' MB.');
const list = [...new Set(problems)];
if (list.length) {
  console.log('\n' + list.length + ' problem' + (list.length === 1 ? '' : 's') + ':');
  for (const p of list) console.log('  - ' + p);
  process.exitCode = 1;
} else {
  console.log('All good. Nothing to fix.');
}
