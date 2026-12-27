import assert from "node:assert/strict";
import test from "node:test";
import { kontaktAus } from "../scripts/aufbereiten.mjs";
import { baueTexte, fach, gewoehnlich, ohneHtml, sauber } from "../scripts/texte.mjs";

const P = [{ vorname: "Romy", name: "Beispiel-Koch" }];

test("HTML wird zu Zeilen und Listen", () => {
  assert.equal(ohneHtml("<p>Tee &amp; Kekse</p><ul><li>Schürze</li><li>Messer</li></ul>").trim(), "Tee & Kekse\n\n- Schürze\n\n- Messer");
  assert.equal(ohneHtml("&lt;b&gt;fett&lt;/b&gt; &#x1F64B;&#xFE0F;hier").trim(), "fett hier");
});
test("Sätze mit Namen der Kursleitung und deren Lebenslauf fallen weg", () => {
  assert.equal(sauber("Wir backen Brot. Romy Beispiel-Koch zeigt, wie es geht. Bitte Schürze mitbringen.", P), "Wir backen Brot. Bitte Schürze mitbringen.");
  assert.equal(sauber("Wir backen Brot.\n\nRomy Beispiel-Koch studierte in Wien.\nSie hat drei Bücher geschrieben.\n\nBitte Schürze mitbringen.", P), "Wir backen Brot.\n\nBitte Schürze mitbringen.");
  assert.equal(sauber("Wir backen Brot.\n\nInformationen zu Ihrer Kursleitung:\nIch komme aus Graz.", P), "Wir backen Brot.");
  assert.equal(sauber("Ein Abend mit Ana Sánchez und Tapas.\nKommen Sie hungrig!", [{ vorname: "Ana", name: "Sanchez Ruiz" }]), "Kommen Sie hungrig!");
});
test("Kontaktdaten und Buchungsschritte fallen weg", () => {
  const t = sauber("Yoga für alle. Fragen an yoga@example.org oder (030) 90295 1700. Mehr unter www.example.org/yoga.\n1. Klicken Sie oben auf \"In den Warenkorb\"\nPa4930F\nBequeme Kleidung hilft.", []);
  assert.equal(t, "Yoga für alle.\nBequeme Kleidung hilft.");
});
test("Preise, Uhrzeiten und ISBN bleiben erhalten", () => {
  const t = "Lehrbuch: Con piacere A1, ISBN 978-3-12-502202-7. Material: 15 € bar. Montag 18:00 bis 21:15 Uhr.";
  assert.equal(sauber(t, []), t);
});
test("Alltagswörter gelten nicht als Namen", () => {
  const v = [{ dozent: { vorname: "Eva", name: "Koch" }, text: { text: "Kochen mit Eva." } }, ...[1, 2, 3, 4].map(() => ({ dozent: [], text: { text: "Ein Koch und ein Topf." } }))];
  assert.ok(gewoehnlich(v).has("Koch")); assert.ok(!gewoehnlich(v).has("Eva"));
});
test("Texte landen im Fach ihrer Kennung, nur für Kurse in kurse.json", () => {
  const f = baueTexte([{ guid: "798807", text: [{ eigenschaft: "Beschreibung", text: "Hallo." }, { eigenschaft: "Zusatzinformation", text: "" }], zielgruppe: "Ältere" }, { guid: "5", text: { eigenschaft: "Beschreibung", text: "Weg." } }], { version: 3, stand: "x", kurse: [["798807"]] });
  assert.equal(fach("798807"), "07"); assert.equal(fach("5"), "05");
  assert.deepEqual(f["07"].texte, { 798807: ["Hallo.", "", "aeltere"] }); assert.deepEqual(f["05"].texte, {}); assert.equal(Object.keys(f).length, 100);
});
test("Kontakt einer Volkshochschule: Nummern einheitlich, keine Personen", () => {
  assert.deepEqual(kontaktAus({ mail: "VHS.TK@ba-tk.berlin.de", telefon: "90297 4055", link: "www.vhstk.de" }), ["vhs.tk@ba-tk.berlin.de", "030 90297 4055", "https://www.vhstk.de"]);
  for (const t of ["(030) 902951700", "030 90295-1700", "902951700"]) assert.equal(kontaktAus({ mail: "a@b.de", telefon: t })[1], "030 90295 1700");
  assert.equal(kontaktAus({ mail: null, telefon: "Die Prüfungszentrale nimmt keine Anmeldungen vor." }), null);
});
