import { createContext, useContext, useMemo, type ReactNode } from "react";
import { de, type Texte } from "./de";
import { en } from "./en";
import { es } from "./es";

export type Sprache = "de" | "en" | "es";
export const SPRACHEN: Sprache[] = ["de", "en", "es"];
export const TEXTE: Record<Sprache, Texte> = { de, en, es };
const LOCALE: Record<Sprache, string> = { de: "de-DE", en: "en-GB", es: "es-ES" };

/** URL-Teil → Sprache. Deutsch hat keinen eigenen Teil. */
export const spracheAus = (lang?: string): Sprache => (lang === "en" || lang === "es" ? lang : "de");
/** Eigener Titel, eigene Beschreibung und eigene Vorschau je Unterseite, für Tabs, Screenreader, Suchmaschinen und geteilte Links. */
export const seitentitel = (lang: string | undefined, seite: "statistik" | "methode" | "impressum") => {
  const t = TEXTE[spracheAus(lang)], [teilen, beschreibung] = t.meta.seiten[seite];
  return { meta: [{ title: `${t.nav[seite]} | Fehlst du?` }, { name: "description", content: beschreibung }, { property: "og:title", content: teilen }, { property: "og:description", content: beschreibung }] };
};
export const langTeil = (s: Sprache) => (s === "de" ? undefined : s);

function formate(sprache: Sprache) {
  const l = LOCALE[sprache], tag = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(l, { timeZone: "UTC", ...o });
  // „useGrouping: always“: Im Spanischen hätten vierstellige Zahlen sonst keinen Punkt.
  const ganz = new Intl.NumberFormat(l, { maximumFractionDigits: 0, useGrouping: "always" as never }), eins = new Intl.NumberFormat(l, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const proz = new Intl.NumberFormat(l, { style: "percent", maximumFractionDigits: 0 });
  const euro = new Intl.NumberFormat(l, { style: "currency", currency: "EUR" }), euroGanz = new Intl.NumberFormat(l, { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  const lang = tag({ day: "numeric", month: "long" }), voll = tag({ day: "numeric", month: "long", year: "numeric" }), mitTag = tag({ weekday: "short", day: "numeric", month: "long" }), kurz = tag({ day: "numeric", month: "numeric" });
  const wtKurz = tag({ weekday: "short" }), wtLang = tag({ weekday: "long" });
  // 5. Januar 2026 war ein Montag.
  const wochentag = (i: number, form: "short" | "long" = "short") => (form === "long" ? wtLang : wtKurz).format(Date.UTC(2026, 0, 5 + i));
  const d = (iso: string) => Date.parse(iso.slice(0, 10));
  return {
    zahl: (n: number) => ganz.format(n), zahl1: (n: number) => eins.format(n), prozent: (x: number) => proz.format(x),
    euro: (x: number) => (Number.isInteger(x) ? euroGanz : euro).format(x),
    datum: (iso: string) => lang.format(d(iso)), datumVoll: (iso: string) => voll.format(d(iso)), datumTag: (iso: string) => mitTag.format(d(iso)), datumKurz: (iso: string) => kurz.format(d(iso)),
    wochentag, uhr: (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`,
    /** Ab drei Tagen am Stück als Spanne: „Mo–Do“ statt „Mo, Di, Mi, Do“. */
    tage: (maske: number) => { const x = [0, 1, 2, 3, 4, 5, 6].filter((i) => maske & (1 << i)), n = x.length; return n > 2 && x[n - 1] - x[0] === n - 1 ? `${wochentag(x[0])}–${wochentag(x[n - 1])}` : x.map((i) => wochentag(i)).join(", "); },
  };
}
export type Formate = ReturnType<typeof formate>;
export interface I18n extends Formate { t: Texte; sprache: Sprache; lang: "en" | "es" | undefined }

export const i18nFuer = (sprache: Sprache): I18n => ({ t: TEXTE[sprache], sprache, lang: langTeil(sprache) as I18n["lang"], ...formate(sprache) });

const Kontext = createContext<I18n | null>(null);
export function SprachRahmen({ sprache, children }: { sprache: Sprache; children: ReactNode }) {
  const wert = useMemo(() => i18nFuer(sprache), [sprache]);
  return <Kontext.Provider value={wert}>{children}</Kontext.Provider>;
}
export function useI18n(): I18n {
  const k = useContext(Kontext);
  if (!k) throw new Error("useI18n außerhalb von SprachRahmen");
  return k;
}
