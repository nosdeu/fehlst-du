import type { Kurs } from "./kurs.ts";
import { tageZwischen } from "./kurs.ts";
import { THEMEN } from "./themen.ts";

const ALLGEMEIN = new Set(["Grundlagen", "Wochenendkurs", "Kompaktkurs", "Intensivkurs", "Sommerkurs", "Aufbaukurs", "Auffrischung", "Konversation", "Grammatik", "Wortschatz", "Kommunikation", "Beratung", "Senior:innen", "Frauen", "Migrant:innen", "Jugendliche", "Edv", "Politik", "Umwelt", "Künstlerische Berufe", "Exkursion", "Outdoor", "Berlin", "Hörverstehen", "Leseverstehen", "Landeskunde", "Vortrag", "Flexikurs", "A1", "A2", "B1", "B2", "C1", "C2"]);
const SPRACHEN = new Set(["deutsch", "englisch", "spanisch", "italienisch", "franzoesisch", "sprachen"]);

export const niveau = (s: string) => /\b([ABC][12])(?:\.(\d))?/.exec(s)?.[1] ?? null;

function km(a: Kurs, b: Kurs): number | null {
  if (!a.ort?.[3] || !b.ort?.[3] || !a.ort[4] || !b.ort[4]) return null;
  const dy = (a.ort[3] - b.ort[3]) * 111.2, dx = (a.ort[4] - b.ort[4]) * 67.8;
  return Math.hypot(dx, dy);
}

export interface Aehnlich { kurs: Kurs; km: number | null }

/** Kurse, die jemandem gefallen könnten, der diesen Kurs wollte: gleiche Sprache und Stufe oder gleiches Fachgebiet. */
export function aehnliche(k: Kurs, alle: Kurs[], heute: string, anzahl = 4): Aehnlich[] {
  const sprache = SPRACHEN.has(THEMEN[k.thema].id), stufe = niveau(k.name), eigen = new Set(k.tags.filter((t) => !ALLGEMEIN.has(t)));
  const erstesWort = k.name.split(/[\s-]/)[0];
  const liste: (Aehnlich & { p: number })[] = [];
  for (const x of alle) {
    if (x.id === k.id || x.voll || x.thema !== k.thema || x.beginn <= heute || Math.abs(tageZwischen(k.beginn, x.beginn)) > 45) continue;
    let gemeinsam = 0;
    for (const t of x.tags) if (eigen.has(t)) gemeinsam++;
    if (sprache) {
      if (niveau(x.name) !== stufe) continue;
      if (THEMEN[k.thema].id === "sprachen" && !gemeinsam && x.name.split(/[\s-]/)[0] !== erstesWort) continue;
    } else if (!gemeinsam) continue;
    const d = km(k, x);
    const p = 3 * Math.min(gemeinsam, 4) + (x.online === k.online ? 2 : 0) + (x.min > 1 && x.fehlt >= 1 && x.fehlt <= 3 ? 3 : 0) +
      ((x.tage & k.tage) !== 0 ? 1 : 0) + (x.name === k.name ? 3 : 0) - (d === null ? 0 : Math.min(d, 20) / 5);
    liste.push({ kurs: x, km: d, p });
  }
  return liste.sort((a, b) => b.p - a.p || (a.kurs.beginn < b.kurs.beginn ? -1 : 1)).slice(0, anzahl).map(({ kurs, km }) => ({ kurs, km }));
}
