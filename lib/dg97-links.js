// Central plats för alla länkar från dg97.org till dg97.se.
// - referralUrl(): lägger UTM så att trafiken från dg97.org syns i dg97.se:s statistik.
// - DG97_SERVICES: de tre undersidor på dg97.se som dg97.org ska slussa till.
// - topicForPost(): väljer vilken dg97.se-sida en artikel ska peka vidare till.
// Ren CommonJS utan React så att den kan testas med node --test.

const DG97_URL = 'https://www.dg97.se';
const DG97_HOSTS = new Set(['dg97.se', 'www.dg97.se']);
const UTM_SOURCE = 'dg97.org';
const UTM_MEDIUM = 'referral';

function slugifyCampaign(value) {
  const cleaned = String(value || '')
    .toLowerCase()
    .normalize('NFD').replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned || 'okand';
}

function isDg97Url(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && DG97_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

// utm_campaign = sidan eller komponenten länken sitter i (t.ex. "footer", "artikel-kaffe").
// utm_content (valfri) skiljer flera länkar i samma komponent åt.
// Länkar som inte går till dg97.se returneras orörda.
function referralUrl(url, campaign, content) {
  if (!isDg97Url(url)) return url;
  const tagged = new URL(url);
  tagged.searchParams.set('utm_source', UTM_SOURCE);
  tagged.searchParams.set('utm_medium', UTM_MEDIUM);
  tagged.searchParams.set('utm_campaign', slugifyCampaign(campaign));
  if (content) tagged.searchParams.set('utm_content', slugifyCampaign(content));
  else tagged.searchParams.delete('utm_content');
  return tagged.toString();
}

// Taggar dg97.se-länkar i färdig HTML (t.ex. renderad markdown i artiklar).
function tagDg97LinksInHtml(html, campaign) {
  return String(html || '').replace(/href="(https:\/\/(?:www\.)?dg97\.se[^"]*)"/g, (match, href) => {
    const decoded = href.replace(/&amp;/g, '&');
    return `href="${referralUrl(decoded, campaign).replace(/&/g, '&amp;')}"`;
  });
}

// Fastslagna fakta. Priser alltid exkl. moms. Ändra bara efter besked från Jakob.
const DG97_SERVICES = {
  kontor: {
    key: 'kontor',
    href: `${DG97_URL}/kontorshotell-vasastan/`,
    title: 'Eget kontorsrum i Vasastan',
    text: 'Låsbara, möblerade rum på Drottninggatan 97 – visning och villkor på dg97.se.',
    price: '1 200 kr/kvm/mån exkl. moms',
    cta: 'Läs om kontorshotellet',
  },
  adress: {
    key: 'adress',
    href: `${DG97_URL}/foretagsadress-stockholm/`,
    title: 'Företagsadress i Stockholm',
    text: 'Adress på Drottninggatan 97 utan eget rum. Posthantering ingår när ni hyr kontor hos DG97 – allt ingår. För kunder med bara företagsadress kostar posthantering extra.',
    price: '500 kr/mån exkl. moms · posthantering 895 kr/mån exkl. moms för adresskunder',
    cta: 'Läs om företagsadress',
  },
  konferens: {
    key: 'konferens',
    href: `${DG97_URL}/konferensrum-vasastan/`,
    title: 'Konferensrum i Vasastan',
    text: 'DG97 har två konferensrum på 16 och 20 kvm – rum 23 på planritningen är ett av dem. För kontorshyresgäster är de gratis – allt ingår. Externa kunder kan boka dem per timme för möten, intervjuer och workshops.',
    price: 'Gratis för kontorshyresgäster · externa kunder 500 kr/h exkl. moms',
    cta: 'Läs om konferensrummen',
  },
};
const SERVICE_ORDER = ['kontor', 'adress', 'konferens'];

// Ämnesmatchning för artiklar. Ordningen spelar roll: adress först, sedan konferens,
// annars kontor. Matchar på ordbörjan i slug, titel och eventuella taggar – inte
// brödtext, så att en artikel som i förbigående nämner "adressen" inte styrs fel.
// Frontmatter `dg97Topic: adress|konferens|kontor` vinner alltid.
const TOPIC_RULES = [
  { topic: 'adress', prefixes: ['foretagsadress', 'adress', 'posthantering', 'postadress', 'brevlad'], exact: ['post'] },
  { topic: 'konferens', prefixes: ['konferens', 'mote', 'kundmote', 'workshop', 'styrelsemote'], exact: [] },
];

function normalizeWords(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD').replace(/\p{Diacritic}/gu, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function topicForPost({ slug = '', title = '', tags = [], dg97Topic = null } = {}) {
  if (dg97Topic && DG97_SERVICES[dg97Topic]) return dg97Topic;
  const tagList = Array.isArray(tags) ? tags : [tags];
  const words = [
    ...normalizeWords(slug),
    ...normalizeWords(title),
    ...tagList.flatMap(tag => normalizeWords(tag)),
  ];
  for (const rule of TOPIC_RULES) {
    const hit = words.some(word => rule.exact.includes(word)
      || rule.prefixes.some(prefix => word.startsWith(prefix)));
    if (hit) return rule.topic;
  }
  return 'kontor';
}

// Primär tjänst först, sedan övriga i fast ordning.
function servicesFor(primary = null) {
  const order = primary && DG97_SERVICES[primary]
    ? [primary, ...SERVICE_ORDER.filter(key => key !== primary)]
    : SERVICE_ORDER;
  return order.map(key => DG97_SERVICES[key]);
}

module.exports = {
  DG97_URL,
  DG97_SERVICES,
  SERVICE_ORDER,
  UTM_SOURCE,
  UTM_MEDIUM,
  isDg97Url,
  referralUrl,
  slugifyCampaign,
  tagDg97LinksInHtml,
  topicForPost,
  servicesFor,
};
