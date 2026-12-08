const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  formatMonthlyRent, formatSqm, parseCsv, parseFeedRows, loadLedigaRumSnapshot, toPublicSnapshot, getLedigaRum,
} = require('../lib/lediga-rum');
const fallback = require('../data/lediga-rum.json');

const sampleCsv = fs.readFileSync(
  path.join(__dirname, 'fixtures/tillganglighet-publik.sample.csv'), 'utf8'
);
const october = new Date('2026-10-03T12:00:00+02:00');
const december = new Date('2026-12-01T12:00:00+01:00');

test('sample CSV publishes only available and publishable rooms', () => {
  const rooms = parseFeedRows(parseCsv(sampleCsv), october);
  assert.deepEqual(rooms.map(room => room.id), [19, 21, 10]);
  assert.ok(!rooms.some(room => room.id === 1));
  assert.equal(rooms.find(room => room.id === 19).availability, 'from');
  assert.equal(rooms.find(room => room.id === 19).availabilityLabel, 'ledigt från 1 november 2026');
  assert.equal(rooms.find(room => room.id === 10).monthlyLabel, '16 200 kr/mån exkl. moms');
  assert.equal(rooms.find(room => room.id === 21).planStatusLabel, 'från 15 nov');
  assert.equal(rooms.find(room => room.id === 10).onPlan, true);
  assert.equal(rooms.find(room => room.id === 19).onPlan, true);
  assert.equal(rooms.find(room => room.id === 21).onPlan, true);
});

test('past or empty ledigt_fran becomes ledigt nu in Stockholm time', () => {
  const csv = [
    'rum,kvm,status,ledigt_fran,pris_exkl_moms,available,publish',
    '9,13.5,ledigt,,16200,true,true',
    '18,10,ledigt från,2026-11-01,12000,true,true',
  ].join('\n');
  const nowRooms = parseFeedRows(parseCsv(csv), december);
  assert.equal(nowRooms.find(room => room.id === 9).availabilityLabel, 'ledigt nu');
  assert.equal(nowRooms.find(room => room.id === 18).availabilityLabel, 'ledigt nu');
});

test('trailing spaces and Swedish decimals are accepted', () => {
  // Live sheet uses dot-decimal. Unquoted 13,5 would split into extra CSV columns.
  const liveStyle = 'rum, kvm, status, ledigt_fran, pris_exkl_moms, available, publish \n9,13.5,ledigt från,2026-11-30,16200,true ,true \n';
  const rooms = parseFeedRows(parseCsv(liveStyle), october);
  assert.equal(rooms[0].id, 9);
  assert.equal(rooms[0].sizeSqm, 13.5);
});

test('empty or invalid CSV is rejected so the page can fall back', () => {
  assert.throws(() => parseCsv(''), /Empty CSV/);
  assert.throws(() => parseCsv('rum,kvm\n1,12'), /missing required columns/);
  assert.throws(() => parseFeedRows(parseCsv(
    'rum,kvm,status,ledigt_fran,pris_exkl_moms,available,publish\n9,13.5,ledigt,not-a-date,16200,true,true'
  ), october), /ledigt_fran/);
});

test('broken feed falls back to local vacancy data', async () => {
  const snapshot = await loadLedigaRumSnapshot({
    now: october,
    fetchCsv: async () => { throw new Error('network down'); },
  });
  assert.equal(snapshot.source, 'fallback');
  assert.match(snapshot.updatedLabel, /Senast uppdaterad/);
  assert.deepEqual(snapshot.rooms.map(room => room.id), [8, 9]);
  assert.ok(snapshot.feedError);
  assert.equal('feedError' in toPublicSnapshot(snapshot), false);
});

test('HTML error page or empty body falls back instead of failing the build', async () => {
  const empty = await loadLedigaRumSnapshot({ now: october, fetchCsv: async () => '' });
  const html = await loadLedigaRumSnapshot({
    now: october,
    fetchCsv: async () => '<html><body>Sign in</body></html>',
  });
  assert.equal(empty.source, 'fallback');
  assert.equal(html.source, 'fallback');
});

