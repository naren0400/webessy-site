/* Eleventy builds the site: the templates in _src/ become the pages in _site/.

       npm run build     build _site/
       npm run check     check the built _site/ (links, files, titles, sitemap) before it goes live
       npm start         build, then serve _site/ at http://localhost:8080 and rebuild on save

   Everything else (styles, scripts, fonts, pictures, the hero frames, icons and CNAME) is copied
   into _site/ unchanged, at the same addresses. Only what is built or copied into _site/ is ever
   published: GitHub Actions publishes _site/ and nothing else (.github/workflows/pages.yml). */

// Copied as they are. Folders are copied whole.
// 'assets' holds the site's css, js, fonts, hero film frames and pictures. CNAME names the custom domain.
const COPY = [
  'assets',
  'favicon.ico', 'favicon.svg', 'apple-touch-icon.png',
  'CNAME',
];

module.exports = function (eleventyConfig) {
  for (const item of COPY) eleventyConfig.addPassthroughCopy({ [item]: item });

  // A line that holds only a template tag leaves no empty line behind in the page.
  eleventyConfig.setNunjucksEnvironmentOptions({ trimBlocks: true, lstripBlocks: true });

  // The pages that go into sitemap.xml: every page except the ones that say noindex or have no address of
  // their own (the 404). In address order, so every build gives the same file.
  eleventyConfig.addCollection('sitemap', (api) => api.getAll()
    .filter((p) => /(\/|\.html)$/.test(p.url || '') && !p.data.noindex && p.data.canonical !== false)
    .sort((a, b) => a.url.localeCompare(b.url)));

  // A price inside a sentence from pricing.json ("Add-on ₹2,299 / mo") gets the odometer, like every other
  // price: the text is made safe first, then each rupee amount is wrapped. Use it as {{ text | odo | safe }}.
  const SAFE = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  eleventyConfig.addFilter('odo', (text) => String(text == null ? '' : text)
    .replace(/[&<>"']/g, (c) => SAFE[c])
    .replace(/₹[0-9][0-9,]*/g, (m) => `<span class="odo" data-odo>${m}</span>`));

  return {
    dir: { input: '_src', output: '_site', includes: '_includes', data: '_data' },
    templateFormats: ['njk'],
  };
};
