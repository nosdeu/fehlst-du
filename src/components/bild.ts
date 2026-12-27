import type { Motiv } from "../lib/gruppen";
import { KOEPFE, kopfDatei } from "./koepfe";
import { GROSS } from "./symbole";

const TITEL = "'Space Grotesk Variable', sans-serif", TEXT = "'Atkinson Hyperlegible Next Variable', sans-serif", TINTE = "#1f2a2a";
const ladeKopf = (i: number) => new Promise<HTMLImageElement>((f, r) => { const b = new Image(); b.onload = () => f(b); b.onerror = r; b.src = kopfDatei(i); });

/** Zeichnet das Bild zum Weitergeben (1080 × 1350) im Browser; es wird nichts hochgeladen. */
export async function zeichneBild(o: { m: Motiv; frage: string; titel: string; zeilen: string[]; dabei: string; lage: string; angemeldet: number; offen: number; start: number; du: string; stand: string; url: string }): Promise<Blob> {
  const B = 1080, H = 1350, R = 80, c = document.createElement("canvas"); c.width = B; c.height = H;
  const plaetze = 6, sichtbar = Math.min(o.angemeldet, plaetze - o.offen), mehr = o.angemeldet - sichtbar;
  const [koepfe] = await Promise.all([Promise.all(Array.from({ length: sichtbar }, (_, i) => ladeKopf((o.start + i) % KOEPFE))), document.fonts.load(`700 60px ${TITEL}`), document.fonts.load(`500 40px ${TEXT}`), document.fonts.load(`700 40px ${TEXT}`)]);
  const x = c.getContext("2d")!, { hell, kraft } = o.m.gruppe;
  const text = (s: string, px: number, py: number, schrift: string, farbe = TINTE) => { x.font = schrift; x.fillStyle = farbe; x.fillText(s, px, py); };
  const umbruch = (s: string, schrift: string, breite: number, max: number) => {
    x.font = schrift; const z: string[] = []; let a = "";
    for (const w of s.split(" ")) { if (a && x.measureText(`${a} ${w}`).width > breite) { z.push(a); a = w; } else a = a ? `${a} ${w}` : w; }
    z.push(a); if (z.length > max) { z.length = max; z[max - 1] = `${z[max - 1].replace(/.{2}$/, "")}…`; } return z;
  };
  const kasten = (px: number, py: number, b: number, h: number, r: number | number[], farbe: string) => { x.beginPath(); x.roundRect(px, py, b, h, r); x.fillStyle = farbe; x.fill(); };
  x.fillStyle = hell; x.fillRect(0, 0, B, H);

  // Oben: Frage und Kachel
  text(o.frage, R, 210, `700 84px ${TITEL}`, kraft);
  kasten(B - R - 190, 80, 190, 190, o.m.gruss ? [56, 56, 56, 12] : 56, "#fff");
  if (o.m.gruss) { let g = 74; do x.font = `700 ${g}px ${TITEL}`; while (x.measureText(o.m.gruss).width > 158 && (g -= 2) > 20); x.fillStyle = kraft; x.textAlign = "center"; x.fillText(o.m.gruss, B - R - 95, 175 + g * 0.34); x.textAlign = "left"; }
  else { const [a, b] = GROSS[o.m.symbol]; x.save(); x.translate(B - R - 95 - 64, 175 - 64); x.scale(0.5, 0.5); x.fillStyle = kraft; x.globalAlpha = 0.22; x.fill(new Path2D(a)); x.globalAlpha = 1; x.fill(new Path2D(b)); x.restore(); }

  // Mitte: Karte mit Kurs
  let y = 330; const kh = 700; kasten(R - 20, y, B - 2 * R + 40, kh, 56, "#fff"); const L = R + 36, innen = B - 2 * L; y += 108;
  const lang = o.titel.length > 58; const zeilen = umbruch(o.titel, `700 ${lang ? 56 : 66}px ${TITEL}`, innen, 3);
  for (const z of zeilen) { text(z, L, y, `700 ${lang ? 56 : 66}px ${TITEL}`); y += lang ? 66 : 76; }
  y += 6; for (const z of o.zeilen) { text(umbruch(z, `500 38px ${TEXT}`, innen, 1)[0], L, y, `500 38px ${TEXT}`, "#56615f"); y += 54; }
  // Runde: wer dabei ist und welche Plätze offen sind
  const D = 126, schritt = 112; let px = L, py = 330 + kh - 246;
  for (const b of koepfe) { x.beginPath(); x.arc(px + D / 2, py + D / 2, D / 2 + 7, 0, 7); x.fillStyle = "#fff"; x.fill(); x.drawImage(b, px, py, D, D); px += schritt; }
  if (mehr > 0) { x.beginPath(); x.arc(px + D / 2, py + D / 2, D / 2 + 7, 0, 7); x.fillStyle = "#fff"; x.fill(); x.beginPath(); x.arc(px + D / 2, py + D / 2, D / 2, 0, 7); x.fillStyle = hell; x.fill(); x.textAlign = "center"; text(`+${mehr}`, px + D / 2, py + D / 2 + 15, `700 44px ${TITEL}`, kraft); x.textAlign = "left"; px += schritt; }
  for (let j = 0; j < o.offen; j++) {
    px += 16; x.beginPath(); x.arc(px + D / 2, py + D / 2, D / 2 - 4, 0, 7); x.fillStyle = "#fff6db"; x.fill(); x.setLineDash([16, 12]); x.lineWidth = 6; x.strokeStyle = "#017474"; x.stroke(); x.setLineDash([]);
    if (!j) { x.textAlign = "center"; text(o.du, px + D / 2, py + D / 2 + 14, `700 40px ${TITEL}`, "#015c5c"); x.textAlign = "left"; } px += schritt;
  }
  text(o.dabei, L, 330 + kh - 56, `700 40px ${TEXT}`);

  // Unten: Aufruf und Adresse
  x.font = `700 58px ${TITEL}`; const bw = Math.min(B - 2 * R + 40, x.measureText(o.lage).width + 96); kasten(R - 20, 1074, bw, 116, 58, "#ffd15c"); text(o.lage, R + 28, 1152, `700 58px ${TITEL}`, "#3d2c00");
  text(o.url, R - 12, 1256, `700 36px ${TEXT}`); text(o.stand, R - 12, 1304, `500 30px ${TEXT}`, "#56615f");
  return new Promise((f, r) => c.toBlob((b) => (b ? f(b) : r(new Error("Bild"))), "image/png"));
}
