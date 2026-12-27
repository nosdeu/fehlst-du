import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PDFDocument } from "pdf-lib";
import { DRINGEND_TAGE, auswahl, dringend, mitBeratung } from "../src/lib/dringend.ts";
import { fuelleFormular, ibanGueltig, type Angaben } from "../src/lib/formular.ts";
import { gruppeVon } from "../src/lib/gruppen.ts";
import { entpacke, tageBisEntscheidung, type KurseDatei } from "../src/lib/kurs.ts";
import { themaIndex } from "../src/lib/themen.ts";

const datei = JSON.parse(readFileSync(new URL("../public/daten/kurse.json", import.meta.url), "utf8")) as KurseDatei;
const heute = datei.stand.slice(0, 10), kurse = entpacke(datei, themaIndex);

test("IBAN: Prüfziffer, Länge und Leerzeichen", () => {
  assert.ok(ibanGueltig("DE89 3704 0044 0532 0130 00")); assert.ok(ibanGueltig("es9121000418450200051332"));
  for (const s of ["", "DE00 0000 0000 0000 0000 00", "DE89 3704 0044 0532 0130 01", "DE89 3704 0044 0532 0130", "hallo"]) assert.ok(!ibanGueltig(s), s);
});

test("„Diese Woche zählt’s“ zeigt nur Kurse, die man selbst noch buchen kann", () => {
  const d = kurse.filter((k) => dringend(k, heute));
  assert.ok(d.length > 0);
  for (const k of d) { const r = tageBisEntscheidung(k, heute); assert.ok(k.fehlt >= 1 && k.fehlt <= 3 && !k.voll && !mitBeratung(k) && r >= 0 && r <= DRINGEND_TAGE, String(k.id)); }
});

test("Die Auswahl mischt die Themen und wiederholt nichts", () => {
  const d = kurse.filter((k) => dringend(k, heute)), a = auswahl(d, 8), gruppen = new Set(d.map((k) => gruppeVon(k.thema).id));
  assert.equal(new Set(a.map((k) => k.id)).size, a.length);
  assert.equal(new Set(a.map((k) => gruppeVon(k.thema).id)).size, Math.min(gruppen.size, a.length));
  assert.deepEqual(auswahl([], 8), []);
});

/** Ein Formular mit denselben Feldnamen wie das Original der Volkshochschulen. */
async function leeresFormular() {
  const pdf = await PDFDocument.create(), seite = pdf.addPage([595, 842]), form = pdf.getForm(); let y = 810;
  for (const n of ["Familienname", "Vorname 1", "Straße", "PLZ und Ort", "Telefon", "EMail 1", "Geburtsjahr", "KursnummerRow1", "Kurstitel  StichwortRow1", "Entgelt €Row1", "Datum", "Vorname und Name  Firmenbezeichnung", "Straße und Hausnummer", "PLZ und Ort_2", "Kreditinstitut", "IBAN", "Datum_2", "fill_13", "fill_18"]) form.createTextField(n).addToPage(seite, { x: 40, y: (y -= 26), width: 240, height: 18 });
  for (const n of ["Ich beantrage eine Ermäßigung", "mit SEPALastschriftmandat", "mit ECKarte", "mit Kreditkarte", "bar", "einmalig"]) form.createCheckBox(n).addToPage(seite, { x: 40, y: (y -= 26), width: 12, height: 12 });
  return (await pdf.save()).buffer as ArrayBuffer;
}
const wer: Angaben = { vorname: "Erika", nachname: "Mustermann", strasse: "Beispielweg 1", ort: "10405 Berlin", mail: "test@example.org", telefon: "030 0000000", ermaessigung: false, zahlung: "sepa", iban: "de89370400440532013000" };
const kurs = { nr: "Mi1-001", titel: "Ein sehr langer Kurstitel, der in kein Feld der Welt passt, auch nicht in ein besonders breites Feld", entgelt: "59,40" };
/** 1 × 1 Pixel */
const punkt = Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", "base64"));

test("Das Formular bekommt Angaben, Kurs und Lastschrift, ohne Unterschrift bleibt es änderbar", async () => {
  const bilder: string[] = [], bild = async (t: string) => { bilder.push(t); return { png: punkt, breite: 20 }; };
  const form = (await PDFDocument.load(await fuelleFormular(await leeresFormular(), kurs, wer, null, "27.12.2026", bild))).getForm(), text = (n: string) => form.getTextField(n).getText();
  assert.equal(text("Familienname"), "Mustermann"); assert.equal(text("Vorname und Name  Firmenbezeichnung"), "Erika Mustermann"); assert.equal(text("KursnummerRow1"), "Mi1-001"); assert.equal(text("Datum"), "27.12.2026");
  assert.equal(text("IBAN"), "DE89 3704 0044 0532 0130 00"); assert.match(text("Kurstitel  StichwortRow1")!, /…$/);
  assert.ok(form.getCheckBox("mit SEPALastschriftmandat").isChecked()); assert.ok(form.getCheckBox("einmalig").isChecked()); assert.ok(!form.getCheckBox("bar").isChecked());
  assert.deepEqual(bilder, []);
});

test("Namen mit Buchstaben, die der PDF-Schrift fehlen, gehen nicht verloren; unterschrieben ist es fest", async () => {
  const bilder: string[] = [], bild = async (t: string) => { bilder.push(t); return { png: punkt, breite: 20 }; };
  const pdf = await PDFDocument.load(await fuelleFormular(await leeresFormular(), kurs, { ...wer, vorname: "Şeyma", nachname: "Łukasz", zahlung: "bar" }, punkt, "27.12.2026", bild));
  assert.deepEqual(bilder.sort(), ["Łukasz", "Şeyma"].sort()); assert.equal(pdf.getForm().getFields().length, 0);
});
