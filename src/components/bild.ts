import type { Motiv } from "../lib/gruppen";
import { KOEPFE, kopfDatei } from "./koepfe";
import { GROSS } from "./symbole";

const TITEL = "'Unbounded Variable', sans-serif", TEXT = "'Apfel Grotezk', sans-serif";
const TINTE = "#011d26", TINTE2 = "#4b5d61", PAPIER = "#fbfaf6", BEERE = "#7f0946", GOLDHELL = "#f8e9d2", GRAU = "#ddd6ca";
const ladeKopf = (i: number) => new Promise<HTMLImageElement>((f, r) => { const b = new Image(); b.onload = () => f(b); b.onerror = r; b.src = kopfDatei(i % KOEPFE); });
/** Beitrag im Hochformat oder Vollbild für Storys; dort bleiben oben und unten die Bedienleisten frei. */
export const FORMATE = { beitrag: [1080, 1350, 0], story: [1080, 1920, 270] } as const;
export type Format = keyof typeof FORMATE;
export interface BildAngaben { m: Motiv; frage: string; titel: string; zeilen: string[]; motto: string; stand: string; runde: { koepfe: number; mehr: number; offen: number; rest: number }; ab: number; du: string; zielText: string; frist: string; url: string }

/** Zeichnet das Bild zum Weitergeben im Browser; es wird nichts hochgeladen. */
export async function zeichneBild(o: BildAngaben, format: Format = "beitrag"): Promise<Blob> {
  const [B, H, oben] = FORMATE[format], R = 72, c = document.createElement("canvas"); c.width = B; c.height = H;
  const [koepfe] = await Promise.all([Promise.all(Array.from({ length: o.runde.koepfe }, (_, j) => ladeKopf(o.ab + j))), document.fonts.load(`500 60px ${TITEL}`), document.fonts.load(`600 60px ${TITEL}`), document.fonts.load(`500 40px ${TEXT}`), document.fonts.load(`700 40px ${TEXT}`)]);
  const x = c.getContext("2d")!, { hell, kraft } = o.m.gruppe;
  const text = (s: string, px: number, py: number, schrift: string, farbe: string = TINTE) => { x.font = schrift; x.fillStyle = farbe; x.fillText(s, px, py); };
  const umbruch = (s: string, schrift: string, breite: number, max: number) => {
    x.font = schrift; const z: string[] = []; let a = "";
    for (const w of s.split(" ")) { if (a && x.measureText(`${a} ${w}`).width > breite) { z.push(a); a = w; } else a = a ? `${a} ${w}` : w; }
    z.push(a); if (z.length > max) { z.length = max; z[max - 1] = `${z[max - 1].replace(/.{2}$/, "")}…`; } return z;
  };
  const kreis = (px: number, py: number, r: number, farbe: string) => { x.beginPath(); x.arc(px, py, r, 0, 7); x.fillStyle = farbe; x.fill(); };
  const kasten = (px: number, py: number, b: number, h: number, r: number, farbe: string) => { x.beginPath(); x.roundRect(px, py, b, h, r); x.fillStyle = farbe; x.fill(); };
  x.fillStyle = hell; x.fillRect(0, 0, B, H);

  // Oben: Frage links, großer Kreis mit Gruß oder Symbol rechts
  const kx = B - 190, ky = oben + 190; kreis(kx, ky, 250, kraft);
  if (o.m.gruss) { let g = 84; do x.font = `600 ${g}px ${TITEL}`; while (x.measureText(o.m.gruss).width > 330 && (g -= 2) > 24); x.textAlign = "center"; text(o.m.gruss, kx - 14, ky + g * 0.36, x.font, hell); x.textAlign = "left"; }
  else { const [a, b] = GROSS[o.m.symbol], s = 0.95; x.save(); x.translate(kx - 14 - 128 * s, ky - 128 * s); x.scale(s, s); x.fillStyle = hell; x.globalAlpha = 0.22; x.fill(new Path2D(a)); x.globalAlpha = 1; x.fill(new Path2D(b)); x.restore(); }
  let fy = oben + 160; for (const z of umbruch(o.frage, `500 74px ${TITEL}`, 540, 3)) { text(z, R, fy, `500 74px ${TITEL}`, kraft); fy += 88; }

  // Karte: Kurs, Ziel, Aufruf
  const ky0 = oben + 400, kh = 780; kasten(R - 24, ky0, B - 2 * R + 48, kh, 64, PAPIER);
  const L = R + 36, innen = B - 2 * L; let y = ky0 + 104;
  // Der Titel darf so hoch werden, dass Zeit und Ort noch über die Runde passen
  let g = 58, zeilen = umbruch(o.titel, `500 ${g}px ${TITEL}`, innen, 9);
  while ((zeilen.length > 4 || zeilen.length * g * 1.24 > 194 || zeilen.some((z) => { x.font = `500 ${g}px ${TITEL}`; return x.measureText(z).width > innen; })) && g > 38) { g -= 2; zeilen = umbruch(o.titel, `500 ${g}px ${TITEL}`, innen, 9); }
  for (const z of umbruch(o.titel, `500 ${g}px ${TITEL}`, innen, 4)) { text(z, L, y, `500 ${g}px ${TITEL}`); y += g * 1.24; }
  y += 8; for (const z of o.zeilen) { text(umbruch(z, `500 37px ${TEXT}`, innen, 1)[0], L, y, `500 37px ${TEXT}`, TINTE2); y += 52; }

  // Die Runde: wer dabei ist und welche Plätze bis zum Start frei sind
  const zy = ky0 + kh - 330, { mehr, offen, rest } = o.runde, n = koepfe.length + (mehr ? 1 : 0) + offen, D = 116, weit = Math.min(D - 14, (innen - D - 26 * offen) / Math.max(1, n - 1)), mitte = zy - 8; let px = L;
  const scheibe = (farbe: string, inhalt: string, schrift: string, f2: string) => { kreis(px + D / 2, mitte, D / 2 + 6, PAPIER); kreis(px + D / 2, mitte, D / 2, farbe); x.textAlign = "center"; text(inhalt, px + D / 2, mitte + 14, schrift, f2); x.textAlign = "left"; };
  for (const b of koepfe) { kreis(px + D / 2, mitte, D / 2 + 6, PAPIER); x.drawImage(b, px, mitte - D / 2, D, D); px += weit; }
  if (mehr) { scheibe(GRAU, `+${mehr}`, `700 38px ${TEXT}`, TINTE); px += weit; }
  for (let j = 0; j < offen; j++) {
    if (j || n > offen) px += 26; kreis(px + D / 2, mitte, D / 2 + 6, PAPIER); x.beginPath(); x.arc(px + D / 2, mitte, D / 2 - 3, 0, 7); x.fillStyle = GOLDHELL; x.fill(); x.setLineDash([14, 10]); x.lineWidth = 6; x.strokeStyle = BEERE; x.stroke(); x.setLineDash([]);
    const inhalt = !j ? o.du : j === offen - 1 && rest ? `+${rest}` : ""; if (inhalt) { x.textAlign = "center"; text(inhalt, px + D / 2, mitte + 13, `700 38px ${TEXT}`, BEERE); x.textAlign = "left"; } px += weit;
  }
  text(o.zielText, L, zy + 108, `700 40px ${TEXT}`);
  if (o.frist) { x.textAlign = "right"; x.font = `700 40px ${TEXT}`; const platz = innen - x.measureText(o.zielText).width - 30; let f = 34; do x.font = `500 ${f}px ${TEXT}`; while (x.measureText(o.frist).width > platz && (f -= 1) > 22); text(o.frist, L + innen, zy + 107, x.font, TINTE2); x.textAlign = "left"; }
  let mg = 50; do x.font = `600 ${mg}px ${TITEL}`; while (x.measureText(o.motto).width > innen - 90 && (mg -= 2) > 22);
  kasten(L, ky0 + kh - 172, x.measureText(o.motto).width + 90, 112, 56, BEERE); text(o.motto, L + 45, ky0 + kh - 172 + 56 + mg * 0.36, `600 ${mg}px ${TITEL}`, "#f6f3ec");

  // Unten: Adresse und Datenstand
  const uy = ky0 + kh + 76; let ug = 36; do x.font = `700 ${ug}px ${TEXT}`; while (x.measureText(o.url).width > B - 2 * R && (ug -= 1) > 22);
  text(o.url, R, uy, `700 ${ug}px ${TEXT}`, kraft); text(o.stand, R, uy + 46, `500 29px ${TEXT}`, kraft);
  return new Promise((f, r) => c.toBlob((b) => (b ? f(b) : r(new Error("Bild"))), "image/png"));
}