test('successful empty feed is kept, not replaced by fallback', async () => {
  const csv = 'rum,kvm,status,ledigt_fran,pris_exkl_moms,available,publish\n1,12,ledigt,2027-01-01,14400,true,false\n';
  const snapshot = await loadLedigaRumSnapshot({ now: october, fetchCsv: async () => csv });
  assert.equal(snapshot.source, 'feed');
  assert.equal(snapshot.rooms.length, 0);
});

test('successful feed is used instead of fallback', async () => {
  const snapshot = await loadLedigaRumSnapshot({
    now: october,
    fetchCsv: async () => sampleCsv,
  });
  assert.equal(snapshot.source, 'feed');
  assert.equal(snapshot.roomsOffPlan.length, 0);
  assert.deepEqual(snapshot.roomsOnPlan.map(room => room.id), [19, 21, 10]);
  assert.ok(snapshot.plan.rooms.some(room => room.rum === 10));
  assert.ok(snapshot.plan.rooms.some(room => room.rum === 19));
});

test('fallback file still never lists room 1 and formats prices with exkl. moms', () => {
  const snapshot = getLedigaRum(october);
  assert.ok(!fallback.rooms.some(room => room.id === 1));
  assert.ok(!snapshot.rooms.some(room => room.id === 1));
  assert.equal(formatSqm(13.5), '13,5 kvm');
  assert.equal(formatMonthlyRent(8400), '8 400 kr/mån exkl. moms');
  for (const room of fallback.rooms) {
    const { pricePerSqm, pricePerSqmOver24, largeFromSqm } = fallback.pricingModel;
    const perSqm = room.sizeSqm > largeFromSqm ? pricePerSqmOver24 : pricePerSqm;
    assert.equal(room.monthlyPrice, Math.round(room.sizeSqm * perSqm));
  }
});

test('plan follows dg97.se: 21 offices (1–21) plus two conference rooms (22 and 23)', () => {
  const plan = require('../data/plan-rooms.json');
  assert.deepEqual(plan.rooms.map(room => room.rum), Array.from({ length: 23 }, (_, index) => index + 1));
  assert.deepEqual(plan.roomsNotOnPlan, []);
  assert.deepEqual(plan.conferenceRooms, [22, 23]);
  assert.deepEqual(plan.rooms.filter(room => room.type === 'kontor').map(room => room.rum), Array.from({ length: 21 }, (_, index) => index + 1));
  assert.equal(plan.rooms.find(room => room.rum === 22).type, 'konferensrum');
  assert.equal(plan.rooms.find(room => room.rum === 22).name, 'Konferensrum vid rum 21');
  assert.equal(plan.rooms.find(room => room.rum === 23).type, 'konferensrum');
  assert.equal(plan.rooms.find(room => room.rum === 23).name, 'Konferensrum vid rum 8 och 9');
  // dg97.se draws room 5 over the two old shapes 5 and 6 (34 kvm in dg97.se's feed).
  assert.equal(plan.rooms.find(room => room.rum === 5).points, '387,47 478,47 478,100 387,100');
  assert.equal(plan.rooms.find(room => room.rum === 23).points, '452,170 489,170 489,219 452,219');
  assert.equal(plan.viewBox, '0 0 582 609');
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'public', plan.image.src)));
  for (const room of plan.rooms) {
    assert.ok(room.polygon.length >= 3, `room ${room.rum} polygon`);
    for (const [x, y] of room.polygon) {
      assert.ok(x >= 0 && x <= 582 && y >= 0 && y <= 609, `room ${room.rum} inside image`);
    }
  }
});

test('conference room 23 is never listed as vacant, even if the feed says so', () => {
  const csv = [
    'rum,kvm,status,ledigt_fran,pris_exkl_moms,available,publish',
    '23,20,ledigt nu,,24000,true,true',
    '21,10,ledigt nu,,12000,true,true',
    '22,,upptaget,,0,false,true',
  ].join('\n');
  const rooms = parseFeedRows(parseCsv(csv), october);
  assert.deepEqual(rooms.map(room => room.id), [21]);
  assert.equal(rooms[0].onPlan, true);
  assert.equal(rooms[0].monthlyLabel, '12 000 kr/mån exkl. moms');
});
