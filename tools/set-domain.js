/* The site's address, written down in one place: SITE below.

   Everything reads it when the site is built: the pages (canonical address, link previews),
   sitemap.xml and robots.txt (_src/_data/site.js reads this file). So nothing is patched into
   files any more. To change the address:

       1. edit SITE below,
       2. put the same domain (no https://) in the CNAME file,
       3. run  node tools/set-domain.js  to check both,
       4. in GitHub: Settings -> Pages -> Custom domain.

   Nothing on the site runs this file; it is only a helper for you. */

const SITE = 'https://webessy.com'; // https://, then the domain, no slash at the end

const fs = require('fs');
const path = require('path');

if (!/^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(SITE)) {
  console.error('SITE must look like https://example.com (https, the domain, no slash at the end). Now: ' + SITE);
  process.exit(1);
}

const host = SITE.replace('https://', '');
const cname = path.join(__dirname, '..', 'CNAME');
const found = fs.existsSync(cname) ? fs.readFileSync(cname, 'utf8').trim() : '(no CNAME file)';

console.log('Address in this file: ' + SITE);
console.log('CNAME file:           ' + found);

if (found !== host) {
  console.error('\nThey do not match. Make the CNAME file say exactly: ' + host);
  process.exit(1);
}

console.log('\nOK. The pages, sitemap.xml and robots.txt use ' + SITE + ' the next time the site is built.');
