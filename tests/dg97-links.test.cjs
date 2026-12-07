const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  referralUrl, tagDg97LinksInHtml, topicForPost, servicesFor, DG97_SERVICES, slugifyCampaign,
} = require('../lib/dg97-links');
const { getPosts } = require('../lib/posts');

test('referralUrl adds utm_source, utm_medium and utm_campaign to dg97.se links', () => {
  const url = new URL(referralUrl('https://www.dg97.se/konferensrum-vasastan/', 'lediga-rum'));
  assert.equal(url.origin + url.pathname, 'https://www.dg97.se/konferensrum-vasastan/');
  assert.equal(url.searchParams.get('utm_source'), 'dg97.org');
  assert.equal(url.searchParams.get('utm_medium'), 'referral');
  assert.equal(url.searchParams.get('utm_campaign'), 'lediga-rum');
  assert.equal(url.searchParams.has('utm_content'), false);
});

test('referralUrl keeps existing query, sets optional utm_content and is idempotent', () => {
  const once = referralUrl('https://www.dg97.se/kontakt/?rum=11', 'Planritning', 'Rum 11');
  const twice = referralUrl(once, 'Planritning', 'Rum 11');
  assert.equal(once, twice);
  const url = new URL(once);
  assert.equal(url.searchParams.get('rum'), '11');
  assert.equal(url.searchParams.get('utm_campaign'), 'planritning');
  assert.equal(url.searchParams.get('utm_content'), 'rum-11');
});

test('referralUrl leaves non-dg97.se links untouched', () => {
  for (const href of ['https://www.dg97.org/lediga-rum', '/lediga-rum', 'mailto:hej@dg97.se',
    'tel:+46708862279', 'https://evil-dg97.se/', 'http://www.dg97.se/']) {
    assert.equal(referralUrl(href, 'x'), href);
  }
});

test('campaign names are normalised to url-safe slugs', () => {
  assert.equal(slugifyCampaign('Artikel: Möten & kaffe'), 'artikel-moten-kaffe');
  assert.equal(slugifyCampaign(''), 'okand');
});

test('tagDg97LinksInHtml tags dg97.se links in rendered markdown only', () => {
  const html = '<p><a href="https://www.dg97.se/kontakt/">Kontakt</a> <a href="https://example.org/">X</a> <a href="/lediga-rum">Y</a></p>';
  const tagged = tagDg97LinksInHtml(html, 'artikel-kaffe');
  assert.match(tagged, /href="https:\/\/www\.dg97\.se\/kontakt\/\?utm_source=dg97\.org&amp;utm_medium=referral&amp;utm_campaign=artikel-kaffe"/);
  assert.match(tagged, /href="https:\/\/example\.org\/"/);
  assert.match(tagged, /href="\/lediga-rum"/);
});

test('topic matching sends address/post articles to företagsadress', () => {
  assert.equal(topicForPost({ slug: 'foretagsadress-for-enskild-firma', title: 'Behöver du en företagsadress?' }), 'adress');
  assert.equal(topicForPost({ slug: 'ta-emot-post', title: 'Post och paket på kontoret' }), 'adress');
  assert.equal(topicForPost({ slug: 'x', title: 'Y', tags: ['posthantering'] }), 'adress');
});

test('topic matching sends meeting/conference articles to konferensrum', () => {
  assert.equal(topicForPost({ slug: 'motesrum-for-kundmoten', title: 'Ett bra kundmöte börjar innan någon sätter sig' }), 'konferens');
  assert.equal(topicForPost({ slug: 'planera-workshop-pa-kontoret', title: 'En workshop som leder vidare' }), 'konferens');
  assert.equal(topicForPost({ slug: 'digitala-moten-fran-kontoret', title: 'Digitala möten: testa platsen' }), 'konferens');
  assert.equal(topicForPost({ slug: 'x', title: 'Hyra konferensrum i Stockholm' }), 'konferens');
});

test('everything else goes to kontorshotell, and frontmatter dg97Topic wins', () => {
  assert.equal(topicForPost({ slug: 'kaffe', title: 'Kök och fikapauser på det delade kontoret' }), 'kontor');
  assert.equal(topicForPost({ slug: 'kopa-stolar', title: 'Möblerna att prova under en kontorsvisning' }), 'kontor');
  assert.equal(topicForPost({ slug: 'motivation', title: 'Motivation' }), 'kontor');
  assert.equal(topicForPost({ slug: 'kaffe', title: 'Kaffe', dg97Topic: 'konferens' }), 'konferens');
  assert.equal(topicForPost({ slug: 'kaffe', title: 'Kaffe', dg97Topic: 'okant' }), 'kontor');
  assert.equal(topicForPost(), 'kontor');
});

test('every published article gets a valid topic', () => {
  const posts = getPosts();
  assert.ok(posts.length > 0);
  for (const post of posts) {
    assert.ok(DG97_SERVICES[topicForPost(post)], post.slug);
  }
});

test('servicesFor puts the primary service first and links to the agreed dg97.se pages', () => {
  assert.deepEqual(servicesFor('konferens').map(item => item.key), ['konferens', 'kontor', 'adress']);
  assert.deepEqual(servicesFor().map(item => item.key), ['kontor', 'adress', 'konferens']);
  assert.equal(DG97_SERVICES.kontor.href, 'https://www.dg97.se/kontorshotell-vasastan/');
  assert.equal(DG97_SERVICES.adress.href, 'https://www.dg97.se/foretagsadress-stockholm/');
  assert.equal(DG97_SERVICES.konferens.href, 'https://www.dg97.se/konferensrum-vasastan/');
});

test('service prices match the agreed facts and always say exkl. moms', () => {
  assert.equal(DG97_SERVICES.kontor.price, '1 200 kr/kvm/mån exkl. moms');
  assert.match(DG97_SERVICES.adress.price, /^500 kr\/mån exkl\. moms/);
  assert.match(DG97_SERVICES.adress.price, /posthantering 895 kr\/mån exkl\. moms för adresskunder$/);
  assert.equal(DG97_SERVICES.konferens.price, 'Gratis för kontorshyresgäster · externa kunder 500 kr/h exkl. moms');
});
