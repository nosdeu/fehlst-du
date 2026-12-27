/** Alle Kennzahlen der Statistikseite. Reine Funktionen über die kommenden Kurse, damit jede Zahl nachrechenbar ist. */
import { BEZIRKE } from "./bezirke.ts";
import { mitBeratung } from "./dringend.ts";
import type { Kurs } from "./kurs.ts";
import { mitMindestzahl, plusTage, tageZwischen } from "./kurs.ts";
import { THEMEN } from "./themen.ts";

export interface Auswahl { tage: number; bezirk: number | null; format: "alle" | "ort" | "online" }

const summe = <T>(xs: T[], f: (x: T) => number) => xs.reduce((s, x) => s + f(x), 0);
const anteil = (a: number, b: number) => (b ? a / b : 0);
const median = (xs: number[]) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/** Kurse mit Mindestzahl, die im gewählten Zeitraum beginnen. Grundlage aller Diagramme. */
export function waehle(kurse: Kurs[], heute: string, a: Auswahl): Kurs[] {
  const bis = plusTage(heute, a.tage);
  return kurse.filter((k) => mitMindestzahl(k) && k.beginn > heute && k.beginn <= bis && (a.bezirk === null || k.bezirk === a.bezirk) && (a.format === "alle" || k.online === (a.format === "online")));
}

export function kennzahlen(ks: Kurs[]) {
  const unter = ks.filter((k) => k.fehlt > 0), eine = unter.filter((k) => k.fehlt === 1);
  return {
    kurse: ks.length, unter: unter.length, eine: eine.length, voll: ks.filter((k) => k.voll).length,
    wartende: summe(unter, (k) => k.angemeldet), wartendeEine: summe(eine, (k) => k.angemeldet), stundenEine: Math.round(summe(eine, (k) => k.minuten) / 60),
    freiePlaetze: summe(ks, (k) => Math.max(0, k.frei)),
  };
}

/** Wie viele Anmeldungen fehlen? Balken 1 bis 9 und „10 und mehr“. */
export function fehlendeVerteilung(ks: Kurs[]) {
  const v = Array.from({ length: 10 }, (_, i) => ({ fehlt: i + 1, kurse: 0 }));
  for (const k of ks) if (k.fehlt > 0) v[Math.min(k.fehlt, 10) - 1].kurse++;
  return v;
}

/** Alle Kurse, die noch Leute brauchen: zuerst die, denen am wenigsten genügen. */
export const knappste = (ks: Kurs[]) => ks.filter((k) => k.fehlt > 0).sort((a, b) => a.fehlt - b.fehlt || b.minuten - a.minuten);

/** Wirkung: n Menschen gehen zuerst dorthin, wo am wenigsten fehlen. */
export function wirkung(ks: Kurs[]) {
  const f = knappste(ks);
  const stufen: { menschen: number; kurse: number; stunden: number; dabei: number }[] = [{ menschen: 0, kurse: 0, stunden: 0, dabei: 0 }];
  let m = 0, min = 0, dabei = 0;
  f.forEach((k, i) => { m += k.fehlt; min += k.minuten; dabei += k.angemeldet; stufen.push({ menschen: m, kurse: i + 1, stunden: min / 60, dabei }); });
  return (n: number) => { let a = 0, b = stufen.length - 1; while (a < b) { const c = (a + b + 1) >> 1; if (stufen[c].menschen <= n) a = c; else b = c - 1; } return stufen[a]; };
}

/** Beginn je Kalenderwoche (Montag), aufgeteilt nach Lage. */
export function jeWoche(ks: Kurs[], heute: string) {
  const w = new Map<string, { montag: string; steht: number; knapp: number; weit: number }>();
  for (const k of ks) {
    const tag = (new Date(k.beginn).getUTCDay() + 6) % 7, montag = plusTage(k.beginn, -tag);
    const e = w.get(montag) ?? { montag, steht: 0, knapp: 0, weit: 0 };
    if (!k.fehlt) e.steht++; else if (k.fehlt <= 3) e.knapp++; else e.weit++;
    w.set(montag, e);
  }
  return [...w.values()].filter((e) => e.montag >= plusTage(heute, -7)).sort((a, b) => (a.montag < b.montag ? -1 : 1));
}

