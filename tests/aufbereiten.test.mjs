import assert from "node:assert/strict";
import test from "node:test";
import { anzahlTage, baueKurse, beobachte, istOnline, kurslisteAus, ohneKontakt, ohneNamen, pruefe, verlauf } from "../scripts/aufbereiten.mjs";

const STAND = "2027-01-04T05:00:00.000Z";
// Erfundene Kurse und Personen im Aufbau der Originaldatei.
const kurs = (o = {}) => ({
  guid: "1", nummer: "Pa1", name: "Yoga am Abend", untertitel: null, bezirk: "Pankow", dvv_kategorie: { "@version": "2.0", "#text": "3.01" }, veranstaltungsart: "Kurs",
  minimale_teilnehmerzahl: "8", maximale_teilnehmerzahl: "12", aktuelle_teilnehmerzahl: "5", anzahl_termine: "4", beginn_datum: "2027-02-01", ende_datum: "2027-02-08", schlagwort: ["Yoga"],
  dozent: { vorname: "Erika", name: "Muster" }, preis: { betrag: "40.00", zusatz: "ermäßigt 25,50 €" },
  ortetermine: { adresse: { lehrstaette: "VHS", plz: "10405", strasse: "Beispielweg 1", breitengrad: "52.53", laengengrad: "13.42", behindertenzugang: "true" }, termin: [{ wochentag: "Montag", beginn_datum: "2027-02-01", beginn_uhrzeit: "18:00", ende_uhrzeit: "19:30" }, { wochentag: "Montag", beginn_datum: "2027-02-08", beginn_uhrzeit: "18:00", ende_uhrzeit: "19:30" }] }, ...o });
const roh = (...k) => ({ veranstaltungen: { veranstaltung: k } });

test("aktuelle_teilnehmerzahl wird als freie Plätze übernommen", () => {
  const z = baueKurse(roh(kurs()), STAND).datei.kurse[0];
  assert.deepEqual([z[10], z[11], z[12]], [8, 12, 5]); // 12 − 5 = 7 angemeldet, eine Person fehlt
  assert.equal(z[19], 180); assert.equal(z[16], 1); assert.deepEqual([z[17], z[18]], [1080, 1170]); assert.equal(z[23], 25.5);
});
test("Termine sind Kurstage, nicht die Unterrichtseinheiten aus anzahl_termine", () => {
  assert.equal(baueKurse(roh(kurs()), STAND).datei.kurse[0][15], 2);
  const tag = (d) => ({ beginn_datum: d });
  assert.equal(anzahlTage([tag("2027-02-01"), tag("2027-02-01")], "2027-02-01", "2027-02-01"), 1);
  assert.equal(anzahlTage([], "2027-02-01", "2027-02-01"), 1); assert.equal(anzahlTage([], "2027-02-01", "2027-03-01"), 0);
});
test("Vergangenes, Einzelangebote und Unbrauchbares fallen heraus und werden gezählt", () => {
  const { datei, bericht } = baueKurse(roh(kurs(), kurs({ guid: "2", beginn_datum: "2027-01-04" }), kurs({ guid: "3", maximale_teilnehmerzahl: "1" }), kurs({ guid: "4", bezirk: "Potsdam" }), kurs({ guid: "5", aktuelle_teilnehmerzahl: "unbekannt" })), STAND);
  assert.equal(datei.kurse.length, 1); assert.deepEqual([bericht.vergangen, bericht.einzel, bericht.unbrauchbar], [1, 1, 2]);
});
test("Namen und Kontaktdaten gelangen nicht in die Ausgabe", () => {
  assert.equal(ohneNamen("Aquarell - mit Erika Muster", [{ vorname: "Erika", name: "Muster" }]), "Aquarell");
  assert.equal(ohneNamen("Malen mit Musterfarben", [{ vorname: "Erika", name: "Muster" }]), "Malen mit Musterfarben");
  assert.equal(ohneKontakt("Spanisch A1, Anmeldung unter vhs@example.org"), "Spanisch A1");
  assert.equal(ohneKontakt("Yoga am Abend"), "Yoga am Abend");
  const s = JSON.stringify(baueKurse(roh(kurs({ name: "Aquarell mit Erika Muster", ansprechperson: { vorname: "Max", name: "Beispiel", mail: "max@example.org", telefon: "030 1" }, anmeldung: { mail: "vhs@example.org" } })), STAND).datei);
  for (const x of ["Muster", "Beispiel ", "max@example.org", "030 1"]) assert.ok(!s.includes(x), x);
  assert.ok(s.includes("vhs@example.org")); // Die allgemeine Adresse der Volkshochschule braucht man zum Anmelden.
});
test("Online-Erkennung", () => {
  assert.equal(istOnline("Spanisch A1", [], { lehrstaette: "Online" }), true);
  assert.equal(istOnline("Spanisch A1 (Onlinekurs)", ["Online-Kurs"], { lehrstaette: "VHS", plz: "10405" }), true);
  assert.equal(istOnline("Online-Marketing", [], { lehrstaette: "VHS", plz: "10405" }), false);
  assert.equal(istOnline("Excel, online oder vor Ort", ["Online-Kurs"], { lehrstaette: "Online" }), false);
});
test("Unerwarteter Aufbau bricht mit klarer Meldung ab", () => assert.throws(() => kurslisteAus({ kurse: [] }), /Unerwarteter Aufbau/));

const viele = (n, frei) => ({ version: 1, stand: STAND, kurse: baueKurse(roh(...Array.from({ length: n }, (_, i) => kurs({ guid: String(i + 1), beginn_datum: "2027-06-01", aktuelle_teilnehmerzahl: String(frei) }))), STAND).datei.kurse });
test("Prüfung hält verdächtige Dateien zurück", () => {
  assert.deepEqual(pruefe(viele(2000, 11), null), []);
  assert.match(pruefe(viele(100, 11), null).join(), /Nur 100/);
  assert.match(pruefe(viele(2000, 11), viele(6000, 11)).join(), /eingebrochen/);
  assert.match(pruefe(viele(2000, 1), null).join(), /Feldbedeutung/);
  assert.match(pruefe({ ...viele(2000, 11), stand: "2026-12-01T00:00:00.000Z" }, viele(2000, 11)).join(), /älter/);
});
test("Verlauf: vom Fehlen zur Mindestzahl, ohne Doppelzählung desselben Standes", () => {
  const a = baueKurse(roh(kurs(), kurs({ guid: "2", aktuelle_teilnehmerzahl: "9" })), "2027-01-04T05:00:00.000Z").datei;
  const b = baueKurse(roh(kurs({ aktuelle_teilnehmerzahl: "3" })), "2027-01-11T05:00:00.000Z").datei;
  let m = beobachte(null, a), v = verlauf(null, m, a); m = beobachte(m, b); v = verlauf(v, m, b); v = verlauf(v, m, b);
  assert.equal(v.staende.length, 2);
  assert.equal(v.gruppen[0].n, 0); // nach einer Woche noch offen, zählt also nicht mit
  const c = baueKurse(roh(kurs({ guid: "9", beginn_datum: "2027-05-01" })), "2027-02-03T05:00:00.000Z").datei;
  m = beobachte(m, c); v = verlauf(v, m, c);
  const g = Object.fromEntries(v.gruppen.map((x) => [x.id, x]));
  assert.equal(g["1"].n, 1); assert.equal(g["1"].erreicht, 1);
  assert.equal(m["2"][5], "2027-01-11"); // verschwunden, aber nicht als abgesagt gewertet
});
