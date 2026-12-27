/**
 * Bezirke und Einwohnerzahlen.
 * Quelle Einwohner: „Einwohnerdichte 2025 (Umweltatlas)“, Amt für Statistik Berlin-Brandenburg, CC BY 3.0 DE.
 * Je Block summiert und den heutigen Bezirken zugeordnet, siehe scripts/einwohner.mjs.
 */
export const BEZIRKE = [
  { name: "Charlottenburg-Wilmersdorf", kurz: "Charl.-Wilmersd.", einwohner: 343625 },
  { name: "Friedrichshain-Kreuzberg", kurz: "Friedr.-Kreuzb.", einwohner: 292776 },
  { name: "Lichtenberg", kurz: "Lichtenberg", einwohner: 318255 },
  { name: "Marzahn-Hellersdorf", kurz: "Marzahn-Hell.", einwohner: 296687 },
  { name: "Mitte", kurz: "Mitte", einwohner: 397879 },
  { name: "Neukölln", kurz: "Neukölln", einwohner: 331604 },
  { name: "Pankow", kurz: "Pankow", einwohner: 428894 },
  { name: "Reinickendorf", kurz: "Reinickendorf", einwohner: 271755 },
  { name: "Spandau", kurz: "Spandau", einwohner: 261260 },
  { name: "Steglitz-Zehlendorf", kurz: "Steglitz-Zehl.", einwohner: 309326 },
  { name: "Tempelhof-Schöneberg", kurz: "Tempelh.-Schöneb.", einwohner: 358835 },
  { name: "Treptow-Köpenick", kurz: "Treptow-Köp.", einwohner: 302609 },
  { name: "Servicezentrum", kurz: "Servicezentrum", einwohner: 0 },
] as const;

export const bezirkIndex = (name: string) => BEZIRKE.findIndex((b) => b.name === name);

/** Ortsteile und Kurzformen, mit denen Menschen suchen (gefaltet, ohne Umlaute). */
export const ORTSTEILE: Record<string, string> = {
  charlottenburg: "Charlottenburg-Wilmersdorf", wilmersdorf: "Charlottenburg-Wilmersdorf", westend: "Charlottenburg-Wilmersdorf",
  friedrichshain: "Friedrichshain-Kreuzberg", kreuzberg: "Friedrichshain-Kreuzberg", xhain: "Friedrichshain-Kreuzberg",
  lichtenberg: "Lichtenberg", hohenschonhausen: "Lichtenberg", karlshorst: "Lichtenberg",
  marzahn: "Marzahn-Hellersdorf", hellersdorf: "Marzahn-Hellersdorf",
  mitte: "Mitte", wedding: "Mitte", moabit: "Mitte", tiergarten: "Mitte",
  neukolln: "Neukölln", britz: "Neukölln", rudow: "Neukölln",
  pankow: "Pankow", weissensee: "Pankow", "prenzlauer-berg": "Pankow", prenzlauer: "Pankow",
  reinickendorf: "Reinickendorf", tegel: "Reinickendorf", spandau: "Spandau",
  steglitz: "Steglitz-Zehlendorf", zehlendorf: "Steglitz-Zehlendorf", lichterfelde: "Steglitz-Zehlendorf",
  tempelhof: "Tempelhof-Schöneberg", schoneberg: "Tempelhof-Schöneberg", friedenau: "Tempelhof-Schöneberg",
  treptow: "Treptow-Köpenick", kopenick: "Treptow-Köpenick", adlershof: "Treptow-Köpenick",
};
