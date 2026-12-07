// On-demand-revalidering av /lediga-rum. Anropas varje timme av
// .github/workflows/revalidate-lediga-rum.yml. Skyddas av REVALIDATE_SECRET.
// Utan hemlighet svarar routen 503 och sidan uppdateras som förut via ISR
// (revalidate: 3600) – bygget och sajten fungerar alltså även utan den.
const { createHash, timingSafeEqual } = require('node:crypto');

const REVALIDATE_PATH = '/lediga-rum';
const MIN_SECRET_LENGTH = 32;

function digest(value) {
  return createHash('sha256').update(String(value)).digest();
}

function secretMatches(provided, expected) {
  if (typeof provided !== 'string' || typeof expected !== 'string' || !provided || !expected) return false;
  return timingSafeEqual(digest(provided), digest(expected));
}

function tokenFromRequest(req) {
  const header = req?.headers?.authorization;
  if (typeof header === 'string' && header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

async function handleRevalidate(req, res, { secret = process.env.REVALIDATE_SECRET, now = () => new Date() } = {}) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (typeof secret !== 'string' || secret.length < MIN_SECRET_LENGTH) {
    return res.status(503).json({ error: 'Revalidering är inte konfigurerad.' });
  }
  if (!secretMatches(tokenFromRequest(req), secret)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  try {
    await res.revalidate(REVALIDATE_PATH);
    return res.status(200).json({ revalidated: true, path: REVALIDATE_PATH, at: now().toISOString() });
  } catch {
    // Vid fel ligger den senast lyckade sidan kvar.
    return res.status(500).json({ revalidated: false, path: REVALIDATE_PATH });
  }
}

module.exports = {
  REVALIDATE_PATH,
  MIN_SECRET_LENGTH,
  secretMatches,
  tokenFromRequest,
  handleRevalidate,
};
