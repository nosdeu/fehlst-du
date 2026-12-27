/** Kurse, bei denen es jetzt darauf ankommt: wenige Anmeldungen bis zur Mindestzahl und bald die Entscheidung. */
import { gruppeVon } from "./gruppen.ts";
import { mitMindestzahl, tageBisEntscheidung, type Kurs } from "./kurs.ts";
import { THEMEN } from "./themen.ts";

export const DRINGEND_TAGE = 7;
/** Deutsch- und Integrationskurse bucht man laut VHS erst nach persönlicher Beratung und Einstufung. */
export const mitBeratung = (k: Kurs) => k.berechtigung || THEMEN[k.thema].id === "deutsch";

export function dringend(k: Kurs, heute: string): boolean {
  if (!mitMindestzahl(k) || k.voll || k.fehlt < 1 || k.fehlt > 3 || mitBeratung(k)) return false;
  const rest = tageBisEntscheidung(k, heute);
  return rest >= 0 && rest <= DRINGEND_TAGE;
}

/** Eine bunte Auswahl: reihum aus jeder Themengruppe, was am knappsten und am frühesten ist. */
export function auswahl(kurse: Kurs[], anzahl: number): Kurs[] {
  const jeGruppe = new Map<string, Kurs[]>();
  for (const k of [...kurse].sort((a, b) => a.fehlt - b.fehlt || (a.beginn < b.beginn ? -1 : a.beginn > b.beginn ? 1 : 0) || b.angemeldet - a.angemeldet)) {
    const g = gruppeVon(k.thema).id, l = jeGruppe.get(g);
    if (l) l.push(k); else jeGruppe.set(g, [k]);
  }
  const reihen = [...jeGruppe.values()], aus: Kurs[] = [];
  for (let i = 0; aus.length < anzahl && reihen.some((r) => r[i]); i++) for (const r of reihen) if (r[i] && aus.length < anzahl) aus.push(r[i]);
  return aus;
}
