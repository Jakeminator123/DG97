const { test } = require('node:test');
const assert = require('node:assert/strict');
const { LEDIGA_RUM_FAQ } = require('../lib/lediga-rum-faq');
const { DG97_SERVICES } = require('../lib/dg97-links');

// Siffror som får förekomma: priser, rumsantal, adress och telefon.
const ALLOWED_NUMBERS = new Set(['1 200', '500', '895', '21', '1', '22', '23', '97', '113 60', '070-886 22 79', '16', '20']);

test('FAQ uses only agreed facts and states exkl. moms for every price', () => {
  assert.ok(LEDIGA_RUM_FAQ.length >= 4);
  for (const { question, answer } of LEDIGA_RUM_FAQ) {
    const numbers = answer.match(/\d{3}-\d{3} \d{2} \d{2}|\d+(?: \d{2,3})*/g) || [];
    for (const number of numbers) assert.ok(ALLOWED_NUMBERS.has(number), `${question}: ${number}`);
    // Varje "kr/<enhet>" måste direkt följas av "exkl. moms".
    assert.doesNotMatch(answer, /kr\/(?=([a-zåäö/]+))\1(?! exkl\. moms)/i, question);
    assert.doesNotMatch(answer, /recension|betyg|stjärn|\d+ ?%/i);
  }
});

test('FAQ answers lead with the answer and match the agreed prices', () => {
  const byQuestion = Object.fromEntries(LEDIGA_RUM_FAQ.map(item => [item.question, item.answer]));
  assert.match(byQuestion['Vad kostar ett kontorsrum hos DG97?'], /^1 200 kr\/kvm\/mån exkl\. moms\./);
  assert.match(byQuestion['Vad kostar konferensrummen?'], /^För kontorshyresgäster är konferensrummen gratis – allt ingår\. Externa kunder betalar 500 kr\/h exkl\. moms\./);
  assert.match(byQuestion['Kan jag ha bara en företagsadress hos DG97?'], /^Ja, .*500 kr\/mån exkl\. moms.*895 kr\/mån exkl\. moms/);
  assert.match(byQuestion['Hur många kontorsrum finns det på DG97?'], /^21 kontorsrum, rum 1–21\. Rum 22 och 23 är DG97:s två konferensrum, och de är gratis för kontorshyresgäster/);
  for (const item of LEDIGA_RUM_FAQ) {
    if (item.link) assert.ok(DG97_SERVICES[item.link.service], item.question);
  }
});
