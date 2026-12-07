import Head from "next/head";
// Typsnitten ligger i repot (fonts/, SIL OFL) och laddas med next/font/local.
// next/font/google hämtar CSS från Google vid bygget, och Google svarar ibland med
// fil-URL:er utan ändelse (/l/font?kit=...), vilket fick next 15.5:s font-loader att
// krascha ("Cannot read properties of null (reading '1')") i Vercel-bygget.
import localFont from "next/font/local";
import "../styles/globals.css";
import "../styles/shimmer.css";

const lato = localFont({
  src: [
    { path: "../fonts/Lato-Light.woff2", weight: "300", style: "normal" },
    { path: "../fonts/Lato-Regular.woff2", weight: "400", style: "normal" },
    { path: "../fonts/Lato-Bold.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  variable: "--font-lato",
  fallback: ["system-ui", "sans-serif"],
});

// Variabelt typsnitt (latin), täcker 400 och 600.
const openSans = localFont({
  src: "../fonts/OpenSans-Variable.woff2",
  weight: "300 800",
  style: "normal",
  display: "swap",
  variable: "--font-open-sans",
  fallback: ["system-ui", "sans-serif"],
});

export default function App({ Component, pageProps }) {
  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div className={`${lato.variable} ${openSans.variable} relative z-10 font-sans`}>
        <Component {...pageProps} />
      </div>
    </>
  );
}
