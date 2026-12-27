/**
 * Suche ohne Server und ohne KI: Regeln, Synonyme und Tippfehlertoleranz.
 * Ein Suchfeld versteht Thema, Niveau, Bezirk, Wochentag, Tageszeit und „online“ – auf Deutsch, Englisch und Spanisch.
 */
import { BEZIRKE, ORTSTEILE, bezirkIndex } from "./bezirke.ts";
import type { Kurs } from "./kurs.ts";
import { THEMEN } from "./themen.ts";

export const falte = (s: string) =>
  s.toLowerCase().replace(/ß/g, "ss").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[*:_]innen\b/g, "innen");

export interface Filter {
  bezirk: number | null; tage: number; zeit: "morgens" | "nachmittags" | "abends" | null;
  online: boolean | null; niveau: string | null; barrierefrei: boolean; bildungszeit: boolean; fastVoll: boolean; themen: number[] | null;
}
export const LEER: Filter = { bezirk: null, tage: 0, zeit: null, online: null, niveau: null, barrierefrei: false, bildungszeit: false, fastVoll: false, themen: null };

const TAGE: Record<string, number> = {
  montag: 1, montags: 1, monday: 1, lunes: 1, dienstag: 2, dienstags: 2, tuesday: 2, martes: 2, mittwoch: 4, mittwochs: 4, wednesday: 4, miercoles: 4,
  donnerstag: 8, donnerstags: 8, thursday: 8, jueves: 8, freitag: 16, freitags: 16, friday: 16, viernes: 16, samstag: 32, samstags: 32, sonnabend: 32, saturday: 32, sabado: 32,
  sonntag: 64, sonntags: 64, sunday: 64, domingo: 64, wochenende: 96, wochenends: 96, weekend: 96, finde: 96,
};
const ZEIT: Record<string, Filter["zeit"]> = {
  morgens: "morgens", vormittag: "morgens", vormittags: "morgens", morning: "morgens", manana: "morgens", mananas: "morgens",
  nachmittag: "nachmittags", nachmittags: "nachmittags", afternoon: "nachmittags", tarde: "nachmittags", tardes: "nachmittags",
  abend: "abends", abends: "abends", evening: "abends", evenings: "abends", noche: "abends", noches: "abends",
};
const ONLINE: Record<string, boolean> = { online: true, digital: true, zuhause: true, prasenz: false, "vor-ort": false, presencial: false };
const FULLWORT = new Set("ich will wollen mochte lernen einen eine ein der die das den dem in im am an und oder mit fur von zu kurs kurse vhs berlin course courses class classes learn learning the a to for with and of near i want curso cursos clase clases aprender de el la los las en para con y un una por quiero".split(" "));

