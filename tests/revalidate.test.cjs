const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { handleRevalidate, secretMatches, tokenFromRequest, REVALIDATE_PATH } = require('../lib/revalidate');

const SECRET = 'test-only-revalidate-secret-0123456789abcdef';
const req = (method = 'POST', authorization = `Bearer ${SECRET}`) => ({ method, headers: authorization ? { authorization } : {} });
const res = (revalidate = async () => {}) => ({
  headers: {}, revalidated: [],
  setHeader(name, value) { this.headers[name] = value; },
  status(code) { this.code = code; return this; },
  json(body) { this.body = body; return this; },
  async revalidate(pathname) { this.revalidated.push(pathname); return revalidate(pathname); },
});

test('valid secret revalidates exactly /lediga-rum', async () => {
  const response = res();
  await handleRevalidate(req(), response, { secret: SECRET, now: () => new Date('2026-12-07T12:00:00Z') });
  assert.equal(response.code, 200);
  assert.deepEqual(response.revalidated, ['/lediga-rum']);
  assert.equal(REVALIDATE_PATH, '/lediga-rum');
  assert.deepEqual(response.body, { revalidated: true, path: '/lediga-rum', at: '2026-12-07T12:00:00.000Z' });
  assert.equal(response.headers['Cache-Control'], 'no-store');
});

test('missing or short secret disables the route without touching the page', async () => {
  for (const secret of [undefined, '', 'short']) {
    const response = res();
    await handleRevalidate(req(), response, { secret });
    assert.equal(response.code, 503);
    assert.deepEqual(response.revalidated, []);
  }
});

test('short secret with exclamation marks works via Authorization: Bearer header', async () => {
  // Jakobs valda REVALIDATE_SECRET är 11 tecken och innehåller "!". Headern skickas rå
  // (inte i query-strängen), så "!" behöver ingen URL-kodning.
  const SHORT = ['Ab', '!!', 'cdefghi'].join('');
  assert.equal(SHORT.length, 11);
  const ok = res();
  await handleRevalidate(req('POST', `Bearer ${SHORT}`), ok, { secret: SHORT, now: () => new Date('2026-12-07T12:00:00Z') });
  assert.equal(ok.code, 200);
  assert.deepEqual(ok.revalidated, ['/lediga-rum']);
  const bad = res();
  await handleRevalidate(req('POST', 'Bearer Ab!!cdefghj'), bad, { secret: SHORT });
  assert.equal(bad.code, 401);
});
test('wrong secret, missing header and query-string secrets are rejected', async () => {
  for (const request of [req('POST', 'Bearer wrong'), req('POST', null), { method: 'POST', headers: {}, query: { secret: SECRET } }]) {
    const response = res();
    await handleRevalidate(request, response, { secret: SECRET });
    assert.equal(response.code, 401);
    assert.deepEqual(response.revalidated, []);
  }
});

test('only POST is allowed', async () => {
  const response = res();
  await handleRevalidate(req('GET'), response, { secret: SECRET });
  assert.equal(response.code, 405);
  assert.equal(response.headers.Allow, 'POST');
  assert.deepEqual(response.revalidated, []);
});

test('revalidation errors return 500 without leaking details', async () => {
  const response = res(async () => { throw new Error('PRIVATE_SHEET_URL'); });
  await handleRevalidate(req(), response, { secret: SECRET });
  assert.equal(response.code, 500);
  assert.doesNotMatch(JSON.stringify(response.body), /PRIVATE_SHEET_URL/);
});

test('secret comparison and bearer parsing', () => {
  assert.equal(secretMatches(SECRET, SECRET), true);
  assert.equal(secretMatches(`${SECRET}x`, SECRET), false);
  assert.equal(secretMatches(null, SECRET), false);
  assert.equal(tokenFromRequest({ headers: { authorization: `Bearer ${SECRET}` } }), SECRET);
  assert.equal(tokenFromRequest({ headers: { authorization: SECRET } }), null);
});

test('hourly GitHub Actions workflow calls the route and skips cleanly without a secret', () => {
  const workflow = fs.readFileSync(path.join(__dirname, '..', '.github/workflows/revalidate-lediga-rum.yml'), 'utf8');
  assert.match(workflow, /cron: '\d{1,2} \* \* \* \*'/);
  assert.match(workflow, /workflow_dispatch/);
  assert.match(workflow, /secrets\.REVALIDATE_SECRET/);
  assert.match(workflow, /\/api\/revalidate-lediga-rum/);
  assert.match(workflow, /Authorization: Bearer/);
  assert.match(workflow, /exit 0/);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'pages/lediga-rum.js'), 'utf8'), /revalidate: LEDIGA_RUM_REVALIDATE_SECONDS/);
});
