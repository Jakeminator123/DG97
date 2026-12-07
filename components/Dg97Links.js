import { referralUrl } from '../config/site';
import { DG97_SERVICES, servicesFor } from '../lib/dg97-links';

// Återanvändbar ruta som slussar vidare till rätt sida på dg97.se.
// variant: 'cards' (startsida/lediga rum), 'article' (ämnesstyrd i slutet av artiklar),
//          'footer' (kompakt lista i sidfoten).
// showPrices: bara true på sidor där priser är godkända (se PRICE_ALLOWED_PATHS).
// campaign: blir utm_campaign, t.ex. "startsida", "footer" eller "artikel-<slug>".

const ARTICLE_COPY = {
  kontor: {
    eyebrow: 'Nästa steg',
    heading: 'Sugen på ett eget rum i Vasastan?',
    text: 'DG97 har låsbara, möblerade kontorsrum på Drottninggatan 97, ungefär fem minuters promenad från Odenplan. Kika på upplägget och boka en visning på dg97.se.',
  },
  adress: {
    eyebrow: 'Bara adressen?',
    heading: 'En företagsadress på Drottninggatan 97',
    text: 'Behöver bolaget en adress i Stockholm men inget eget rum? Då kan en företagsadress hos DG97 räcka. Posthantering kostar extra för kunder med bara företagsadress, men ingår när ni hyr kontor hos DG97 – allt ingår. Allt om upplägget finns på dg97.se.',
  },
  konferens: {
    eyebrow: 'Ett rum för mötet',
    heading: 'Boka konferensrum i Vasastan per timme',
    text: 'DG97 har två konferensrum på 16 och 20 kvm. För kontorshyresgäster är de gratis – allt ingår. Externa kunder kan boka per timme för kundmöten, intervjuer och workshops. Se hur bokningen går till på dg97.se.',
  },
};

function Arrow() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
      <path d="M7 17 17 7M8 7h9v9" />
    </svg>
  );
}

export default function Dg97Links({
  variant = 'cards',
  primary = null,
  campaign = 'dg97-links',
  showPrices = false,
  heading = 'Mer från DG97 på dg97.se',
  intro = null,
  className = '',
}) {
  const services = servicesFor(primary);
  const href = service => referralUrl(service.href, campaign, service.key);

  if (variant === 'footer') {
    return (
      <nav aria-label="DG97 på dg97.se" className={className} data-dg97-links="footer">
        <h2 className="font-semibold mb-4">På dg97.se</h2>
        <ul className="space-y-3">
          {services.map(service => (
            <li key={service.key}>
              <a href={href(service)} className="hover:underline">{service.title}</a>
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  if (variant === 'article') {
    const topic = DG97_SERVICES[primary] ? primary : 'kontor';
    const copy = ARTICLE_COPY[topic];
    const [main, ...others] = servicesFor(topic);
    return (
      <aside aria-labelledby="dg97-next-step" data-dg97-links="article" data-dg97-topic={topic}
        className={`relative overflow-hidden rounded-2xl border border-primary-100 bg-gradient-to-br from-[#F7F4EC] via-white to-primary-50 p-6 md:p-8 ${className}`}>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-600 mb-2">{copy.eyebrow}</p>
        <h2 id="dg97-next-step" className="font-display text-2xl md:text-3xl font-bold text-primary-950 mb-3">{copy.heading}</h2>
        <p className="text-neutral-700 leading-relaxed max-w-2xl mb-5">{copy.text}</p>
        <a href={href(main)} className="group inline-flex items-center gap-2 rounded-xl bg-primary-700 px-5 py-3 font-semibold text-white hover:bg-primary-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-600">
          {main.cta} på dg97.se <Arrow />
        </a>
        <p className="mt-5 text-sm text-neutral-600">
          Annat som kan passa:{' '}
          {others.map((service, index) => (
            <span key={service.key}>
              <a href={href(service)} className="text-primary-700 underline underline-offset-4 hover:text-primary-900">{service.title}</a>
              {index < others.length - 1 ? ' · ' : ''}
            </span>
          ))}
        </p>
      </aside>
    );
  }

  return (
    <section aria-labelledby="dg97-links-heading" data-dg97-links="cards" className={className}>
      <h2 id="dg97-links-heading" className="heading-2 mb-3">{heading}</h2>
      {intro ? <p className="text-neutral-700 leading-relaxed max-w-3xl mb-6">{intro}</p> : null}
      <ul className="grid gap-4 md:grid-cols-3">
        {services.map(service => (
          <li key={service.key}>
            <a href={href(service)} className="group flex h-full flex-col rounded-2xl border border-primary-100 bg-white p-6 transition-colors hover:border-primary-300 hover:bg-primary-50/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-600">
              <span className="flex items-start justify-between gap-3 text-lg font-semibold text-primary-950">
                {service.title} <Arrow />
              </span>
              <span className="mt-2 text-neutral-700 leading-relaxed">{service.text}</span>
              {showPrices ? <span className="mt-4 text-sm font-semibold text-primary-800">{service.price}</span> : null}
              <span className="mt-auto pt-4 text-sm font-medium text-primary-700">{service.cta} på dg97.se</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