/** Suchwort → deutsche Entsprechungen, wie sie in Kurstiteln und Schlagwörtern stehen (alles gefaltet). */
const SYNONYME: Record<string, string[]> = {
  joga: ["yoga"], joggen: ["laufen", "lauf"], pc: ["computer", "edv"], rechner: ["computer"], ki: ["ki", "kunstliche intelligenz"], ai: ["ki", "kunstliche intelligenz"], ia: ["ki", "kunstliche intelligenz"],
  topfern: ["keramik", "topfer"], ton: ["keramik"], fotografieren: ["foto"], backen: ["back"], brot: ["brot"], singen: ["sing", "chor", "gesang"], klavier: ["klavier", "piano"], piano: ["klavier", "piano"],
  gitarre: ["gitarre"], wandern: ["wander"], nahmaschine: ["nahen"], schneidern: ["schneider", "nahen"], tai: ["tai", "taiji"], chi: ["chi", "taiji", "qi gong"], qigong: ["qi gong", "qigong"], selbstverteidigung: ["selbstverteidigung", "selbstbehauptung"],
  excel: ["excel"], programmieren: ["programmier", "python"], steuer: ["steuer"], geld: ["geld", "finanz", "etf"], daf: ["deutsch"], dgs: ["gebardensprache"], gebarden: ["gebardensprache"], anfanger: ["anfang", "a1", "grundlagen", "grundkurs", "einsteiger", "einfuhrung"], einsteiger: ["einsteiger", "anfang", "a1", "grundlagen"], fortgeschrittene: ["fortgeschritten", "aufbau", "b1", "b2"], rucken: ["rucken", "wirbelsaule"], senioren: ["senior"], kinder: ["kinder", "kind", "eltern"], griechisch: ["griechisch"],
  // Englisch
  german: ["deutsch"], english: ["englisch"], spanish: ["spanisch"], french: ["franzosisch"], italian: ["italienisch"], turkish: ["turkisch"], polish: ["polnisch"], russian: ["russisch"], arabic: ["arabisch"], japanese: ["japanisch"], chinese: ["chinesisch"], korean: ["koreanisch"], portuguese: ["portugiesisch"], greek: ["griechisch"], swedish: ["schwedisch"], dutch: ["niederlandisch"], ukrainian: ["ukrainisch"], "sign-language": ["gebardensprache"],
  cooking: ["koch", "kuche"], baking: ["back"], sewing: ["nahen"], pottery: ["keramik", "topfer"], ceramics: ["keramik"], painting: ["malen", "malerei"], drawing: ["zeichnen"], photography: ["foto"], dance: ["tanz"], dancing: ["tanz"], music: ["musik"], guitar: ["gitarre"], writing: ["schreib"], theatre: ["theater"], theater: ["theater"], improv: ["improvisation"], swimming: ["schwimm", "aqua"], back: ["rucken", "back"], relaxation: ["entspannung"], meditation: ["meditation"], beginners: ["anfang", "a1", "grundlagen", "einsteiger"], beginner: ["anfang", "a1", "grundlagen", "einsteiger"], advanced: ["fortgeschritten", "aufbau"], money: ["geld", "finanz"], taxes: ["steuer"], woodwork: ["holz"], jewellery: ["schmuck"], jewelry: ["schmuck"], bike: ["fahrrad"], history: ["geschichte"], coding: ["programmier", "python"],
  // Spanisch
  aleman: ["deutsch"], ingles: ["englisch"], espanol: ["spanisch"], castellano: ["spanisch"], frances: ["franzosisch"], italiano: ["italienisch"], turco: ["turkisch"], polaco: ["polnisch"], ruso: ["russisch"], arabe: ["arabisch"], japones: ["japanisch"], chino: ["chinesisch"], coreano: ["koreanisch"], portugues: ["portugiesisch"], griego: ["griechisch"], sueco: ["schwedisch"], ucraniano: ["ukrainisch"],
  cocina: ["koch", "kuche"], cocinar: ["koch", "kuche"], pan: ["brot"], coser: ["nahen"], costura: ["nahen"], ceramica: ["keramik"], alfareria: ["keramik", "topfer"], pintura: ["malen", "malerei"], pintar: ["malen", "malerei"], dibujo: ["zeichnen"], dibujar: ["zeichnen"], fotografia: ["foto"], baile: ["tanz"], bailar: ["tanz"], danza: ["tanz"], musica: ["musik"], guitarra: ["gitarre"], cantar: ["sing", "chor", "gesang"], escribir: ["schreib"], escritura: ["schreib"], teatro: ["theater"], gimnasia: ["gymnastik"], espalda: ["rucken"], relajacion: ["entspannung"], meditacion: ["meditation"], principiantes: ["anfang", "a1", "grundlagen", "einsteiger"], principiante: ["anfang", "a1", "grundlagen", "einsteiger"], ordenador: ["computer", "edv"], informatica: ["computer", "edv"], dinero: ["geld", "finanz"], impuestos: ["steuer"], madera: ["holz"], joyas: ["schmuck"], bici: ["fahrrad"], historia: ["geschichte"], ninos: ["kinder", "eltern"],
};

export interface Index { kurse: Kurs[]; name: string[]; rest: string[]; woerter: string[] }

export function baueIndex(kurse: Kurs[]): Index {
  const name: string[] = [], rest: string[] = [], zaehler = new Map<string, number>();
  for (const k of kurse) {
    const n = falte(k.name);
    const r = falte(`${k.unter} ${k.tags.join(" ")} ${THEMEN[k.thema].de} ${k.nr}`);
    name.push(n); rest.push(r);
    for (const w of new Set(`${n} ${r}`.split(/[^a-z0-9]+/))) if (w.length > 3) zaehler.set(w, (zaehler.get(w) ?? 0) + 1);
  }
  return { kurse, name, rest, woerter: [...zaehler].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).map(([w]) => w) };
}

/** Höchstens ein Tippfehler: ersetzen, einfügen, auslassen oder zwei Buchstaben vertauschen. */
export function fastGleich(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const ra = a.slice(i), rb = b.slice(i);
  return ra.slice(1) === rb.slice(1) || ra.slice(1) === rb || ra === rb.slice(1) ||
    (ra.length > 1 && ra[0] === rb[1] && ra[1] === rb[0] && ra.slice(2) === rb.slice(2));
}

export interface Begriff { eingabe: string; gemeint: string[]; korrigiert: string | null }
export interface Verstanden { filter: Filter; begriffe: Begriff[] }

export function verstehe(anfrage: string, index: Index, basis: Filter = LEER): Verstanden {
  const filter: Filter = { ...basis }, begriffe: Begriff[] = [];
  let q = falte(anfrage).replace(/prenzlauer berg/g, "prenzlauer-berg").replace(/vor ort/g, "vor-ort").replace(/sign language/g, "sign-language").replace(/fin de semana/g, "finde");
  for (const b of BEZIRKE) { const n = falte(b.name); if (b.einwohner && q.includes(n)) { filter.bezirk = bezirkIndex(b.name); q = q.replace(n, " "); } }
  for (const w of q.split(/[^a-z0-9.\-]+/)) {
    const t = w.replace(/^[.\-]+|[.\-]+$/g, "");
    if (!t || FULLWORT.has(t)) continue;
    if (/^[abc][12](\.\d)?$/.test(t)) { filter.niveau = t.toUpperCase(); continue; }
    if (t in ORTSTEILE) { filter.bezirk = bezirkIndex(ORTSTEILE[t]); continue; }
    if (t in TAGE) { filter.tage |= TAGE[t]; continue; }
    if (t in ZEIT) { filter.zeit = ZEIT[t]; continue; }
    if (t in ONLINE) { filter.online = ONLINE[t]; continue; }
    if (t === "barrierefrei" || t === "rollstuhl" || t === "accessible" || t === "accesible") { filter.barrierefrei = true; continue; }
    if (t === "bildungszeit" || t === "bildungsurlaub") { filter.bildungszeit = true; continue; }
    begriffe.push(deute(t, index));
  }
  return { filter, begriffe };
}

