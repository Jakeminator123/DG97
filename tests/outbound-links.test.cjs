const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

function sourceFiles(dir) {
  return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap(entry => {
    const relative = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(relative);
    return entry.name.endsWith('.js') ? [relative] : [];
  });
}

// Alla länkar från dg97.org till dg97.se ska gå via referralUrl() så att de får UTM.
test('components and pages never link to dg97.se without referralUrl', () => {
  const offenders = [];
  for (const file of [...sourceFiles('components'), ...sourceFiles('pages')]) {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    const patterns = [
      /href="https:\/\/(?:www\.)?dg97\.se/,
      /href=\{DG97_[A-Z_]*URL\}/,
      /href=\{`\$\{DG97_URL\}/,
      /primaryHref=\{?["'`]https:\/\/(?:www\.)?dg97\.se/,
    ];
    for (const pattern of patterns) {
      if (pattern.test(source)) offenders.push(`${file}: ${pattern}`);
    }
  }
  assert.deepEqual(offenders, []);
});

test('Dg97Links builds every href with referralUrl and only shows prices when asked', () => {
  const source = fs.readFileSync(path.join(root, 'components/Dg97Links.js'), 'utf8');
  const hrefs = source.match(/href=\{[^}]+\}/g) || [];
  assert.ok(hrefs.length >= 3);
  for (const href of hrefs) assert.match(href, /href=\{href\(/, href);
  assert.match(source, /const href = service => referralUrl\(service\.href, campaign, service\.key\)/);
  assert.match(source, /showPrices \? /);
  assert.match(source, /showPrices = false/);
});

test('footer, start page, lediga-rum and articles use the shared Dg97Links component', () => {
  const uses = {
    'components/Footer.js': /<Dg97Links variant="footer" campaign="footer"/,
    'pages/index.js': /<Dg97Links[\s\S]*?campaign="startsida"/,
    'pages/lediga-rum.js': /<Dg97Links[\s\S]*?campaign="lediga-rum"[\s\S]*?showPrices/,
    'pages/blogg/[slug].js': /<Dg97Links variant="article" primary=\{post\.topic\}/,
  };
  for (const [file, pattern] of Object.entries(uses)) {
    assert.match(fs.readFileSync(path.join(root, file), 'utf8'), pattern, file);
  }
  // Priser bara där de är godkända (smoke-testet förbjuder priser på övriga sidor).
  for (const file of ['components/Footer.js', 'pages/index.js', 'pages/blogg/[slug].js']) {
    assert.doesNotMatch(fs.readFileSync(path.join(root, file), 'utf8'), /<Dg97Links[^>]*showPrices/, file);
  }
});
