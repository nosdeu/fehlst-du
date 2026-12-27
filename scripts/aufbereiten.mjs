// Reine Funktionen zur Aufbereitung – ohne Netz und Dateisystem, damit sie testbar bleiben.
import { FELDER, plusTage, tageZwischen } from "../src/lib/kurs.ts";
import { bezirkIndex } from "../src/lib/bezirke.ts";

export const liste = (x) => (Array.isArray(x) ? x : x === null || x === undefined || x === "" ? [] : [x]);
const text = (x) => (typeof x === "string" ? x : (x?.["#text"] ?? "")).replace(/\s+/g, " ").trim();
const zahl = (x) => { const n = Number(x); return Number.isFinite(n) ? n : NaN; };
const TAGE = { Montag: 1, Dienstag: 2, Mittwoch: 4, Donnerstag: 8, Freitag: 16, Samstag: 32, Sonntag: 64 };

/** Interne Verwaltungs- und Formatschlagwörter, die beim Suchen nur stören. */
const INTERN = /^(BAMF|szenario_|level_|besonderheit_|thema_|Fragen auf|vhs\.cloud|vhs-Lernportal|Sonstiges|BigBlueButton|Online-?\s?(Kurs|Learning)|Onlinekurs|Präsenzkurs|eLearning|Webinar|Bildungszeit|Bildungsprämie|SCHLÜSSELQUALIFIKATIONEN|ARBEIT-BERUF-EDV|POLITIK-GESELLSCHAFT-UMWELT|SPRACHEN|KULTUR|GESUNDHEIT|BERUF|Beruf|GRUNDBILDUNG)/;

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Entfernt Namen von Lehrenden und Kontaktpersonen aus Titeln.
 * Sie stehen vereinzelt dort („… - mit Vorname Nachname“) und werden für die Auswertung nicht gebraucht.
 */
export function ohneNamen(titel, personen) {
  let t = titel;
  for (const p of personen) {
    const vor = text(p?.vorname), nach = text(p?.name);
    if (vor.length < 2 || nach.length < 2) continue;
    t = t.replace(new RegExp(`(\\s*[-–,:]?\\s*(?:unter (?:der )?Leitung von|mit|von|bei)(?:\\s+(?:der|dem|den))?(?:\\s+(?:Autor|Künstler|Fotograf|Dozent)(?:in)?)?)?\\s*${esc(vor)}\\s+${esc(nach)}(?![\\p{L}])`, "giu"), "");
  }
  return t === titel ? titel : t.replace(/\s{2,}/g, " ").replace(/[\s\-–,:]+$/, "").trim();
}

/** Entfernt E-Mail-Adressen samt Einleitung („Anmeldung unter …“). Angemeldet wird über die Kursseite. */
export const ohneKontakt = (s) => s.replace(/[\s\-–,;:(]*(?:\b(?:Anmeldung|Beratung|Kontakt|Infos?|E-?Mail)\b[^.;()]{0,40}?)?[\w.+-]+@[\w-]+(?:\.[\w-]+)+\)?/giu, "").trim();

/** Ob ein Kurs online ist, steht mal im Titel, mal im Schlagwort, mal im Ort. Zwei Hinweise genügen, einer nur ohne Adresse. */
export function istOnline(titel, schlagworte, adresse) {
  if (/oder vor ort|hybrid/i.test(titel)) return false;
  const imTitel = /online(?!-?marketing)|webinar|\bzoom\b/i.test(titel);
  const imTag = schlagworte.some((t) => /^(Online-?\s?Kurs|Onlinekurs|szenario_online|Webinar)$/i.test(t));
  const imOrt = /online|internet|\bzoom\b|virtuell|vhs\.cloud|bigblue/i.test(`${text(adresse?.lehrstaette)} ${text(adresse?.raum)}`);
  return (imOrt && (!text(adresse?.plz) || imTitel || imTag)) || (imTitel && imTag);
}

const uhr = (s) => { const m = /^(\d{1,2}):(\d{2})/.exec(s ?? ""); return m ? +m[1] * 60 + +m[2] : -1; };
const haeufigster = (xs) => {
  const z = new Map(); let best = -1, n = 0;
  for (const x of xs) { const c = (z.get(x) ?? 0) + 1; z.set(x, c); if (c > n) { n = c; best = x; } }
  return best;
};

