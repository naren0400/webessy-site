/* Eleventy builds the site: the templates in _src/ become the pages in _site/.

       npm run build     build _site/ and check it
       npm start         build, then serve _site/ at http://localhost:8080 and rebuild on save

   Everything else (styles, scripts, fonts, pictures, the hero frames, icons and the few
   server files) is copied into _site/ unchanged, at the same addresses as before. */

// Copied as they are. Folders are copied whole.
// 'assets' is the redesign (v2): its css, js, fonts, film frames and pictures.
// The other folders belong to the old site, which stays until launch.
const COPY = [
  'assets',
  'css', 'js', 'fonts', 'images', 'frames',
  'favicon.ico', 'favicon.svg', 'apple-touch-icon.png',
  'robots.txt', 'sitemap.xml', 'CNAME', '.htaccess',
];

module.exports = function (eleventyConfig) {
  for (const item of COPY) eleventyConfig.addPassthroughCopy({ [item]: item });

  // A line that holds only a template tag leaves no empty line behind in the page.
  eleventyConfig.setNunjucksEnvironmentOptions({ trimBlocks: true, lstripBlocks: true });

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
