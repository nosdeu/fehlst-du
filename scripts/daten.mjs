// Holt die offenen Kursdaten, prüft sie und schreibt kleine JSON-Dateien für die Website.
//
//   node scripts/daten.mjs                                  Netz → public/daten
//   node scripts/daten.mjs --ziel ../zweig --zustand ../zweig   andere Verzeichnisse
//   node scripts/daten.mjs --datei Kurse.json --stand 2026-12-21T05:16:52Z   lokale Datei
//
// Hat sich weder die Quelle (ETag) noch die Aufbereitung (VERSION) geändert, endet das Skript nach einer einzigen kleinen Anfrage.
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { VERSION, baueKurse, beobachte, kurslisteAus, pruefe, verlauf } from "./aufbereiten.mjs";
import { baueTexte } from "./texte.mjs";

const QUELLE = "https://www.vhsit.berlin.de/VHSKURSE/OpenData/Kurse.json";
const BILDUNGSZEIT = "https://www.berlin.de/sen/arbeit/weiterbildung/bildungszeit/suche/index.php/index/all.json?q=";
const KOPF = { "User-Agent": "Open-Data-Client/1.0" };

const { values: o } = parseArgs({ options: { ziel: { type: "string", default: "public/daten" }, datei: { type: "string" }, stand: { type: "string" }, bildungszeit: { type: "string" }, zustand: { type: "string", default: "daten-zustand" } } });
const pfad = (n) => join(o.ziel, n), MERKER = join(o.zustand, "beobachtung.json");
const lies = async (p) => { try { return JSON.parse(await readFile(p, "utf8")); } catch { return null; } };
const schreib = async (p, d) => { await writeFile(p + ".neu", JSON.stringify(d)); await rename(p + ".neu", p); };

async function hole(url, kopf = {}) {
  for (let versuch = 1; ; versuch++) {
    try {
      const r = await fetch(url, { headers: { ...KOPF, ...kopf }, signal: AbortSignal.timeout(240_000) });
      if (r.ok || r.status === 304) return r;
      throw new Error(`HTTP ${r.status}`);
    } catch (e) {
      if (versuch === 3) throw new Error(`${url}: ${e.message}`);
      await new Promise((f) => setTimeout(f, versuch * 5000));
    }
  }
}

for (const d of [o.ziel, o.zustand]) await mkdir(d, { recursive: true });
const [status, vorher] = [await lies(pfad("status.json")), await lies(pfad("kurse.json"))];

let roh, stand, etag = null;
if (o.datei) {
  if (!o.stand) throw new Error("Zu --datei gehört --stand (Zeitpunkt der Datei, ISO 8601).");
  roh = JSON.parse((await readFile(o.datei, "utf8")).replace(/^\uFEFF/, ""));
  stand = new Date(o.stand).toISOString();
} else {
  const r = await hole(QUELLE, status?.etag && status.version === VERSION ? { "If-None-Match": status.etag } : {});
  if (r.status === 304) { console.log(`Unverändert seit ${status.stand}. Nichts zu tun.`); process.exit(0); }
  etag = r.headers.get("etag");
  stand = new Date(r.headers.get("last-modified") ?? Date.now()).toISOString();
  roh = JSON.parse((await r.text()).replace(/^\uFEFF/, ""));
}

// Zweite Quelle: anerkannte Bildungszeit-Angebote. Fällt sie aus, gelten die Schlagwörter der VHS.
let bzIds = new Set(), bzStand = "nicht erreichbar";
try {
  const bz = o.bildungszeit ? JSON.parse(await readFile(o.bildungszeit, "utf8")) : await (await hole(BILDUNGSZEIT)).json();
  for (const x of bz.index) { const m = /vhsit\.berlin\.de.*[?&]id=(\d+)/i.exec(x.externer_link ?? ""); if (m) bzIds.add(m[1]); }
  bzStand = "ok";
} catch (e) { console.warn("Bildungszeit übersprungen:", e.message); }

const { datei, bericht } = baueKurse(roh, stand, bzIds);
const fehler = pruefe(datei, vorher);
if (fehler.length) {
  console.error("Neue Datei verworfen, der alte Stand bleibt:\n - " + fehler.join("\n - "));
  process.exit(1);
}
const beob = beobachte(await lies(MERKER), datei);
await schreib(MERKER, beob);
await schreib(pfad("verlauf.json"), verlauf(await lies(pfad("verlauf.json")), beob, datei));
await schreib(pfad("kurse.json"), datei);
await Promise.all(Object.entries(baueTexte(kurslisteAus(roh), datei)).map(([n, d]) => schreib(pfad(`texte-${n}.json`), d)));
await schreib(pfad("status.json"), { version: VERSION, stand, etag, geholt: new Date().toISOString(), quelle: QUELLE, bildungszeit: bzStand, anerkannt: bzIds.size, ...bericht, kommend: datei.kurse.length });
console.log(`Stand ${stand}: ${datei.kurse.length} kommende Kurse.`, bericht);
