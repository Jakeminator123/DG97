import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const port = 3107;
const base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)], {
  env: { ...process.env, NODE_ENV: 'production', VERCEL: '1', ADMIN_USERNAME: 'smoke-admin', ADMIN_PASSWORD: 'smoke-password', ADMIN_SESSION_SECRET: 'smoke-only-secret-at-least-32-characters', GITHUB_TOKEN: '', OPENAI_API_KEY: '', REVALIDATE_SECRET: '' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let output = '';
server.stdout.on('data', chunk => { output += chunk; });
server.stderr.on('data', chunk => { output += chunk; });
const post = (body, cookie) => ({ method: 'POST', headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(body) });
const draftSlug = 'hur-martin-som-ar-utvecklare-och-startat-ett-foretagapp-for-plantor-kan-vinna-2-miljarder-pa-internetspel';
const initialSlugs = JSON.parse(fs.readFileSync('data/editorial-schedule.json', 'utf8')).initialBatch.slugs;
const require = createRequire(import.meta.url);
const { getRelatedPosts } = require('../lib/posts');
const { topicForPost, DG97_SERVICES } = require('../lib/dg97-links');
const { PRICE_ALLOWED_PATHS, DG97_BUSINESS, DEFAULT_OG_IMAGE } = require('../config/site');
const priceAllowed = path => PRICE_ALLOWED_PATHS.includes(path);
function checkGuide(html, path) {
  assert.match(html, /DG97 Kontorshotell/, `${path} hotel identity`);
  assert.match(html, /href="https:\/\/www\.dg97\.se(?:\/|"|\?)/, `${path} main-site link`);
  assert.match(html, /href="https:\/\/sajtmaskin\.se\/"/, `${path} site credit`);
  assert.match(html, /data-dg97-links="footer"/, `${path} footer links to dg97.se services`);
  const untagged = [...html.matchAll(/href="(https:\/\/(?:www\.)?dg97\.se[^"]*)"/g)].map(match => match[1]).filter(href => !href.includes('utm_source=dg97.org'));
  assert.deepEqual(untagged, [], `${path} every dg97.se link carries UTM`);
  assert.match(html, /Drottninggatan 97/, `${path} NAP street`);
  assert.match(html, /070-886 22 79/, `${path} NAP phone`);
  assert.match(html, /tel:\+46708862279/, `${path} official tel link`);
  assert.doesNotMatch(html, /0739 55 80 87|tel:\+46739558087/, `${path} no Jakob mobile`);
  assert.match(html, /hej@dg97\.se/, `${path} NAP email`);
  assert.match(html, /linkedin\.com\/company\/dg97/, `${path} LinkedIn sameAs`);
  assert.match(html, /facebook\.com\/Drottninggatan97/, `${path} Facebook sameAs`);
  if (priceAllowed(path)) {
    assert.match(html, /exkl\.\s*moms/, `${path} prices state exkl. moms`);
  } else {
    assert.doesNotMatch(html, /\b\d[\d\s.,]*\s*(?:kr|SEK)\b/, `${path} no fixed prices`);
  }
  assert.doesNotMatch(html, /agendo_loader|data-profile-id/, `${path} no separate booking integration`);
  assert.doesNotMatch(html, /01_kollage|kollage_oversikt/i, `${path} no AI collage`);
  const schemas = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/g)].map(match => JSON.parse(match[1]));
  assert.ok(schemas.some(schema => schema['@type'] === 'WebSite' && schema.url === 'https://www.dg97.org'), `${path} website schema`);
  assert.ok(schemas.some(schema => schema.publisher?.['@id'] === DG97_BUSINESS.schemaId && schema.publisher?.url === 'https://www.dg97.se'), `${path} publisher points to dg97.se LocalBusiness`);
  assert.ok(schemas.some(schema => schema['@type'] === 'LocalBusiness' && schema.url === 'https://www.dg97.se' && schema['@id'] === DG97_BUSINESS.schemaId), `${path} LocalBusiness points to dg97.se`);
  // /lediga-rum har ett ItemList med Offer (pris exkl. moms) för publicerade lediga rum; alla andra sidor saknar prisclaims.
  const forbidden = path === '/lediga-rum'
    ? /"(?:priceRange|aggregateRating|reviewCount|review|hasOfferCatalog)"|ReservationConfirmed|SearchAction/
    : /"(?:price|priceRange|aggregateRating|reviewCount|review|hasOfferCatalog)"|ReservationConfirmed|SearchAction/;
  assert.doesNotMatch(JSON.stringify(schemas), forbidden, `${path} no unsupported business claims`);
  if (!path.startsWith('/blogg/')) {
    assert.match(html, new RegExp(DEFAULT_OG_IMAGE.replace(/\//g, '\\/')), `${path} default og image`);
  }
}

try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (server.exitCode !== null) throw new Error(output);
    if (output.includes('Ready in')) { ready = true; break; }
    await delay(500);
  }
  assert.ok(ready, 'Production server must start');
  for (const path of ['/', '/om-oss', '/vara-foretag', '/galleri', '/fragor-och-svar', '/blogg', '/kontakt', '/lediga-rum', '/colocate', '/foretagsportal', '/medlemmar', '/admin']) {
    const response = await fetch(`${base}${path}`);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert.match(html, /https:\/\/www\.dg97\.org/, `${path} canonical domain`);
    if (['/admin', '/foretagsportal', '/medlemmar'].includes(path)) assert.match(html, /noindex, nofollow/);
    if (!['/admin', '/foretagsportal', '/medlemmar'].includes(path)) checkGuide(html, path);
    if (path === '/') {
      assert.match(html, /hero_reception_ekta_1600x900\.jpg/, 'homepage hero photo');
      assert.match(html, /href="\/lediga-rum"/, 'homepage links to vacancy overview');
      assert.match(html, /tel:\+46708862279/, 'homepage shows official phone');
      assert.match(html, /dg97-hero\.mp4|hero_reception_ekta_1600x900\.jpg/, 'homepage hero media');
    }
    if (path === '/galleri') {
      assert.match(html, /ekta_office_room\.jpg/, 'gallery uses brighter photos');
      assert.doesNotMatch(html, /01_kollage|kollage_oversikt/i, 'gallery excludes AI collage');
    }
    if (path === '/kontakt') {
      assert.match(html, /href="https:\/\/www\.dg97\.se\/kontakt\/\?utm_source=dg97\.org&amp;utm_medium=referral&amp;utm_campaign=kontakt/);
      assert.match(html, /<form\b/, 'Lead form is available');
      assert.match(html, /070-886 22 79/, 'official phone is listed');
      assert.match(html, /name="company"/, 'form collects company');
      assert.match(html, /name="sizeNeed"/, 'form collects size need');
    }
    if (path === '/lediga-rum') {
      assert.match(html, /canonical" href="https:\/\/www\.dg97\.org\/lediga-rum"/, 'self-referencing canonical');
      assert.match(html, /Senast uppdaterad/);
      assert.match(html, /data-listed-room="8"/);
      assert.match(html, /data-listed-room="9"/);
      assert.doesNotMatch(html, /data-listed-room="1"/, 'room 1 is not in the published list');
      assert.match(html, /28 750 kr\/mån exkl\. moms/);
      assert.match(html, /24 000 kr\/mån exkl\. moms/);
      assert.match(html, /Boka visning på dg97\.se/);
      assert.match(html, /<svg\b[^>]*aria-labelledby="dg97-plan-title/);
      assert.match(html, /data-room-id="8" data-available="true"/, 'room 8 is placed on the plan');
      assert.match(html, /data-room-id="1" data-available="false"/);
      assert.match(html, /data-room-id="9" data-available="true"/, 'room 9 is placed on the plan');
      for (const id of [22, 23]) {
        assert.match(html, new RegExp(`data-room-id="${id}" data-available="false"[^>]*data-room-category="conference"[^>]*data-room-type="konferensrum"`), `room ${id} is always a conference room, never an office vacancy`);
        assert.doesNotMatch(html, new RegExp(`data-listed-room="${id}"`), `conference room ${id} is never listed`);
      }
      assert.match(html, /Rum 22 och 23 · konferensrum – gratis för kontorshyresgäster/, 'legend names both conference rooms');
      assert.doesNotMatch(html, /hyrs inte ut/i, 'no contradictory "hyrs inte ut" text anywhere on the page');
      assert.match(html, /href="https:\/\/www\.dg97\.se\/konferensrum-vasastan\/\?utm_source=dg97\.org/, 'conference room links to dg97.se');
      assert.match(html, /Kontorsrum · kan hyras/, 'rentable offices are distinguished from current vacancies');
      assert.doesNotMatch(html, /Rum utanför ritningen/, 'all rooms are on the plan');
      assert.match(html, /data-plan-overview="true"/, 'plan uses the simplified vector overview');
      const ledigaSchemas = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/g)].map(match => JSON.parse(match[1]));
      const itemList = ledigaSchemas.find(schema => schema['@type'] === 'ItemList');
      assert.ok(itemList, 'lediga-rum has ItemList structured data');
      assert.ok(itemList.itemListElement.length >= 1, 'ItemList lists the published vacant rooms');
      for (const entry of itemList.itemListElement) {
        assert.equal(entry.item['@type'], 'Offer');
        assert.equal(entry.item.priceCurrency, 'SEK');
        assert.equal(entry.item.priceSpecification.valueAddedTaxIncluded, false, 'offer prices are exkl. moms');
        assert.ok(html.includes(`id="rum-${entry.item['@id'].split('#rum-')[1]}"`), 'offer id points at a room row');
      }
      assert.equal(itemList.itemListElement.length, (html.match(/data-listed-room=/g) || []).length, 'ItemList matches the visible table');
      assert.match(html, /aria-label="Zooma in"/, 'floor plan supports zoom');
      assert.match(html, /Information om valt rum/, 'floor plan has a persistent selection panel');
      // Datumberoende: efter 1 feb 2027 visas rummen som "ledigt nu".
      assert.match(html, /från 1 feb|ledigt från 1 februari|ledigt nu/);
      const planSvg = html.match(/<svg\b[^>]*aria-labelledby="dg97-plan-title[^"]*"[\s\S]*?<\/svg>/);
      assert.ok(planSvg, 'floor plan svg is present');
      assert.doesNotMatch(planSvg[0], /\d[\d\s.,]*\s*kr/, 'floor plan has no prices');
      assert.doesNotMatch(planSvg[0], /<text(?:\s|>)/, 'floor plan has no visible room numbers');
      assert.doesNotMatch(planSvg[0], /<image(?:\s|>)/, 'floor plan excludes the detailed raster drawing');
      assert.equal((planSvg[0].match(/data-room-id=/g) || []).length, 23, 'cropped overview preserves all 23 mapped rooms');
      assert.match(planSvg[0], /aria-haspopup="dialog"/, 'rooms open a photo preview');
    }
    if (path === '/blogg') {
      assert.match(html, /Sök bland guiderna/);
      assert.match(html, /Välj ämne/);
      for (const slug of initialSlugs) assert.ok(html.includes(`/blogg/${slug}`), `${slug} listed in the guide index`);
    }
    console.log(`OK ${path}`);
  }
  const protectedPortal = await fetch(`${base}/foretagsportal`, { redirect: 'manual' });
  assert.equal(protectedPortal.status, 307, 'member portal requires an actual session');
  assert.equal(protectedPortal.headers.get('location'), '/medlemmar');
  assert.equal((await fetch(`${base}/api/auth/admin/list-users`)).status, 404, 'auth proxy does not expose admin routes');
  assert.equal((await fetch(`${base}/api/office-assistant`)).status, 200, 'public assistant status is available');
  assert.equal((await fetch(`${base}/api/office-assistant`, post({ messages: [{ role: 'user', content: 'Hej' }] }))).status, 403, 'assistant rejects cross-origin requests');
  const planFeed = await fetch(`${base}/api/planritning`, { headers: { Origin: 'https://www.dg97.se' } });
  assert.ok([200, 503].includes(planFeed.status), 'public plan feed succeeds or fails closed');
  assert.equal(planFeed.headers.get('access-control-allow-origin'), '*', 'WordPress can read public facts');
  const planPayload = await planFeed.json();
  if (planFeed.status === 200) {
    assert.equal(planPayload.status, 'ok');
    assert.ok(planPayload.rooms.every(room => room.id >= 1 && room.id <= 21));
    assert.ok(planPayload.rooms.every(room => Object.keys(room).join(',') === 'id,area,available,date'));
  } else {
    assert.deepEqual(planPayload, { status: 'unavailable', rooms: [] });
  }
  assert.equal((await fetch(`${base}/api/planritning`, post({}))).status, 405);
  console.log('OK /api/planritning');
  const list = await fetch(`${base}/api/posts`).then(r => r.json());
  assert.ok(Array.isArray(list) && list.length > 0);
  assert.ok(!list.some(post => post.slug === draftSlug), 'Drafts are excluded from the public post list');
  const image = await fetch(`${base}/_next/image?url=%2Fimages%2Foffice_room.jpg&w=64&q=75`);
  assert.equal(image.status, 200, 'Image optimization must work after the sharp upgrade');
  assert.match(image.headers.get('content-type'), /image\//);
  for (const post of list) {
    const response = await fetch(`${base}/blogg/${post.slug}`);
    assert.equal(response.status, 200, post.slug);
    const html = await response.text();
    checkGuide(html, `/blogg/${post.slug}`);
    assert.match(html, /<figure/, `${post.slug} visible article image`);
    assert.match(html, /Läs vidare på samma tema/, `${post.slug} related guides`);
    assert.match(html, /utm_source=dg97\.org/, `${post.slug} attributable main-site links`);
    const topic = topicForPost(post);
    assert.match(html, new RegExp(`data-dg97-topic="${topic}"`), `${post.slug} topic box (${topic})`);
    assert.ok(html.includes(`href="${DG97_SERVICES[topic].href}?utm_source=dg97.org&amp;utm_medium=referral&amp;utm_campaign=artikel-${post.slug}`), `${post.slug} topic link`);
    for (const related of getRelatedPosts(post.slug)) {
      assert.ok(html.includes(`/blogg/${related.slug}`), `${post.slug} links to ${related.slug}`);
    }
  }
  assert.equal((await fetch(`${base}/blogg/${draftSlug}`)).status, 404, 'Draft page is unpublished');
  assert.equal((await fetch(`${base}/api/posts/${draftSlug}`)).status, 404, 'Draft API is unpublished');
  const sitemap = await fetch(`${base}/sitemap-0.xml`).then(response => response.text());
  assert.doesNotMatch(sitemap, new RegExp(draftSlug), 'Drafts are excluded from the sitemap');
  assert.match(sitemap, /https:\/\/www\.dg97\.org\/lediga-rum</, '/lediga-rum is in the sitemap');
  assert.doesNotMatch(sitemap, /2026-10-18T02:41/, 'sitemap lastmod is no longer frozen');
  const lastmods = new Set([...sitemap.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map(match => match[1]));
  assert.ok(lastmods.size > 3, 'sitemap lastmod differs between pages');
  for (const hidden of ['/colocate', '/blogg/kaffe', '/blogg/kopiator', '/blogg/kopa-stolar', '/blogg/barnvakter-och-kontorshotell']) {
    assert.ok(!sitemap.includes(`https://www.dg97.org${hidden}<`), `${hidden} (noindex) is not in the sitemap`);
    const noindexHtml = await fetch(`${base}${hidden}`).then(response => response.text());
    assert.match(noindexHtml, /name="robots" content="noindex, nofollow"/, `${hidden} is noindex`);
  }
  const oldGuide = await fetch(`${base}/blogg/vad-kostar-ett-kontorshotell-i-stockholm`, { redirect: 'manual' });
  assert.equal(oldGuide.status, 301, 'older price guide is permanently redirected');
  assert.equal(new URL(oldGuide.headers.get('location'), base).pathname, '/blogg/vad-kostar-ett-kontorshotell-i-stockholm-2026');
  for (const slug of initialSlugs) {
    assert.ok(list.some(post => post.slug === slug), `${slug} initial article is published`);
    assert.equal((await fetch(`${base}/api/posts/${slug}`)).status, 200, `${slug} public API`);
    assert.ok(sitemap.includes(`/blogg/${slug}</loc>`), `${slug} sitemap`);
  }
  assert.equal((await fetch(`${base}/blogg/this-post-does-not-exist`)).status, 404);
  assert.equal((await fetch(`${base}/api/posts`, post({}))).status, 405);
  assert.equal((await fetch(`${base}/api/contact`, post({}))).status, 503);
  assert.equal((await fetch(`${base}/api/revalidate-lediga-rum`, post({}))).status, 503, 'revalidate route is off without REVALIDATE_SECRET');
  assert.equal((await fetch(`${base}/api/revalidate-lediga-rum`)).status, 405);
  assert.equal((await fetch(`${base}/api/newsletter/subscribe`, post({ email: 'test@example.org' }))).status, 503);
  assert.equal((await fetch(`${base}/api/posts/create`, post({}))).status, 401);
  const forged = `admin_token=${Buffer.from('smoke-admin:1').toString('base64')}`;
  assert.equal((await fetch(`${base}/api/admin/blog`, { headers: { Cookie: forged } })).status, 401);
  assert.equal((await fetch(`${base}/api/admin/auth`, post({ username: 'smoke-admin', password: 'wrong' }))).status, 401);
  const login = await fetch(`${base}/api/admin/auth`, post({ username: 'smoke-admin', password: 'smoke-password' }));
  assert.equal(login.status, 200);
  const setCookie = login.headers.get('set-cookie');
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /Secure/);
  const cookie = setCookie.split(';')[0];
  assert.equal((await fetch(`${base}/api/admin/auth`, { headers: { Cookie: cookie } }).then(r => r.json())).authenticated, true);
  assert.equal((await fetch(`${base}/api/admin/blog`, { headers: { Cookie: cookie } })).status, 200);
  assert.equal((await fetch(`${base}/api/admin/blog?slug=..%2F..%2Fpackage`, { headers: { Cookie: cookie } })).status, 400);
  for (const path of ['blog', 'scheduler', 'scheduler/run', 'generate', 'content', 'images', 'newsletter']) {
    assert.equal((await fetch(`${base}/api/admin/${path}`, post({}, cookie))).status, 503, path);
  }
  assert.equal((await fetch(`${base}/api/posts/create`, post({}, cookie))).status, 503);
  console.log(`Smoke checks passed, including ${list.length} blog posts, authentication and paused APIs.`);
} catch (error) {
  console.error(output);
  throw error;
} finally {
  server.kill();
}
