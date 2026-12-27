const TITEL = "'Unbounded Variable', sans-serif", TEXT = "'Apfel Grotezk', sans-serif";
/** Farben des Kästchenfelds, auf der Seite und im Bild gleich. */
export const FELD_FARBEN = { grund: "#013a4b", an: "#d98f22", aus: "rgba(197, 225, 236, 0.24)", titel: "#fab9db", text: "#f6f3ec", leise: "#c5e1ec" };
export interface FeldAngaben { titel: string; gesamt: number; an: number; legende: string; url: string; stand: string }

/** Das Bild zum Weitergeben: Aussage oben, darunter ein Kästchen je Kurs. Entsteht im Browser. */
export async function zeichneFeld(o: FeldAngaben): Promise<Blob> {
  const B = 1080, H = 1350, R = 72, c = document.createElement("canvas"); c.width = B; c.height = H;
  await Promise.all([document.fonts.load(`600 60px ${TITEL}`), document.fonts.load(`500 40px ${TEXT}`), document.fonts.load(`700 40px ${TEXT}`)]);
  const x = c.getContext("2d")!;
  const umbruch = (s: string, breite: number) => { const z: string[] = []; let a = ""; for (const w of s.split(" ")) { if (a && x.measureText(`${a} ${w}`).width > breite) { z.push(a); a = w; } else a = a ? `${a} ${w}` : w; } z.push(a); return z; };
  const absatz = (s: string, y: number, schrift: string, zeile: number, farbe: string) => { x.font = schrift; x.fillStyle = farbe; for (const z of umbruch(s, B - 2 * R)) { x.fillText(z, R, y); y += zeile; } return y; };
  x.fillStyle = FELD_FARBEN.grund; x.fillRect(0, 0, B, H);

  // Die Überschrift darf höchstens fünf Zeilen brauchen
  let g = 68; do x.font = `600 ${g}px ${TITEL}`; while ((umbruch(o.titel, B - 2 * R).length > 5 || o.titel.split(" ").some((w) => x.measureText(w).width > B - 2 * R)) && (g -= 2) > 36);
  let y = absatz(o.titel, R + g, `600 ${g}px ${TITEL}`, g * 1.2, FELD_FARBEN.titel);
  y = absatz(o.legende, y + 8, `500 34px ${TEXT}`, 44, FELD_FARBEN.leise) + 4;

  // Ein Kästchen je Kurs, so groß wie der Platz es erlaubt
  const breite = B - 2 * R, hoehe = H - y - 150;
  let weit = 40; while (weit > 4 && Math.ceil(o.gesamt / Math.floor(breite / weit)) * weit > hoehe) weit -= 0.5;
  const spalten = Math.floor(breite / weit), kante = weit * 0.76;
  for (let j = 0; j < o.gesamt; j++) { x.fillStyle = j < o.an ? FELD_FARBEN.an : FELD_FARBEN.aus; x.fillRect(R + (j % spalten) * weit, y + Math.floor(j / spalten) * weit, kante, kante); }

  x.fillStyle = FELD_FARBEN.text; x.font = `700 38px ${TEXT}`; x.fillText(o.url, R, H - 92);
  x.fillStyle = FELD_FARBEN.leise; x.font = `500 27px ${TEXT}`; x.fillText(umbruch(o.stand, breite)[0], R, H - 48);
  return new Promise((f, r) => c.toBlob((b) => (b ? f(b) : r(new Error("Bild"))), "image/png"));
}
