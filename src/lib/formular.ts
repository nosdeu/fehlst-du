/** Füllt das offizielle Anmeldeformular der Berliner Volkshochschulen im Browser aus. Nichts davon verlässt das Gerät. */
export type Zahlung = "sepa" | "ec" | "kredit" | "bar";
export interface Angaben {
  vorname: string; nachname: string; strasse: string; ort: string; mail: string; telefon: string; jahr: string;
  ermaessigung: boolean; zahlung: Zahlung | null; inhaber: string; iban: string; bank: string;
}
export interface KursAngaben { nr: string; titel: string; entgelt: string }

/** Prüfziffer nach ISO 13616: Buchstaben werden zu Zahlen, der Rest durch 97 muss 1 sein. */
export function ibanGueltig(eingabe: string): boolean {
  const s = eingabe.replace(/\s/g, "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s) || (s.startsWith("DE") && !/^DE\d{20}$/.test(s))) return false;
  let rest = 0;
  for (const z of s.slice(4) + s.slice(0, 4)) for (const c of String(parseInt(z, 36))) rest = (rest * 10 + Number(c)) % 97;
  return rest === 1;
}

/** Feldnamen im Original. „undefined“ ist dort das Feld für den Titel, „Vorname 2“ heißt c/o. */
const FELD = {
  nachname: "Familienname", vorname: "Vorname 1", strasse: "Straße", ort: "PLZ und Ort", telefon: "Telefon", mail: "EMail 1", jahr: "Geburtsjahr",
  nr: "KursnummerRow1", titel: "Kurstitel  StichwortRow1", entgelt: "Entgelt €Row1", datum: "Datum",
  inhaber: "Vorname und Name  Firmenbezeichnung", kontoStrasse: "Straße und Hausnummer", kontoOrt: "PLZ und Ort_2", bank: "Kreditinstitut", iban: "IBAN", kontoDatum: "Datum_2",
} as const;
const HAKEN = { ermaessigung: "Ich beantrage eine Ermäßigung", sepa: "mit SEPALastschriftmandat", ec: "mit ECKarte", kredit: "mit Kreditkarte", bar: "bar", einmalig: "einmalig" } as const;
/** Linien für die Unterschriften: Teilnehmer:in, Kontoinhaber:in. */
const UNTERSCHRIFT = ["fill_13", "fill_18"] as const;

type Bild = (text: string, hoehe: number) => Promise<{ png: Uint8Array; breite: number }>;

export async function fuelleFormular(leer: ArrayBuffer, kurs: KursAngaben, a: Angaben, unterschrift: Uint8Array | null, datum: string, bild: Bild): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts } = await import("pdf-lib");
  const pdf = await PDFDocument.load(leer), form = pdf.getForm(), seite = pdf.getPage(0), schrift = await pdf.embedFont(StandardFonts.Helvetica);
  const kasten = (name: string) => form.getTextField(name).acroField.getWidgets()[0].getRectangle();
  const schreibe = async (name: string, wert: string) => {
    if (!wert) return;
    const r = kasten(name), innen = r.width - 6;
    try {
      let g = 10; while (g > 6.500 && schrift.widthOfTextAtSize(wert, g) > innen) g -= 0.5;
      while (schrift.widthOfTextAtSize(wert, g) > innen) wert = `${wert.replace(/…$/, "").slice(0, -1).trimEnd()}…`;
      const f = form.getTextField(name); f.setText(wert); f.setFontSize(g);
    } catch {
      // Die eingebaute Schrift kennt nur westeuropäische Zeichen. Namen wie „Şahin“ oder „Łukasz“ kommen deshalb als Bild ins Feld.
      const b = await bild(wert, 10), png = await pdf.embedPng(b.png), m = Math.min(1, innen / b.breite);
      seite.drawImage(png, { x: r.x + 3, y: r.y + (r.height - 14 * m) / 2, width: b.breite * m, height: 14 * m });
    }
  };
  const sepa = a.zahlung === "sepa";
  for (const f of ["nachname", "vorname", "strasse", "ort", "telefon", "mail", "jahr"] as const) await schreibe(FELD[f], a[f].trim());
  await schreibe(FELD.nr, kurs.nr); await schreibe(FELD.titel, kurs.titel); await schreibe(FELD.entgelt, kurs.entgelt); await schreibe(FELD.datum, datum);
  if (a.ermaessigung) form.getCheckBox(HAKEN.ermaessigung).check();
  if (a.zahlung) form.getCheckBox(HAKEN[a.zahlung]).check();
  if (sepa) {
    form.getCheckBox(HAKEN.einmalig).check();
    await schreibe(FELD.inhaber, a.inhaber.trim()); await schreibe(FELD.kontoStrasse, a.strasse.trim()); await schreibe(FELD.kontoOrt, a.ort.trim()); await schreibe(FELD.bank, a.bank.trim());
    await schreibe(FELD.iban, a.iban.replace(/\s/g, "").toUpperCase().replace(/(.{4})(?=.)/g, "$1 ")); await schreibe(FELD.kontoDatum, datum);
  }
  const linien = UNTERSCHRIFT.map(kasten);
  if (unterschrift) {
    const png = await pdf.embedPng(unterschrift);
    for (const r of sepa ? linien : linien.slice(0, 1)) {
      const m = Math.min((r.width - 12) / png.width, 21 / png.height);
      seite.drawImage(png, { x: r.x + 10, y: r.y + 1, width: png.width * m, height: png.height * m });
    }
    form.flatten(); // Was unterschrieben ist, soll sich nicht mehr ändern.
  }
  return pdf.save();
}
