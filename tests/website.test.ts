import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { mitUtm, ohneAnhang } from "../src/lib/adresse.ts";
import { de } from "../src/i18n/de.ts";
import { en } from "../src/i18n/en.ts";
import { es } from "../src/i18n/es.ts";
import { aehnliche } from "../src/lib/aehnlich.ts";
import { FELDER, entpacke, plusTage, tageBisEntscheidung, type KurseDatei } from "../src/lib/kurs.ts";
import { fehlendeVerteilung, jeBezirk, jeThema, kennzahlen, knappste, waehle, wirkung, zwillinge } from "../src/lib/statistik.ts";
import { baueIndex, fastGleich, suche, verstehe } from "../src/lib/suche.ts";
import { THEMEN, themaIndex } from "../src/lib/themen.ts";

const datei = JSON.parse(readFileSync(new URL("../public/daten/kurse.json", import.meta.url), "utf8")) as KurseDatei;
const heute = datei.stand.slice(0, 10), kurse = entpacke(datei, themaIndex), index = baueIndex(kurse);
const finde = (q: string) => suche(index, verstehe(q, index), heute);

test("Datei hat die dokumentierten Spalten", () => { assert.deepEqual([...datei.felder], [...FELDER]); assert.ok(kurse.length > 1500); });
test("Suche versteht Tippfehler, Synonyme, Bezirk, Zeit und drei Sprachen", () => {
  const yoga = finde("Joga abends Pankow");
  assert.ok(yoga.length > 0); assert.ok(yoga.every((k) => k.bezirk === yoga[0].bezirk && k.von >= 17 * 60));
  assert.ok(verstehe("Spansich", index).begriffe[0].korrigiert);
  for (const q of ["Kochen", "cocina", "cooking"]) assert.ok(finde(q).length > 50, q);
  assert.equal(finde("quidditch").length, 0);
  assert.ok(finde("nähen am wochenende").every((k) => k.tage & 96));
});
test("Tippfehler nur bei fast gleichen Wörtern", () => { assert.ok(fastGleich("spansich", "spanisch")); assert.ok(!fastGleich("malen", "tanzen")); });
test("Kennzahlen passen zueinander", () => {
  const w = waehle(kurse, heute, { tage: 90, bezirk: null, format: "alle" }), z = kennzahlen(w), v = fehlendeVerteilung(w);
  assert.equal(v.reduce((s, x) => s + x.kurse, 0), z.unter); assert.equal(v[0].kurse, z.eine);
  assert.equal(jeBezirk(w).reduce((s, x) => s + x.unter, 0), z.unter);
  assert.ok(jeThema(w).every((x) => x.kurse >= 15 && x.voll + x.unter <= 1));
  const f = wirkung(w); assert.equal(f(0).kurse, 0); assert.equal(f(z.eine).kurse, z.eine); assert.equal(f(z.eine).dabei, z.wartendeEine); assert.ok(f(1e6).kurse === z.unter);
});
test("Ähnliche Kurse sind buchbar, künftig und nicht derselbe", () => {
  for (const k of kurse.filter((x) => x.voll).slice(0, 60)) for (const { kurs } of aehnliche(k, kurse, heute)) assert.ok(kurs.id !== k.id && !kurs.voll && kurs.beginn > heute);
});
test("Countdown endet eine Woche vor Beginn", () => assert.equal(tageBisEntscheidung({ ...kurse[0], beginn: plusTage(heute, 10) }, heute), 3));

const form = (x: unknown): unknown => (typeof x === "function" ? `f${x.length}` : Array.isArray(x) ? x.map(form) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, y]) => [k, form(y)])) : typeof x);
test("Alle drei Sprachen sind vollständig", () => {
  assert.deepEqual(form(en), form(de)); assert.deepEqual(form(es), form(de));
  assert.ok(THEMEN.every((t) => t.de && t.en && t.es));
});

test("Geteilte Links behalten die Suche, aber keine fremden Kennungen", () => {
  assert.equal(ohneAnhang("https://a.test/es?q=yoga&fbclid=abc&bezirk=2&utm_source=x#treffer"), "https://a.test/es?q=yoga&bezirk=2");
  assert.equal(ohneAnhang("https://a.test/?__lovable_token=geheim"), "https://a.test/"); assert.equal(ohneAnhang("https://a.test/statistik?frage=wochen"), "https://a.test/statistik?frage=wochen");
});

test("Links zu nosDeu tragen ihre Herkunft", () => {
  assert.equal(mitUtm("https://nosdeu.com", "header"), "https://nosdeu.com/?utm_source=fehlst-du&utm_medium=referral&utm_campaign=fehlst-du&utm_content=header");
  assert.equal(mitUtm("https://nosdeu.com/legal/aviso-legal", "impressum"), "https://nosdeu.com/legal/aviso-legal?utm_source=fehlst-du&utm_medium=referral&utm_campaign=fehlst-du&utm_content=impressum");
});

test("Volle Kurse finden nur Kurse mit genau demselben Titel, in denen noch jemand gebraucht wird", () => {
  const ks = waehle(kurse, heute, { tage: 90, bezirk: null, format: "alle" }), paare = zwillinge(ks);
  assert.ok(paare.length > 0);
  for (const p of paare) { assert.ok(p.voll.voll && p.frei.fehlt > 0 && !p.frei.voll); assert.equal(p.frei.name.toLowerCase().replace(/\W/g, ""), p.voll.name.toLowerCase().replace(/\W/g, "")); }
  const reihe = knappste(ks); assert.ok(reihe.every((k, i) => !i || k.fehlt >= reihe[i - 1].fehlt)); assert.equal(reihe.length, kennzahlen(ks).unter);
});
test("Jede Seite hat in jeder Sprache eine eigene Beschreibung und Vorschau", () => {
  for (const t of [de, en, es]) {
    const seiten = Object.values(t.meta.seiten);
    assert.equal(new Set([t.meta.teilen, ...seiten.map((s) => s[0])]).size, 4); assert.equal(new Set([t.meta.beschreibung, ...seiten.map((s) => s[1])]).size, 4);
    for (const [, b] of seiten) assert.ok(b.length >= 70 && b.length <= 170, b);
  }
});
test("Kein Text nennt die Werkzeuge, mit denen die Seite entstanden ist", () => {
  for (const l of ["de", "en", "es"]) assert.doesNotMatch(readFileSync(new URL(`../src/i18n/${l}.ts`, import.meta.url), "utf8"), /lovable|claude|anthropic/i, l);
});