export function jeBezirk(ks: Kurs[]) {
  return BEZIRKE.map((b, i) => {
    const x = ks.filter((k) => k.bezirk === i), unter = x.filter((k) => k.fehlt > 0).length;
    return { bezirk: i, kurse: x.length, unter, eine: x.filter((k) => k.fehlt === 1).length, voll: x.filter((k) => k.voll).length, anteil: anteil(unter, x.length), je10000: b.einwohner ? (x.length / b.einwohner) * 10000 : 0 };
  }).filter((x) => x.kurse > 0 && BEZIRKE[x.bezirk].einwohner > 0);
}

/** Wo Plätze fehlen und wo Menschen fehlen. Themen mit weniger als 15 Kursen bleiben weg. */
export function jeThema(ks: Kurs[], mindestens = 15) {
  return THEMEN.map((_, i) => {
    const x = ks.filter((k) => k.thema === i);
    const bezahlt = x.filter((k) => k.preis > 0 && k.minuten >= 45);
    return { thema: i, kurse: x.length, voll: anteil(x.filter((k) => k.voll).length, x.length), unter: anteil(x.filter((k) => k.fehlt > 0).length, x.length), eine: x.filter((k) => k.fehlt === 1).length, preisStunde: median(bezahlt.map((k) => k.preis / (k.minuten / 60))), bezahlt: bezahlt.length };
  }).filter((x) => x.kurse >= mindestens);
}

const titelSchluessel = (s: string) => s.toLowerCase().replace(/[–—]/g, "-").replace(/[„“”"'’!.]/g, "").replace(/\s+/g, " ").trim();
/**
 * Ausgebuchte Kurse, zu denen es einen Kurs mit genau demselben Titel gibt, der noch Leute braucht: im selben Bezirk zuerst.
 * Kurse, vor denen eine Beratung nötig ist, bleiben weg.
 */
export function zwillinge(ks: Kurs[]) {
  const offen = new Map<string, Kurs[]>();
  for (const k of ks) if (k.fehlt > 0 && !mitBeratung(k)) { const s = titelSchluessel(k.name), l = offen.get(s); if (l) l.push(k); else offen.set(s, [k]); }
  return ks.filter((k) => k.voll && !mitBeratung(k)).flatMap((voll) => {
    const l = offen.get(titelSchluessel(voll.name));
    if (!l) return [];
    const frei = [...l].sort((a, b) => Number(b.bezirk === voll.bezirk) - Number(a.bezirk === voll.bezirk) || a.fehlt - b.fehlt || (a.beginn < b.beginn ? -1 : 1))[0];
    return [{ titel: titelSchluessel(voll.name), voll, frei }];
  });
}

export const ZEITEN = [[0, 720], [720, 900], [900, 1020], [1020, 1140], [1140, 1440]] as const;
/** Belegung nach Wochentag und Tageszeit. Kurse an mehreren Tagen zählen an jedem Tag. */
export function jeZeit(ks: Kurs[]) {
  return ZEITEN.map(([a, b]) => Array.from({ length: 7 }, (_, t) => {
    const x = ks.filter((k) => k.von >= a && k.von < b && k.tage & (1 << t));
    return { kurse: x.length, belegung: anteil(summe(x, (k) => Math.min(k.angemeldet, k.max)), summe(x, (k) => k.max)), unter: anteil(x.filter((k) => k.fehlt > 0).length, x.length) };
  }));
}

/** Belegung nach Wochen bis zum Beginn: ein Querschnitt von heute, kein Verlauf einzelner Kurse. */
export function jeVorlauf(kurse: Kurs[], heute: string, a: Auswahl) {
  const ks = waehle(kurse, heute, { ...a, tage: 182 });
  return Array.from({ length: 26 }, (_, w) => {
    const x = ks.filter((k) => { const d = tageZwischen(heute, k.beginn); return d > w * 7 && d <= (w + 1) * 7; });
    return { wochen: w + 1, kurse: x.length, belegung: anteil(summe(x, (k) => Math.min(k.angemeldet, k.max)), summe(x, (k) => k.max)), unter: anteil(x.filter((k) => k.fehlt > 0).length, x.length) };
  }).filter((x) => x.kurse >= 15);
}
