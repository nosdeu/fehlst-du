// Kursbeschreibungen: Auszeichnung entfernen, Namen und Kontaktdaten weglassen. Ohne Netz und Dateisystem, damit es testbar bleibt.
import { liste } from "./aufbereiten.mjs";

/** So viele kleine Dateien entstehen: texte-00.json bis texte-99.json, nach den letzten zwei Ziffern der Kennung. */
export const fach = (id) => String(id).slice(-2).padStart(2, "0");

const ZEICHEN = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " ", auml: "ä", ouml: "ö", uuml: "ü", Auml: "Ä", Ouml: "Ö", Uuml: "Ü", szlig: "ß", ndash: "–", mdash: "–", bdquo: "„", ldquo: "“", rdquo: "”", sbquo: "‚", lsquo: "‘", rsquo: "’", hellip: "…", euro: "€", eacute: "é", egrave: "è", agrave: "à", aacute: "á", iacute: "í", oacute: "ó", ntilde: "ñ", ccedil: "ç", bull: "•", middot: "·", shy: "", deg: "°", frac12: "½" };
const entwirre = (s) => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&([a-z]+\d*);/gi, (g, n) => ZEICHEN[n] ?? g);

/** HTML zu Zeilen: Absätze und Listenpunkte bleiben, alles andere fällt weg. */
export const ohneHtml = (s) => entwirre(entwirre(String(s ?? ""))
  .replace(/<\s*li[^>]*>/gi, "\n- ").replace(/<\s*(br|\/p|\/div|\/h\d|\/li|\/ul|\/ol|\/tr)[^>]*>/gi, "\n").replace(/<[a-z/!][^>]*>/gi, "").replace(/<\/?[a-z]{1,4}$|<\/[a-z]{1,4}(?=\s)|<(?=\s|$)/gim, ""))
  .replace(/[\u00ad\u200b-\u200d\u2060\ufe0f\ufeff]/g, "").replace(/\p{Extended_Pictographic}/gu, "").replace(/[ \t\u00a0]+/g, " ").replace(/ ?\r?\n ?/g, "\n");