export function kurslisteAus(roh) {
  const l = roh?.veranstaltungen?.veranstaltung;
  if (!Array.isArray(l)) throw new Error("Unerwarteter Aufbau: veranstaltungen.veranstaltung fehlt.");
  return l;
}

/** Allgemeine Adresse einer Volkshochschule für Anmeldungen: [E-Mail, Telefon, Website]. Keine Angaben zu Personen. */
export function kontaktAus(a) {
  const mail = text(a?.mail), roh = text(a?.telefon), link = text(a?.link);
  if (!/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(mail)) return null;
  const ziffern = roh.replace(/\D/g, "").replace(/^(0049|49(?=30))/, "").replace(/^0?30(?=\d{7,})/, "");
  return [mail.toLowerCase(), /^\d{6,9}$/.test(ziffern) ? `030 ${ziffern.slice(0, 5)} ${ziffern.slice(5)}`.trim() : "", link ? (/^https?:/.test(link) ? link : `https://${link}`) : ""];
}

/** Erhöhen, wenn sich die Aufbereitung ändert. Dann wird auch eine unveränderte Quelldatei neu verarbeitet. */
export const VERSION = 3;

/**
 * An wie vielen Tagen der Kurs stattfindet. Das Feld „anzahl_termine“ taugt dafür nicht: Es enthält fast immer
 * Unterrichtseinheiten von 45 Minuten. Fehlt die Terminliste und dauert der Kurs länger als einen Tag, bleibt es bei 0 = unbekannt.
 */
export const anzahlTage = (termine, beginn, ende) => new Set(termine.map((t) => t?.beginn_datum).filter(Boolean)).size || (beginn === ende ? 1 : 0);

