/** Sätze und Angaben zu einem Kurs, die auf Karten, Kursseite, Bild und Aushang gleich lauten. */
import { BEZIRKE } from "../lib/bezirke";
import { ENTSCHEIDUNG_TAGE, berlinTag, mitMindestzahl, plusTage, tageBisEntscheidung, tageZwischen, type Kurs } from "../lib/kurs";
import type { I18n } from "../i18n";

export const ortKurz = (k: Pick<Kurs, "online" | "bezirk">, i: I18n) => (k.online ? i.t.liste.online : BEZIRKE[k.bezirk].name);
export const uhrText = (k: Pick<Kurs, "von" | "bis">, i: I18n) => (k.von >= 0 ? `${i.uhr(k.von)}${k.bis > k.von ? `–${i.uhr(k.bis)}` : ""}` : "");
export const einTag = (k: Pick<Kurs, "beginn" | "ende">) => k.ende <= k.beginn;
/** Tag und Uhrzeit, darunter der Beginn. Bei einem einzelnen Termin steht das Datum vorn. */
export function wann(k: Pick<Kurs, "von" | "bis" | "tage" | "beginn" | "ende">, i: I18n): [string, string] {
  const uhr = uhrText(k, i);
  if (einTag(k)) return [i.datumTag(k.beginn), uhr];
  return [[i.tage(k.tage), uhr].filter(Boolean).join(", "), `${i.t.kurs.ab} ${i.datum(k.beginn)}`];
}
export const wannText = (k: Parameters<typeof wann>[0], i: I18n) => wann(k, i).filter(Boolean).join(", ");

export const lageArt = (k: Kurs) => (k.voll ? "voll" : mitMindestzahl(k) && k.fehlt ? "fehlt" : "steht");
/** Der Satz, der zum Mitmachen einlädt: „Mit dir klappt’s!“, „Zu zweit klappt’s!“ … */
export function motto(k: Kurs, i: I18n): string {
  const { lage } = i.t;
  if (k.voll) return lage.voll;
  if (!mitMindestzahl(k)) return lage.ohneMin;
  return k.fehlt ? lage.motto(k.fehlt) : lage.steht;
}
/** Zeit bis zur Entscheidung; ist sie schon nah, zählt der Beginn. */
export function fristText(k: Kurs, heute: string, i: I18n) {
  const rest = tageBisEntscheidung(k, heute);
  return rest > 0 ? i.t.lage.tage(rest) : i.t.lage.startet(tageZwischen(heute, k.beginn));
}
/** Um diesen Tag entscheidet die Volkshochschule voraussichtlich. */
export const entscheidung = (k: Kurs) => plusTage(k.beginn, -ENTSCHEIDUNG_TAGE);

export const kursAdresse = (k: Kurs, i: I18n) => `${location.origin}${i.lang ? `/${i.lang}` : ""}/kurs/${k.id}`;
export function teiltext(k: Kurs, i: I18n, stand: string) {
  const fehlt = mitMindestzahl(k) && !k.voll ? k.fehlt : 0;
  return i.t.teilen.text({ dabei: k.angemeldet, min: k.min, fehlt, kurs: k.name, wann: `${wannText(k, i)}, ${ortKurz(k, i)}`, frist: tageBisEntscheidung(k, berlinTag(new Date())) > 0 ? i.datum(entscheidung(k)) : "", stand: i.datumKurz(stand) });
}
/** Öffnet das Teilen-Menü des Geräts, wenn möglich gleich mit Bild. Gibt es keines, landet alles in der Zwischenablage. */
export async function gibWeiter(o: { titel: string; text: string; url: string; bild?: Blob | null; datei?: string }): Promise<"geteilt" | "kopiert" | "nichts"> {
  if (typeof navigator.share === "function") {
    const daten: ShareData = { title: o.titel, text: o.text, url: o.url }, files = o.bild ? [new File([o.bild], o.datei ?? "fehlst-du.png", { type: "image/png" })] : [];
    await navigator.share(files.length && navigator.canShare?.({ ...daten, files }) ? { ...daten, files } : daten).catch(() => {});
    return "geteilt";
  }
  try { await navigator.clipboard.writeText(`${o.text}\n${o.url}`); return "kopiert"; } catch { prompt(o.titel, o.url); return "nichts"; }
}

/** Die gezeichnete Reihe: Passt die Mindestzahl hinein, ist jeder Platz bis zum Start zu sehen. Sonst höchstens drei leere und „+3“ für die übrigen Köpfe; ist die Mindestzahl erreicht, bleibt einer für dich. */
export function runde(k: Pick<Kurs, "angemeldet" | "fehlt" | "min" | "max" | "voll">, plaetze: number) {
  const noetig = mitMindestzahl(k as Kurs) && !k.voll ? k.fehlt : 0, da = Math.max(0, k.angemeldet);
  if (noetig && k.min <= plaetze) return { koepfe: k.min - noetig, mehr: 0, offen: noetig, rest: 0 };
  const offen = noetig ? Math.min(noetig, 3) : k.voll ? 0 : 1, platz = plaetze - offen, koepfe = da > platz ? platz - 1 : da;
  return { koepfe, mehr: da - koepfe, offen, rest: noetig > 3 ? noetig - 2 : 0 };
}
