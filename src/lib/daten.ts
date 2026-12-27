import { useEffect, useState } from "react";
import { berlinTag, entpacke, tageZwischen, type Kontakt, type Kurs, type KurseDatei } from "./kurs";
import { baueIndex, type Index } from "./suche";
import { themaIndex } from "./themen";

export interface Verlauf {
  seit: string;
  staende: { stand: string; kurse: number; fenster: number; unter: number; eine: number }[];
  gruppen: { id: string; n: number; erreicht: number; weg: number }[];
  schwerpunkt: { bezirk: number; anteil: number };
  erreicht: { id: string; name: string; bezirk: number; fehlte: number; beginn: string }[];
}
export interface Daten { kurse: Kurs[]; index: Index; kontakt: (Kontakt | null)[]; stand: string; heute: string; alter: number }
/** Beschreibung, Zusatzinformation, Zielgruppe */
export type KursText = [beschreibung: string, zusatz: string, zielgruppe: string];

/** Erst der frische Stand über den eigenen Server, sonst die mitgelieferte Kopie. */
async function json<T>(name: string): Promise<T> {
  for (const pfad of [`/api/daten/${name}`, `/daten/${name}`]) {
    try {
      const r = await fetch(pfad);
      if (r.ok && (r.headers.get("content-type") ?? "").includes("json")) return (await r.json()) as T;
    } catch { /* nächste Quelle */ }
  }
  throw new Error(`${name} nicht erreichbar`);
}

const speicher = new Map<string, Promise<unknown>>();
function einmal<T>(name: string, lade: () => Promise<T>): Promise<T> {
  let p = speicher.get(name) as Promise<T> | undefined;
  if (!p) { p = lade(); speicher.set(name, p); p.catch(() => speicher.delete(name)); }
  return p;
}

const ladeKurse = () => einmal("kurse", async (): Promise<Daten> => {
  const d = await json<KurseDatei>("kurse.json");
  const heute = berlinTag(new Date()), kurse = entpacke(d, themaIndex);
  return { kurse, index: baueIndex(kurse), kontakt: d.kontakt ?? [], stand: d.stand, heute, alter: Math.max(0, tageZwischen(berlinTag(new Date(d.stand)), heute)) };
});
const ladeVerlauf = () => einmal("verlauf", () => json<Verlauf>("verlauf.json"));

/** Beschreibungen liegen in 100 kleinen Dateien, damit eine Kursseite nur rund 60 kB nachlädt. Ohne Datei bleibt der Abschnitt weg. */
export function useKursText(id: string): KursText | null {
  const [t, setz] = useState<KursText | null>(null);
  useEffect(() => {
    let da = true; setz(null);
    const datei = `texte-${id.slice(-2).padStart(2, "0")}.json`;
    einmal(datei, () => json<{ texte: Record<string, KursText> }>(datei)).then((d) => da && setz(d.texte[id] ?? null), () => {});
    return () => { da = false; };
  }, [id]);
  return t;
}

export type Zustand<T> = { lage: "laedt" } | { lage: "fehler"; nochmal: () => void } | { lage: "da"; daten: T };

function useLaden<T>(lade: () => Promise<T>): Zustand<T> {
  const [z, setz] = useState<Zustand<T>>({ lage: "laedt" }), [versuch, setVersuch] = useState(0);
  useEffect(() => {
    let da = true;
    lade().then((daten) => da && setz({ lage: "da", daten }), () => da && setz({ lage: "fehler", nochmal: () => { setz({ lage: "laedt" }); setVersuch((v) => v + 1); } }));
    return () => { da = false; };
  }, [versuch, lade]);
  return z;
}
export const useKurse = () => useLaden(ladeKurse);
export const useVerlauf = () => useLaden(ladeVerlauf);

/** Ab diesem Alter formulieren wir in der Vergangenheit und verweisen auf die Seite der VHS. */
export const ALT_AB_TAGEN = 2;

export function alsCsv(name: string, kopf: string[], zeilen: (string | number)[][]) {
  const zelle = (x: string | number) => {
    if (typeof x === "number") return String(x).replace(".", ",");
    const s = /^[=+\-@]/.test(x) ? `'${x}` : x;
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  ladeHerunter(new Blob(["\uFEFF" + [kopf, ...zeilen].map((z) => z.map(zelle).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }), `${name}.csv`);
}
export function ladeHerunter(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
