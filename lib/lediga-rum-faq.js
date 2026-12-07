// Kort FAQ för /lediga-rum. Svaret står först (bra för utdrag och AI-svar).
// Bara fastslagna fakta – testet i tests/lediga-rum-faq.test.cjs spärrar andra siffror.
const { DG97_SERVICES } = require('./dg97-links');

const LEDIGA_RUM_FAQ = [
  {
    question: 'Vad kostar ett kontorsrum hos DG97?',
    answer: `${DG97_SERVICES.kontor.price}. Månadshyran är rummets yta gånger kvadratmeterpriset, och hyran för varje publicerat ledigt rum står i listan på den här sidan.`,
  },
  {
    question: 'Hur många kontorsrum finns det på DG97?',
    answer: '22 kontorsrum, rum 1–22. Rum 23 är ett av DG97:s två konferensrum, och de är gratis för kontorshyresgäster.',
  },
  {
    question: 'Vad kostar konferensrummen?',
    answer: `För kontorshyresgäster är konferensrummen gratis – allt ingår. Externa kunder betalar 500 kr/h exkl. moms. DG97 har två konferensrum på 16 och 20 kvm – rum 23 på planritningen är ett av dem. Boka via DG97:s sida om konferensrum på dg97.se.`,
    link: { service: 'konferens', label: 'Konferensrum i Vasastan på dg97.se' },
  },
  {
    question: 'Kan jag ha bara en företagsadress hos DG97?',
    answer: `Ja, en företagsadress på Drottninggatan 97 kostar 500 kr/mån exkl. moms. För kunder med bara företagsadress kostar posthantering 895 kr/mån exkl. moms. Hyr ni kontor ingår posthanteringen.`,
    link: { service: 'adress', label: 'Företagsadress i Stockholm på dg97.se' },
  },
  {
    question: 'Var ligger DG97?',
    answer: 'På Drottninggatan 97, 113 60 Stockholm – i Vasastan mellan Odenplan och Rådmansgatan, vid Observatorielunden.',
  },
  {
    question: 'Hur bokar jag en visning?',
    answer: 'Ring 070-886 22 79, mejla hej@dg97.se eller använd kontaktformuläret på dg97.se. Berätta hur många ni är och när ni vill flytta in.',
  },
];

module.exports = { LEDIGA_RUM_FAQ };
