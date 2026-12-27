import { bezirkIndex } from "./bezirke.ts";

/** Spalten von kurse.json, in dieser Reihenfolge. Dokumentiert in DATEN.md. */
export const FELDER = [
  "id", "nr", "name", "unter", "bezirk", "kat", "art", "online", "barrierefrei", "bildungszeit",
  "min", "max", "frei", "beginn", "ende", "termine", "tage", "von", "bis", "minuten",
  "ort", "tags", "preis", "ermaessigt",
] as const;

export type Zeile = [
  id: string, nr: string, name: string, unter: string, bezirk: number, kat: string, art: string,
  online: 0 | 1, barrierefrei: 0 | 1, bildungszeit: 0 | 1, min: number, max: number, frei: number,
  beginn: string, ende: string, termine: number, tage: number, von: number, bis: number, minuten: number,
  ort: number, tags: number[], preis: number, ermaessigt: number | null,
];
/** Name, Straße, PLZ, Breite, Länge */
export type Ort = [name: string, strasse: string, plz: string, lat: number | null, lon: number | null];

/** Allgemeine Adresse einer Volkshochschule, nie eine Person. Telefon und Website können leer sein. */
export type Kontakt = [mail: string, telefon: string, web: string];

/** „kontakt“ gibt es ab Version 3, Reihenfolge wie in bezirke.ts. */
export interface KurseDatei { version: number; stand: string; felder: readonly string[]; orte: Ort[]; tags: string[]; kontakt?: (Kontakt | null)[]; kurse: Zeile[] }

export interface Kurs {
  id: string; nr: string; name: string; unter: string; bezirk: number; thema: number; art: string;
  online: boolean; barrierefrei: boolean; bildungszeit: boolean;
  min: number; max: number; frei: number;
  /** Anmeldungen = Höchstzahl minus freie Plätze (siehe Methode). */
  angemeldet: number;
  /** So viele Anmeldungen fehlen bis zur Mindestzahl; 0, wenn sie erreicht ist. */
  fehlt: number;
  voll: boolean;
  /** Integrations-, Berufssprach- und ähnliche Kurse kann man nicht einfach buchen. */
  berechtigung: boolean;
  beginn: string; ende: string;
  /** Tage, an denen der Kurs stattfindet; 0 = unbekannt */
  termine: number;
  /** Bitmaske, Montag = 1, Dienstag = 2, … Sonntag = 64 */
  tage: number;
  /** Minuten seit Mitternacht, -1 = unbekannt */
  von: number; bis: number;
  minuten: number;
  ort: Ort | null; tags: string[]; preis: number; ermaessigt: number | null;
}

const BERECHTIGUNG = /Integrationskurs|Berufssprachkurs|Orientierungskurs|Geflüchtete|Alphabetisierung|(Basis|Aufbau)kurs,? Modul|DeuFöV|BSK/i;

export type ThemaVon = (kat: string) => number;

export function entpacke(d: KurseDatei, thema: ThemaVon): Kurs[] {
  return d.kurse.map((z) => {
    const [id, nr, name, unter, bezirk, kat, art, online, barr, bz, min, max, frei, beginn, ende, termine, tage, von, bis, minuten, ort, tags, preis, erm] = z;
    const angemeldet = max - frei;
    return {
      id, nr, name, unter, bezirk, thema: thema(kat), art, online: !!online, barrierefrei: !!barr, bildungszeit: !!bz,
      min, max, frei, angemeldet, fehlt: Math.max(0, min - angemeldet), voll: frei <= 0, berechtigung: kat === "4.04" && BERECHTIGUNG.test(`${name} ${unter}`),
      beginn, ende, termine: d.version >= 2 ? termine : 0, tage, von, bis, minuten, ort: ort < 0 ? null : d.orte[ort], tags: tags.map((t) => d.tags[t]), preis, ermaessigt: erm,
    };
  });
}

/** Zählt für die Mindestzahl-Auswertung: echter Gruppenkurs mit Mindest- und Höchstzahl. */
export const mitMindestzahl = (k: Kurs) => k.min > 1 && k.max > 1;

/** Titel für die Anzeige: Gedankenstrich statt Bindestrich, und er rutscht nicht allein in die nächste Zeile. */
export const schoen = (s: string) => s.replace(/ [-–] /g, "\u00a0– ");

export const kursLink = (id: string) => `https://www.vhsit.berlin.de/VHSKURSE/BusinessPages/CourseDetail.aspx?id=${encodeURIComponent(id)}`;

export const TAG_MS = 86_400_000;
/** Kalendertag in Berlin als JJJJ-MM-TT. */
export const berlinTag = (d: Date) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(d);
export const tageZwischen = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / TAG_MS);
export const plusTage = (a: string, n: number) => new Date(Date.parse(a) + n * TAG_MS).toISOString().slice(0, 10);

/**
 * Annahme: Volkshochschulen entscheiden etwa eine Woche vor Beginn, ob ein Kurs stattfindet.
 * Der Countdown zählt deshalb bis 7 Tage vor Kursbeginn.
 */
export const ENTSCHEIDUNG_TAGE = 7;
export const tageBisEntscheidung = (k: Kurs, heute: string) => tageZwischen(heute, k.beginn) - ENTSCHEIDUNG_TAGE;

export { bezirkIndex };