const enthaelt = (index: Index, t: string) => index.name.some((n) => n.includes(t)) || index.rest.some((r) => r.includes(t));

function deute(t: string, index: Index): Begriff {
  if (SYNONYME[t]) return { eingabe: t, gemeint: SYNONYME[t], korrigiert: null };
  const stamm = t.length > 6 ? t.replace(/(kurse|kurs)$/, "") : t;
  if (stamm !== t) return deute(stamm, index);
  if (enthaelt(index, t)) return { eingabe: t, gemeint: [t], korrigiert: null };
  if (t.length > 3) {
    const nahe = Object.keys(SYNONYME).find((w) => w.length > 4 && fastGleich(t, w)) ;
    const wort = index.woerter.find((w) => fastGleich(t, w)) ?? index.woerter.find((w) => w.length > t.length && fastGleich(t, w.slice(0, t.length)));
    if (wort) return { eingabe: t, gemeint: [wort], korrigiert: wort };
    if (nahe) return { eingabe: t, gemeint: SYNONYME[nahe], korrigiert: nahe };
    // Flexionsendung abschneiden: „kochen“ findet auch „Kochkurs“
    const kurz = t.replace(/(en|er|e|n|s)$/, "");
    if (kurz.length > 3 && enthaelt(index, kurz)) return { eingabe: t, gemeint: [kurz], korrigiert: null };
  }
  return { eingabe: t, gemeint: [t], korrigiert: null };
}

const passtZeit = (k: Kurs, z: Filter["zeit"]) => k.von >= 0 && (z === "morgens" ? k.von < 720 : z === "nachmittags" ? k.von >= 720 && k.von < 1020 : k.von >= 1020);

export function passt(k: Kurs, f: Filter): boolean {
  return (!f.themen || f.themen.includes(k.thema)) && (f.bezirk === null || k.bezirk === f.bezirk) && (!f.tage || (k.tage & f.tage) !== 0 && (k.tage & ~f.tage) === 0) && (!f.zeit || passtZeit(k, f.zeit)) &&
    (f.online === null || k.online === f.online) && (!f.barrierefrei || k.barrierefrei) && (!f.bildungszeit || k.bildungszeit) &&
    (!f.fastVoll || (k.min > 1 && k.fehlt >= 1 && k.fehlt <= 3));
}

/** Worttreffer: am Wortanfang zählt mehr als mitten im Wort. */
function treffer(text: string, wort: string): number {
  const i = text.indexOf(wort);
  if (i < 0) return 0;
  return i === 0 || !/[a-z0-9]/.test(text[i - 1]) ? 2 : wort.length > 3 ? 1 : 0;
}

export function suche(index: Index, v: Verstanden, heute: string): Kurs[] {
  const erg: [Kurs, number][] = [], niveau = v.filter.niveau?.toLowerCase();
  const niveauRx = niveau ? new RegExp(`\\b${niveau.replace(".", "\\.")}${niveau.includes(".") ? "(?!\\d)" : ""}`) : null;
  aussen: for (let i = 0; i < index.kurse.length; i++) {
    const k = index.kurse[i];
    if (k.beginn <= heute || !passt(k, v.filter)) continue;
    if (niveauRx && !niveauRx.test(index.name[i])) continue;
    let punkte = 0;
    for (const b of v.begriffe) {
      let best = 0;
      for (const g of b.gemeint) best = Math.max(best, treffer(index.name[i], g) * 3, treffer(index.rest[i], g));
      if (!best) continue aussen;
      punkte += best;
    }
    erg.push([k, punkte]);
  }
  // Erst, was am besten passt; darin Kurse, denen fast niemand mehr fehlt; volle ans Ende.
  const rang = (k: Kurs) => (k.voll ? 9 : k.min > 1 && k.fehlt >= 1 && k.fehlt <= 3 ? k.fehlt + (k.berechtigung ? 0.5 : 0) : 4);
  const stufe = (p: number) => (v.begriffe.length ? (p >= v.begriffe.length * 6 ? 0 : p >= v.begriffe.length * 3 ? 1 : 2) : 0);
  return erg.sort(([a, p], [b, q]) => stufe(p) - stufe(q) || rang(a) - rang(b) || (a.beginn < b.beginn ? -1 : a.beginn > b.beginn ? 1 : 0)).map(([k]) => k);
}