const KONTAKT = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+|\b(?:https?:\/\/|www\.)\S*|(?<![\w])@\w[\w.]+|\b[\w-]+\.(?:de|com|org|net|berlin|eu)(?:\/\S*)?(?![\w])|(?:\(0\d{2,4}\)|\b0\d{2,4}|\+49|Tel(?:efon)?\.?:?)[\s/-]*\d[\d\s/-]{4,}/giu;
const MARKE = "\u0001", BIO = /^(?:[-–•*\s]*)(?:(?:zu[rm]?|über (?:die|den)|ihre?|die|der)\s+)?(?:person|kurs-?leit\w*|dozent\w*|trainer\w*|referent\w*|lehrkraft|lehrerin|lehrer|autorin|autor|coach|künstlerin|künstler)\b[^.]{0,60}:/iu;
const AKZENT = { a: "aàáâãäå", c: "cçćč", e: "eèéêëę", i: "iìíîïı", n: "nñń", o: "oòóôõöø", s: "sśšş", u: "uùúûü", y: "yýÿ", z: "zźżž" };
/** Als Suchmuster, das Akzente überliest: Sanchez findet auch Sánchez. */
const esc = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/[aceinosuyz]/gi, (b) => { const k = b.toLowerCase(), r = AKZENT[k]; return `[${b === k ? r : r.toUpperCase()}]`; }), wort = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
/** Woran man Sätze eines Lebenslaufs erkennt, der auf den weggelassenen Namen folgt. */
const LEBEN = /(?<![\p{L}])(?:er|ihn|ihm|sein(?:e[mnrs]?)?|studiert?e?|promovierte?|geboren|aufgewachsen|lebt|lebte|unterrichtet|(?:hat|ist|war|arbeitet|leitet|spielt|begann) sie|sie (?:hat|ist|war|lebt|arbeitet|studierte|unterrichtet|leitet|spielt|wurde|begann|absolvierte|gründete|verfügt|bringt|schreibt|macht|kommt|liebt|gibt))(?![\p{L}])/iu;
const UEBER = /(?:kursleit|dozent|lehrkraft|trainer|referent|unterrichtende)\p{L}*[^.]{0,40}:$/iu;
/** Buchungsschritte des Portals, Kurscodes und Verweise, deren Link wir nicht übernehmen. */
const PORTAL = /warenkorb|zur kasse|klicken sie|einloggen|kurscode|zu[rm] (?:registrierung|kursbeitritt|anmeldung|kursteilnahme|lernplattform)|registrieren sie sich|schritte zur anmeldung|hilfe zur online|anmeldeformular|kontaktformular|^und$|^\d+[.)]?$|^ihrem kurs bei|folgende[nm]? link|^\([^)]{0,40}\)$|\bhier\b[^.]{0,40}(?:anmelden|buchen)|^[\p{L}]{0,4}\d{3,6}\p{L}{0,2}$|(?:finden|erhalten|gelangen|geht|buchen|anmelden|infos?|informationen)[^.]{0,50}\bhier\b|\(hier\)|\bhier[.:!]?$|\s[.]$/iu;
const saetze = (z) => z.split(/(?<=[.!?…:](?:["“”)])?)\s+(?=[\p{Lu}\d„"(\u0001\u0002])/u);

/** Wörter, die in vielen fremden Beschreibungen stehen, sind keine erkennbaren Namen („Koch“, „Klein“). */
export function gewoehnlich(veranstaltungen, abAnzahl = 4) {
  const namen = new Set(), zahl = new Map();
  for (const v of veranstaltungen) for (const p of liste(v.dozent)) for (const n of [p?.vorname, p?.name]) if (wort(n).length > 2) namen.add(wort(n));
  for (const v of veranstaltungen) {
    const eigene = new Set(liste(v.dozent).flatMap((p) => [wort(p?.vorname), wort(p?.name)])), da = new Set(liste(v.text).map((t) => ohneHtml(t?.text)).join(" ").match(/\p{Lu}[\p{L}-]+/gu) ?? []);
    for (const w of da) if (namen.has(w) && !eigene.has(w)) zahl.set(w, (zahl.get(w) ?? 0) + 1);
  }
  return new Set([...zahl].filter(([, n]) => n >= abAnzahl).map(([w]) => w));
}

/** Lässt jeden Satz weg, der eine Kursleitung nennt oder Kontaktdaten enthält, samt Lebenslauf dahinter. */
export function sauber(roh, personen = [], haeufig = new Set()) {
  let t = ohneHtml(roh).replace(KONTAKT, MARKE);
  const NAME = "\u0002";
  for (const p of personen) {
    const vor = wort(p?.vorname), nach = wort(p?.name);
    if (vor && nach) t = t.replace(new RegExp(`${esc(vor)}\\s+(?:[\\p{Lu}][\\p{L}.-]*\\s+)?${esc(nach)}(?![\\p{Ll}])`, "gu"), NAME);
    if (vor && nach.includes(" ")) t = t.replace(new RegExp(`${esc(vor)}\\s+${esc(nach.split(" ")[0])}(?![\\p{Ll}])`, "gu"), NAME);
    if (nach.length > 1) t = t.replace(new RegExp(`(?:Frau|Herrn?|Dr\\.|Prof\\.|Mag\\.|Dipl\\.[-\\p{L}.]*)\\s+(?:\\p{Lu}[\\p{L}-]+\\s+)?${esc(nach)}(?![\\p{Ll}])`, "gu"), NAME);
    for (const n of [nach, vor, ...vor.split(" ")]) if (n.length > 2 && !haeufig.has(n)) t = t.replace(new RegExp(`(?<![\\p{L}-])${esc(n)}s?(?![\\p{L}-])`, "gu"), NAME);
  }
  const aus = [];
  let lebenslauf = false, block = false;
  for (const zeile of t.split("\n")) {
    const z = zeile.trim();
    if (!z) { if (block === 1) block = false; aus.push(""); continue; }
    if (block === true) { block = 1; continue; }
    // „Zur Dozentin: …“ oder ein Absatz, der mit dem Namen beginnt: Lebenslauf bis zum nächsten Absatz mit neuem Thema
    if (z.length < 90 && UEBER.test(z)) { block = true; continue; }
    if (z.startsWith(NAME) || BIO.test(z)) { lebenslauf = true; continue; }
    if (block || (lebenslauf && LEBEN.test(saetze(z)[0]))) continue;
    lebenslauf = false;
    const alle = saetze(z), da = [];
    for (let i = 0; i < alle.length; i++) {
      const s = alle[i];
      if (s.includes(NAME)) { if (alle[i + 1] && LEBEN.test(alle[i + 1])) break; lebenslauf = i === alle.length - 1; continue; }
      if (!s.includes(MARKE) && !PORTAL.test(s) && !(s.endsWith(":") && alle[i + 1]?.includes(MARKE))) da.push(s);
    }
    const rest = da.join(" ").trim();
    if (rest && !/^[-–•*:.\s]*$/.test(rest)) aus.push(rest);
  }
  // Überschriften, unter denen nichts mehr steht, und doppelte Leerzeilen entfernen
  const dicht = aus.filter((z, i) => !(z.endsWith(":") && z.length < 60 && !aus.slice(i + 1).find((x) => x)));
  return dicht.join("\n").replace(/\n{2,}/g, "\n\n").trim();
}

const ZIEL = { "Menschen mit Migrationshintergrund": "migration", Ältere: "aeltere", Frauen: "frauen", Jugendliche: "jugend", "Menschen mit Behinderung": "behinderung", Kinder: "kinder", "Eltern-Kind-Kurse": "familie", Männer: "maenner" };

/** Ergebnis: { "07": { stand, texte: { id: [Beschreibung, Zusatz, Zielgruppe] } }, … } – nur für Kurse aus kurse.json. */
export function baueTexte(veranstaltungen, datei) {
  const da = new Set(datei.kurse.map((z) => z[0])), haeufig = gewoehnlich(veranstaltungen), faecher = {};
  for (let i = 0; i < 100; i++) faecher[String(i).padStart(2, "0")] = { version: datei.version, stand: datei.stand, texte: {} };
  for (const v of veranstaltungen) {
    const id = String(v.guid);
    if (!da.has(id)) continue;
    const personen = [...liste(v.dozent), ...liste(v.ansprechperson)], hole = (art) => sauber(liste(v.text).filter((t) => t?.eigenschaft === art).map((t) => t.text).join("\n\n"), personen, haeufig);
    const a = hole("Beschreibung"), b = hole("Zusatzinformation"), ziel = liste(v.zielgruppe).map((z) => ZIEL[wort(z)]).filter(Boolean)[0] ?? "";
    if (a || b || ziel) faecher[fach(id)].texte[id] = [a, b === a ? "" : b, ziel];
  }
  return faecher;
}