/** Baut die kompakte Datei kurse.json aus der Originaldatei. `bzIds`: anerkannte Bildungszeit-Angebote. */
export function baueKurse(roh, stand, bzIds = new Set()) {
  const tag = stand.slice(0, 10);
  const orte = [], ortIndex = new Map(), tags = [], tagIndex = new Map(), kurse = [], kontakt = [];
  const bericht = { gesamt: 0, vergangen: 0, unbrauchbar: 0, einzel: 0, namenEntfernt: 0 };
  const merke = (arr, idx, schluessel, wert) => {
    let i = idx.get(schluessel);
    if (i === undefined) { i = arr.push(wert) - 1; idx.set(schluessel, i); }
    return i;
  };
  for (const v of kurslisteAus(roh)) {
    bericht.gesamt++;
    const min = zahl(v.minimale_teilnehmerzahl), max = zahl(v.maximale_teilnehmerzahl), frei = zahl(v.aktuelle_teilnehmerzahl);
    const beginn = text(v.beginn_datum), bezirk = bezirkIndex(text(v.bezirk));
    if (![min, max, frei].every(Number.isFinite) || !/^\d{4}-\d\d-\d\d$/.test(beginn) || !v.guid || !text(v.name) || bezirk < 0) { bericht.unbrauchbar++; continue; }
    kontakt[bezirk] ??= kontaktAus(v.anmeldung);
    if (beginn <= tag) { bericht.vergangen++; continue; }
    if (max <= 1) { bericht.einzel++; continue; }

    const personen = [...liste(v.dozent), ...liste(v.ansprechperson)];
    const name0 = text(v.name), unter0 = text(v.untertitel);
    const name = ohneKontakt(ohneNamen(name0, personen)), unter = ohneKontakt(ohneNamen(unter0, personen));
    if (name !== name0 || unter !== unter0) bericht.namenEntfernt++;

    const adressen = liste(v.ortetermine?.adresse), termine = liste(v.ortetermine?.termin);
    const schlagworte = liste(v.schlagwort).filter((t) => typeof t === "string");
    const online = istOnline(`${name0} ${unter0}`, schlagworte, adressen[0]);
    const a = online ? null : adressen.find((x) => text(x?.plz) || text(x?.lehrstaette));
    let ort = -1;
    if (a) {
      const lat = zahl(a.breitengrad), lon = zahl(a.laengengrad), ok = lat > 52 && lat < 53 && lon > 12 && lon < 15;
      const o = [text(a.lehrstaette), text(a.strasse), text(a.plz), ok ? +lat.toFixed(4) : null, ok ? +lon.toFixed(4) : null];
      ort = merke(orte, ortIndex, o.join("|"), o);
    }
    let tage = 0, minuten = 0; const von = [], bis = [];
    for (const t of termine) {
      tage |= TAGE[t?.wochentag] ?? 0;
      const s = uhr(t?.beginn_uhrzeit), e = uhr(t?.ende_uhrzeit);
      if (s >= 0) von.push(s);
      if (e >= 0) bis.push(e);
      if (s >= 0 && e > s) minuten += e - s;
    }
    const erm = /(\d{1,4}),(\d\d)/.exec(text(v.preis?.zusatz)), betrag = zahl(v.preis?.betrag);
    const eigene = [...new Set(schlagworte.map(text).filter((t) => t && !INTERN.test(t)).map((t) => (t === t.toUpperCase() && t.length > 3 ? t[0] + t.slice(1).toLowerCase() : t)))];
    kurse.push([
      String(v.guid), text(v.nummer), name, unter, bezirk, text(v.dvv_kategorie), text(v.veranstaltungsart) || "Kurs",
      online ? 1 : 0, a && adressen.every((x) => x?.behindertenzugang === "true") ? 1 : 0,
      bzIds.has(String(v.guid)) || v.veranstaltungsart === "Bildungsurlaub" || schlagworte.some((t) => t === "Bildungszeit" || t === "besonderheit_bildungszeit") ? 1 : 0,
      min, max, frei, beginn, text(v.ende_datum), anzahlTage(termine, beginn, text(v.ende_datum)), tage, haeufigster(von), haeufigster(bis), minuten,
      ort, eigene.map((t) => merke(tags, tagIndex, t, t)), Number.isFinite(betrag) ? betrag : 0, erm ? +`${erm[1]}.${erm[2]}` : null,
    ]);
  }
  kurse.sort((x, y) => (x[13] < y[13] ? -1 : x[13] > y[13] ? 1 : x[0] < y[0] ? -1 : 1));
  return { datei: { version: VERSION, stand, felder: FELDER, orte, tags, kontakt: Array.from(kontakt, (k) => k ?? null), kurse }, bericht };
}

/**
 * Hält auf, was unplausibel aussieht. Besser alte, richtig datierte Zahlen als falsche neue.
 */
export function pruefe(datei, vorher) {
  const k = datei.kurse, fehler = [];
  if (k.length < 1500) fehler.push(`Nur ${k.length} kommende Kurse.`);
  if (vorher && k.length < vorher.kurse.length * 0.4) fehler.push(`Kurszahl von ${vorher.kurse.length} auf ${k.length} eingebrochen.`);
  if (vorher && datei.stand < vorher.stand) fehler.push("Datei ist älter als die vorhandene.");
  const zuVielFrei = k.filter((z) => z[12] > z[11]).length;
  if (zuVielFrei > k.length * 0.02) fehler.push(`${zuVielFrei} Kurse mit mehr freien Plätzen als Höchstzahl.`);
  // Bedeutung des Feldes „aktuelle_teilnehmerzahl“: Es enthält die FREIEN Plätze. Kurse, die erst in
  // drei Monaten oder später beginnen, müssen deshalb überwiegend hohe Werte haben.
  const spaeter = k.filter((z) => z[10] > 1 && tageZwischen(datei.stand.slice(0, 10), z[13]) > 90);
  if (spaeter.length > 200) {
    const anteil = spaeter.reduce((s, z) => s + z[12] / z[11], 0) / spaeter.length;
    if (anteil < 0.5) fehler.push(`Feldbedeutung prüfen: späte Kurse zu ${Math.round((1 - anteil) * 100)} % belegt. Enthält aktuelle_teilnehmerzahl jetzt Anmeldungen statt freier Plätze?`);
  }
  return fehler;
}

