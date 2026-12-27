import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { GRUPPEN, gruppeVon, motiv } from "../src/lib/gruppen.ts";
import { entpacke, mitMindestzahl, type KurseDatei } from "../src/lib/kurs.ts";
import { THEMEN, themaIndex } from "../src/lib/themen.ts";
import { kursVorschau } from "../src/lib/vorschau.ts";

const text = readFileSync(new URL("../public/daten/kurse.json", import.meta.url), "utf8"), datei = JSON.parse(text) as KurseDatei, kurse = entpacke(datei, themaIndex);

test("Jedes Thema gehört zu genau einer Gruppe", () => {
  assert.deepEqual(GRUPPEN.flatMap((g) => g.themen).sort(), THEMEN.map((t) => t.id).sort());
  THEMEN.forEach((t, i) => assert.ok(gruppeVon(i), t.id));
});
test("Jede Gruppe hat ihre Farben im Stylesheet und ein Vorschaubild", () => {
  const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  for (const g of GRUPPEN) { assert.ok(css.includes(`.g-${g.id} { --g: ${g.hell}; --gk: ${g.kraft}; }`), g.id); assert.ok(readFileSync(new URL(`../public/teilen/${g.id}.png`, import.meta.url)).length > 1000); }
});
test("Jeder Kurs bekommt ein Symbol, Sprachkurse einen passenden Gruß", () => {
  for (const k of kurse) assert.ok(motiv(k).symbol, k.name);
  const gruss = (name: string) => motiv({ thema: THEMEN.findIndex((t) => t.id === "sprachen"), name, tags: [] }).gruss;
  assert.equal(gruss("Türkisch A1"), "Merhaba"); assert.equal(gruss("Portugiesisch A2"), "Olá"); assert.equal(gruss("Deutsche Gebärdensprache 1"), "");
});
test("Vorschau für geteilte Links liest dieselben Werte wie die Seite", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response(text));
  for (const k of [kurse[0], ...kurse.filter((_, i) => i % 400 === 7), kurse[kurse.length - 1]]) {
    const v = await kursVorschau(k.id, "https://daten.test"); assert.ok(v, k.id);
    for (const f of ["name", "thema", "bezirk", "online", "beginn", "ende", "tage", "von", "bis", "angemeldet", "voll"] as const) assert.equal(v[f], k[f], `${k.id} ${f}`);
    assert.equal(v.fehlt, mitMindestzahl(k) ? k.fehlt : 0, k.id);
  }
  assert.equal(await kursVorschau("1", "https://daten.test"), null); assert.equal(await kursVorschau("abc", "https://daten.test"), null);
});
