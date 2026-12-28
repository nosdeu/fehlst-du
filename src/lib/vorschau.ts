/** Läuft nur auf dem Server: sucht einen einzelnen Kurs, damit geteilte Links seinen Namen zeigen. */
import type { Zeile } from "./kurs.ts";
import { themaIndex } from "./themen.ts";

export interface Vorschau { name: string; thema: number; bezirk: number; online: boolean; beginn: string; ende: string; tage: number; von: number; bis: number; angemeldet: number; fehlt: number; voll: boolean; stand: string }

const FRISCH = 600_000;
/** Nur der fertige Text, nie ein laufender Abruf: Der gehört beim Hoster zu einer einzelnen Anfrage, und andere würden daran hängen bleiben. */
let speicher: { zeit: number; text: string } | null = null;
async function lade(basis: string): Promise<string> {
  if (speicher && Date.now() - speicher.zeit <= FRISCH) return speicher.text;
  const r = await fetch(`${basis.replace(/\/$/, "")}/kurse.json`, { signal: AbortSignal.timeout(2500) });
  if (!r.ok) throw new Error(String(r.status));
  const text = await r.text();
  speicher = { zeit: Date.now(), text };
  return text;
}

/** Liest nur die eine Zeile, statt die ganze Datei zu zerlegen. Klappt etwas nicht, gilt die allgemeine Vorschau. */
export async function kursVorschau(id: string, basis: string): Promise<Vorschau | null> {
  if (!basis || !/^\d{1,12}$/.test(id)) return null;
  try {
    const text = await lade(basis), a = text.indexOf(`["${id}",`, text.indexOf('"kurse":['));
    if (a < 0) return null;
    const b = text.indexOf('],["', a), z = JSON.parse(text.slice(a, b < 0 ? text.indexOf("]]", a) + 1 : b + 1)) as Zeile;
    const [, , name, , bezirk, kat, , online, , , min, max, frei, beginn, ende, , tage, von, bis] = z, angemeldet = max - frei;
    return { name, thema: themaIndex(kat), bezirk, online: !!online, beginn, ende, tage, von, bis, angemeldet, fehlt: min > 1 && max > 1 ? Math.max(0, min - angemeldet) : 0, voll: frei <= 0, stand: /"stand":"([^"]+)"/.exec(text)?.[1] ?? "" };
  } catch { return null; }
}