/**
 * Beobachtung über die Zeit: je Kurs [fehlte zuerst, erster Stand, fehlt zuletzt, letzter Stand, Beginn, verschwunden?, Bezirk]
 * Nur Kurse, die beim ersten Sehen unter der Mindestzahl lagen.
 */
export function beobachte(alt, datei) {
  const tag = datei.stand.slice(0, 10), b = { ...(alt ?? {}) }, da = new Map(datei.kurse.map((z) => [z[0], z]));
  for (const [id, e] of Object.entries(b)) {
    if (e[4] <= tag || e[5]) continue;
    const z = da.get(id);
    if (!z) b[id] = [e[0], e[1], e[2], e[3], e[4], tag, e[6]];
    else b[id] = [e[0], e[1], Math.max(0, z[10] - (z[11] - z[12])), tag, z[13], 0, z[4]];
  }
  for (const z of datei.kurse) {
    const fehlt = z[10] - (z[11] - z[12]);
    if (z[10] > 1 && fehlt > 0 && !b[z[0]]) b[z[0]] = [fehlt, tag, fehlt, tag, z[13], 0, z[4]];
  }
  // Abgeschlossene Kurse nach gut einem Jahr vergessen
  const grenze = plusTage(tag, -400);
  for (const [id, e] of Object.entries(b)) if (e[4] < grenze) delete b[id];
  return b;
}

export const BEOBACHTET_TAGE = 28;
export const GRUPPEN = [["1", 1, 1], ["2-3", 2, 3], ["4-6", 4, 6], ["7+", 7, 999]];

export function verlauf(alt, beobachtung, datei) {
  const tag = datei.stand.slice(0, 10), fenster = datei.kurse.filter((z) => z[10] > 1 && tageZwischen(tag, z[13]) <= 45);
  const fehlt = (z) => Math.max(0, z[10] - (z[11] - z[12]));
  const stand = {
    stand: datei.stand, kurse: datei.kurse.length, fenster: fenster.length,
    unter: fenster.filter((z) => fehlt(z) > 0).length, eine: fenster.filter((z) => fehlt(z) === 1).length,
  };
  // Gezählt wird erst, was mehrfach gesehen wurde und entweder vier Wochen beobachtet ist, schon begonnen hat
  // oder verschwunden ist. Sonst drückten frisch aufgenommene, noch offene Kurse die Quote.
  const e = Object.values(beobachtung), mehrfach = e.filter((x) => x[5] || (x[3] > x[1] && (x[4] <= tag || tageZwischen(x[1], x[3]) >= BEOBACHTET_TAGE)));
  const gruppen = GRUPPEN.map(([id, a, b]) => {
    const g = mehrfach.filter((x) => x[0] >= a && x[0] <= b);
    return { id, n: g.length, erreicht: g.filter((x) => !x[5] && x[2] === 0).length, weg: g.filter((x) => x[5]).length };
  });
  const name = new Map(datei.kurse.map((z) => [z[0], z]));
  // Welcher Bezirk prägt die Beobachtung? Wichtig für die Einordnung auf der Statistikseite.
  const jeBezirk = new Map(), bekannt = mehrfach.length;
  for (const x of mehrfach) jeBezirk.set(x[6], (jeBezirk.get(x[6]) ?? 0) + 1);
  const [bezirk, anzahl] = [...jeBezirk].sort((p, q) => q[1] - p[1])[0] ?? [-1, 0];
  const neu = Object.entries(beobachtung).filter(([id, x]) => !x[5] && x[2] === 0 && x[3] === tag && x[1] < tag && name.has(id))
    .map(([id, x]) => ({ id, name: name.get(id)[2], bezirk: name.get(id)[4], fehlte: x[0], beginn: x[4] }))
    .sort((x, y) => (x.beginn < y.beginn ? -1 : 1)).slice(0, 40);
  const seit = e.reduce((m, x) => (x[1] < m ? x[1] : m), tag);
  const staende = [...(alt?.staende ?? []).filter((s) => s.stand !== datei.stand), stand].slice(-400);
  return { version: 1, seit, staende, gruppen, schwerpunkt: { bezirk, anteil: bekannt ? +(anzahl / bekannt).toFixed(3) : 0 }, erreicht: neu };
}
