const { lastmodForPath } = require('./lib/sitemap-lastmod');

// /lediga-rum får lastmod från datat som hämtades vid bygget. Faller feeden tillbaka används byggtiden.
async function dataTimestamp() {
  try {
    const { loadLedigaRumSnapshot } = require('./lib/lediga-rum');
    const snapshot = await loadLedigaRumSnapshot();
    return snapshot.source === 'feed' ? snapshot.generatedAt : null;
  } catch {
    return null;
  }
}

/** @type {import('next-sitemap').IConfig} */
module.exports = {
  siteUrl: require('./config/site').GUIDE_URL,
  generateRobotsTxt: true,
  trailingSlash: false,
  transform: async (config, path) => {
    // Artiklar: lastmod från frontmatter; noindex-artiklar utesluts helt.
    if (path.startsWith('/blogg/')) {
      const post = require('./lib/posts').getPosts().find(item => `/blogg/${item.slug}` === path);
      if (post?.noindex) return null;
      if (post) {
        return { loc: path, changefreq: config.changefreq, priority: config.priority, lastmod: post.modifiedDate || post.date || undefined, alternateRefs: config.alternateRefs ?? [] };
      }
    }
    const buildTime = new Date().toISOString();
    const timestamp = path === '/lediga-rum' ? await dataTimestamp() : null;
    return {
      loc: path,
      changefreq: config.changefreq,
      priority: config.priority,
      lastmod: lastmodForPath(path, { buildTime, dataTimestamp: timestamp }),
      alternateRefs: config.alternateRefs ?? [],
    };
  },
  // Artiklar med noindex hålls utanför sitemapen.
  additionalPaths: async () => require('./lib/posts').getPosts().filter(post => !post.noindex).map(post => ({ loc: `/blogg/${post.slug}`, lastmod: post.modifiedDate || post.date || undefined })),
  exclude: [
    '/admin',
    '/api/*',
    '/foretagsportal',
    '/404',
    '/500',
    '/loading',
    '/medlemmar', // separat kontoinloggning, noindex
    '/colocate', // tunn och olänkad sida, noindex
    '/sitemap.xml',
    '/sitemap-*.xml',
    '/server-sitemap.xml',
  ],
  robotsTxtOptions: {
    policies: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/foretagsportal'] }],
    // next-sitemap lägger automatiskt in Sitemap-länk baserat på siteUrl
  },
};

