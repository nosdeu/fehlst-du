// Summiert die Einwohnerzahlen der Blöcke aus dem Umweltatlas zu den heutigen zwölf Bezirken.
// Aufruf: node scripts/einwohner.mjs   (Ergebnis steht in src/lib/bezirke.ts)
const URL_WFS = "https://gdi.berlin.de/services/wfs/ua_einwohnerdichte_2025?service=WFS&version=2.0.0&request=GetFeature" +
  "&typeNames=ua_einwohnerdichte_2025:ua_einwohnerdichte_2025&propertyName=schluessel,ew2025&outputFormat=application/json";

// Die ersten zwei Stellen des Schlüssels sind die 23 Bezirke vor der Reform von 2001.
const HEUTE = {
  Mitte: ["01", "02", "03"], "Friedrichshain-Kreuzberg": ["05", "06"], Pankow: ["04", "18", "19"],
  "Charlottenburg-Wilmersdorf": ["07", "09"], Spandau: ["08"], "Steglitz-Zehlendorf": ["10", "12"],
  "Tempelhof-Schöneberg": ["11", "13"], Neukölln: ["14"], "Treptow-Köpenick": ["15", "16"],
  "Marzahn-Hellersdorf": ["21", "23"], Lichtenberg: ["17", "22"], Reinickendorf: ["20"],
};
const { features } = await (await fetch(URL_WFS)).json();
const alt = {};
for (const { properties: p } of features) alt[p.schluessel.slice(0, 2)] = (alt[p.schluessel.slice(0, 2)] ?? 0) + (p.ew2025 ?? 0);
const neu = Object.fromEntries(Object.entries(HEUTE).map(([b, k]) => [b, k.reduce((s, x) => s + (alt[x] ?? 0), 0)]));
console.table(neu);
console.log("Berlin:", Object.values(neu).reduce((a, b) => a + b, 0));
