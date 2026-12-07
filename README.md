# DG97 Kontorshotell (dg97.org)

Stödsajt till [www.dg97.se](https://www.dg97.se) för DG97 Kontorshotell på Drottninggatan 97, Stockholm. Sajten visar lediga rum, blogg och en förfrågan – bokning och officiell info ligger på huvuddomänen.

## Innehåll och hänvisningar

- Unik copy, egen canonical på dg97.org, Open Graph och LocalBusiness som pekar på `https://www.dg97.se/#localbusiness`.
- Inga påhittade recensioner, betyg eller öppettider i schema.
- CTA: [dg97.se](https://www.dg97.se), [hej@dg97.se](mailto:hej@dg97.se), 070-886 22 79.
- Priser och lediga rum finns på `/lediga-rum` och i de daterade räkneexempelartiklarna. Alltid `exkl. moms`.
- Blogg: Markdown i `content/posts/`. Sätt `draft: true` för att dölja ett inlägg.

## Lediga rum

`/lediga-rum` hämtar publicerade rum från Google Sheets och ritar en förenklad plan.

```
Tillgänglighet DG97 (Blad1)
        ↓  fliken Publik
publicerad CSV (anonym)
        ↓  getStaticProps + ISR ~1 h
dg97.org/lediga-rum
        ↳  vid fel: data/lediga-rum.json
```

- Kolumner: `rum,kvm,status,ledigt_fran,pris_exkl_moms,available,publish`.
- Sidan visar bara rader där `available=true` **och** `publish=true`.
- Pris alltid `kr/mån exkl. moms`. Planritningen visar rum + kvm + ledig-status, aldrig pris.
- `revalidate: 3600`. URL kan bytas med `LEDIGA_RUM_CSV_URL`.
- ISR bygger bara om sidan när någon besöker den efter att timmen gått – med lite trafik kan
  en besökare därför se en flera timmar gammal sida. Därför finns även en aktiv timuppdatering:
  `.github/workflows/revalidate-lediga-rum.yml` gör varje timme (minut 7) `POST /api/revalidate-lediga-rum`
  med `Authorization: Bearer $REVALIDATE_SECRET`, som kör `res.revalidate('/lediga-rum')`.
  - Vercel → `dg-97` → Settings → Environment Variables: `REVALIDATE_SECRET` (Production, minst 32 tecken).
  - GitHub → repo → Settings → Secrets and variables → Actions: secret `REVALIDATE_SECRET` med samma värde.
  - Utan hemligheten svarar routen 503 och workflowet hoppar över – sajten fungerar som förut.
  - Testa manuellt: GitHub → Actions → "Uppdatera /lediga-rum varje timme" → Run workflow.

## Länkar till dg97.se

Alla länkar till dg97.se går via `referralUrl()` i `lib/dg97-links.js` och får
`utm_source=dg97.org&utm_medium=referral&utm_campaign=<sida-eller-komponent>` (ibland `utm_content`).
`components/Dg97Links.js` är rutan med kontorshotell/företagsadress/konferensrum (startsida, sidfot,
/lediga-rum och ämnesstyrt i slutet av varje artikel). Artikelns ämne väljs av `topicForPost()`;
sätt `dg97Topic: adress|konferens|kontor` i frontmatter för att styra manuellt.

## Neon (förfrågningar)

Förfrågningar från `/kontakt` och startsidan sparas i Neon Postgres som redan är kopplad till Vercel-projektet `dg-97` (databasen `dg97-members`). Tabellen `leads` skapas automatiskt om den saknas. Admin: `/admin` (kräver `ADMIN_*`).

Om `DATABASE_URL` saknas i en miljö: Vercel → projektet `dg-97` → **Storage** → koppla befintlig Neon-resurs till Preview/Production, eller **Marketplace → Neon**. Variabeln ska heta `DATABASE_URL`. Publicera sedan om preview. Lösenord ska inte checkas in.

## Local development

Använd Node-intervallet i `package.json`. Kör `npm ci` och `npm run dev`. Bygg med `npm run build`.

```sh
npm ci
npm run lint
npm test
npm run test:images
npm run build
npm run test:smoke
```
