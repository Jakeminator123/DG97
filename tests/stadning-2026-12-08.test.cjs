const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const matter = require('gray-matter');
const { buildRoomOffersJsonLd } = require('../lib/lediga-rum-schema');
const { lastmodForPath, gitLastModified } = require('../lib/sitemap-lastmod');
const { getPosts } = require('../lib/posts');
const { DG97_SERVICES } = require('../lib/dg97-links');

const root = path.resolve(__dirname, '..');
const room = (overrides = {}) => ({ id: 8, sizeSqm: 25, sizeLabel: '25 kvm', monthlyPrice: 28750, availability: 'from', availableFrom: '2027-02-01', ...overrides });
const opts = { pageUrl: 'https://www.dg97.org/lediga-rum', sellerId: 'https://www.dg97.se/#localbusiness' };

test('room offers: ItemList with SEK prices excl. VAT, future rooms as PreOrder', () => {
  const list = buildRoomOffersJsonLd([room(), room({ id: 9, sizeSqm: 20, sizeLabel: '20 kvm', monthlyPrice: 24000, availability: 'now', availableFrom: null })], opts);
  assert.equal(list['@type'], 'ItemList');
  assert.equal(list.numberOfItems, 2);
  const [first, second] = list.itemListElement.map(entry => entry.item);
  assert.equal(first.price, 28750);
  assert.equal(first.priceCurrency, 'SEK');
  assert.equal(first.priceSpecification.valueAddedTaxIncluded, false);
  assert.equal(first.availability, 'https://schema.org/PreOrder');
  assert.equal(first.availabilityStarts, '2027-02-01');
  assert.equal(second.availability, 'https://schema.org/InStock');
  assert.equal('availabilityStarts' in second, false);
  assert.match(first.description, /exkl\. moms/);
  assert.equal(first.seller['@id'], opts.sellerId);
});

test('room offers: nothing is published for an empty or invalid list and no tenant data leaks', () => {
  assert.equal(buildRoomOffersJsonLd([], opts), null);
  assert.equal(buildRoomOffersJsonLd([room({ monthlyPrice: 0 })], opts), null);
  assert.equal(buildRoomOffersJsonLd(null, opts), null);
  assert.doesNotMatch(JSON.stringify(buildRoomOffersJsonLd([{ ...room(), kund: 'SECRET' }], opts)), /SECRET/);
});

test('sitemap lastmod: lediga-rum uses the data timestamp, other pages use git, fallback is the build time', () => {
  const buildTime = '2026-12-08T10:00:00.000Z';
  const git = () => '2026-11-20T09:00:00.000Z';
  assert.equal(lastmodForPath('/lediga-rum', { buildTime, dataTimestamp: '2026-12-08T09:30:00.000Z', git }), '2026-12-08T09:30:00.000Z');
  assert.equal(lastmodForPath('/lediga-rum', { buildTime, dataTimestamp: null, git }), '2026-11-20T09:00:00.000Z');
  assert.equal(lastmodForPath('/om-oss', { buildTime, git }), '2026-11-20T09:00:00.000Z');
  assert.equal(lastmodForPath('/om-oss', { buildTime, git: () => null }), buildTime);
  assert.equal(lastmodForPath('/okand-sida', { buildTime }), buildTime);
  assert.equal(gitLastModified(['x'], () => { throw new Error('no git'); }), null);
  assert.equal(gitLastModified(['x'], () => 'not a date'), null);
});

test('older price guide is a draft, redirected with 301 and no longer linked from published content', async () => {
  const { data } = matter.read(path.join(root, 'content/posts/vad-kostar-ett-kontorshotell-i-stockholm.md'));
  assert.equal(data.draft, true);
  assert.ok(!getPosts().some(post => post.slug === 'vad-kostar-ett-kontorshotell-i-stockholm'));
  const redirects = await require('../next.config.js').redirects();
  assert.deepEqual(redirects.map(item => [item.source, item.destination, item.statusCode]), [
    ['/blogg/vad-kostar-ett-kontorshotell-i-stockholm', '/blogg/vad-kostar-ett-kontorshotell-i-stockholm-2026', 301],
  ]);
  for (const post of getPosts()) {
    const { content } = matter.read(path.join(root, 'content/posts', `${post.slug}.md`));
    assert.doesNotMatch(content, /\/blogg\/vad-kostar-ett-kontorshotell-i-stockholm\)/, post.slug);
    assert.doesNotMatch(content, /blir lediga i november/, post.slug);
  }
  assert.doesNotMatch(fs.readFileSync(path.join(root, 'pages/lediga-rum.js'), 'utf8'), /stockholm"/);
});

test('thin guides are noindex but stay published, and the homepage points conference rooms to /lediga-rum', () => {
  const posts = getPosts();
  for (const slug of ['kaffe', 'kopiator', 'kopa-stolar', 'barnvakter-och-kontorshotell']) {
    assert.equal(posts.find(post => post.slug === slug)?.noindex, true, slug);
  }
  assert.ok(posts.filter(post => !post.noindex).length >= 28);
  assert.doesNotMatch(DG97_SERVICES.konferens.text, /planritning/);
  const home = fs.readFileSync(path.join(root, 'pages/index.js'), 'utf8');
  assert.match(home, /rum 22 och 23\) hittar ni på <Link href="\/lediga-rum"/);
  assert.doesNotMatch(home, /konferenstimmar/);
});