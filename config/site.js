// Stödsajt på dg97.org. Bokning och officiell info ligger på dg97.se.
const GUIDE_URL = 'https://www.dg97.org';
const GUIDE_NAME = 'DG97 Kontorshotell';
const DG97_URL = 'https://www.dg97.se';
const DG97_CONTACT_URL = `${DG97_URL}/kontakt/`;
const DG97_VACANCY_URL = DG97_CONTACT_URL;
const DG97_PLANNED_VACANCY_URL = `${DG97_URL}/lediga-kontor/`;
const DEFAULT_OG_IMAGE = '/images/og_image_reception_1200x630.jpg';
const DEFAULT_OG_ALT = 'Ljus reception på DG97 Kontorshotell, Drottninggatan 97';
const DG97_BUSINESS = {
  name: 'DG97 Kontorshotell',
  schemaId: `${DG97_URL}/#localbusiness`,
  streetAddress: 'Drottninggatan 97',
  postalCode: '113 60',
  addressLocality: 'Stockholm',
  addressCountry: 'SE',
  telephoneDisplay: '070-886 22 79',
  telephoneIntl: '+46 70 886 22 79',
  telephoneHref: 'tel:+46708862279',
  email: 'hej@dg97.se',
  sameAs: [
    'https://www.linkedin.com/company/dg97/',
    'https://www.facebook.com/Drottninggatan97',
  ],
};
const PRICE_ALLOWED_PATHS = [
  '/lediga-rum',
  '/blogg/vad-kostar-ett-kontorshotell-i-stockholm',
  '/blogg/vad-kostar-ett-kontorshotell-i-stockholm-2026',
];
const PRICE_ALLOWED_SLUGS = [
  'vad-kostar-ett-kontorshotell-i-stockholm',
  'vad-kostar-ett-kontorshotell-i-stockholm-2026',
];
const LEDIGA_RUM_CSV_URL = process.env.LEDIGA_RUM_CSV_URL
  || 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQsetIg9Tp7-AAan7ucev64Hqp7Mi4Di3FUFl3pldsMiaWRnqTdkOyYW1GgNgLCJHgsukQ1kKL-plx7/pub?gid=345753643&single=true&output=csv';
const LEDIGA_RUM_REVALIDATE_SECONDS = 3600;

// UTM-taggning och dg97.se-tjänsterna bor i lib/dg97-links.js (testbar, utan React).
const { referralUrl, DG97_SERVICES } = require('../lib/dg97-links');
// Google Maps-länk och koordinater för Drottninggatan 97, 113 60 Stockholm.
// Koordinaterna är verifierade mot OpenStreetMap Nominatim (husnod 97, 2026-12-07).
const DG97_MAP_URL = 'https://www.google.com/maps/search/?api=1&query=Drottninggatan%2097%2C%20113%2060%20Stockholm';
const DG97_GEO = { latitude: 59.34069, longitude: 18.0539 };

module.exports = {
  GUIDE_URL,
  GUIDE_NAME,
  DG97_URL,
  DG97_CONTACT_URL,
  DG97_VACANCY_URL,
  DG97_PLANNED_VACANCY_URL,
  DEFAULT_OG_IMAGE,
  DEFAULT_OG_ALT,
  DG97_BUSINESS,
  PRICE_ALLOWED_PATHS,
  PRICE_ALLOWED_SLUGS,
  LEDIGA_RUM_CSV_URL,
  LEDIGA_RUM_REVALIDATE_SECONDS,
  referralUrl,
  DG97_SERVICES,
  DG97_MAP_URL,
  DG97_GEO,
};
