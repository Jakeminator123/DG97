// Riktiga lastmod-datum till sitemapen (i stället för ett fryst datum på alla sidor).
// - Artiklar: modifiedDate/date ur frontmatter (sätts i next-sitemap.config.js).
// - /lediga-rum: tidsstämpeln för datat som hämtades vid bygget (Tillgänglighet DG97).
// - Övriga sidor: senaste git-commit som rörde sidans källfil. Saknas git (eller historik)
//   används byggtidpunkten, aldrig ett påhittat datum.
const { execFileSync } = require('node:child_process');

const PAGE_SOURCES = {
  '/': ['pages/index.js'],
  '/om-oss': ['pages/om-oss.js'],
  '/vara-foretag': ['pages/vara-foretag.js'],
  '/galleri': ['pages/galleri.js'],
  '/fragor-och-svar': ['pages/fragor-och-svar.js'],
  '/kontakt': ['pages/kontakt.js'],
  '/blogg': ['pages/blogg/index.js'],
  '/lediga-rum': ['pages/lediga-rum.js'],
};

function gitLastModified(files, run = execFileSync) {
  try {
    const out = String(run('git', ['log', '-1', '--format=%cI', '--', ...files], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })).trim();
    return Number.isNaN(Date.parse(out)) ? null : new Date(out).toISOString();
  } catch {
    return null;
  }
}

function isoOrNull(value) {
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

// ctx: { dataTimestamp, buildTime, git } (git kan ersättas i test)
function lastmodForPath(path, ctx = {}) {
  const buildTime = ctx.buildTime || new Date().toISOString();
  if (path === '/lediga-rum') {
    const data = isoOrNull(ctx.dataTimestamp);
    if (data) return data;
  }
  const files = PAGE_SOURCES[path];
  if (files) return (ctx.git || gitLastModified)(files) || buildTime;
  return buildTime;
}

module.exports = { PAGE_SOURCES, gitLastModified, lastmodForPath };