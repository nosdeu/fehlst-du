/** Zeichnet das Bild zum Weitergeben (1080 × 1350) im Browser; es wird nichts hochgeladen. */
export async function zeichneBild(o: { titel: string; dabei: string; fehlt: string; da: number; min: number; zeilen: string[]; stand: string; url: string }): Promise<Blob> {
  const B = 1080, H = 1350, R = 84, c = document.createElement("canvas"), schrift = "'Atkinson Hyperlegible Next Variable', sans-serif";
  c.width = B; c.height = H;
  await Promise.all([500, 800].map((g) => document.fonts.load(`${g} 40px ${schrift}`)));
  const x = c.getContext("2d")!;
  const text = (s: string, y: number, px: number, gewicht: number, farbe = "#fff") => { x.font = `${gewicht} ${px}px ${schrift}`; x.fillStyle = farbe; x.fillText(s, R, y); };
  const umbruch = (s: string, px: number, max: number) => {
    x.font = `800 ${px}px ${schrift}`; const z: string[] = []; let a = "";
    for (const w of s.split(" ")) { if (a && x.measureText(`${a} ${w}`).width > B - 2 * R) { z.push(a); a = w; } else a = a ? `${a} ${w}` : w; }
    z.push(a); if (z.length > max) { z.length = max; z[max - 1] = `${z[max - 1].replace(/.{2}$/, "")}…`; } return z;
  };
  x.fillStyle = "#c30f2a"; x.fillRect(0, 0, B, H);
  text("Fehlst du?", 220, 176, 800);
  const n = Math.min(o.min, 24), jeReihe = 8, g = (B - 2 * R) / jeReihe;
  for (let i = 0; i < n; i++) {
    const cx = R + g * (i % jeReihe) + g / 2 - 12, cy = 340 + Math.floor(i / jeReihe) * g;
    x.beginPath(); x.arc(cx, cy, i < o.da ? 42 : 39, 0, 7);
    if (i < o.da) { x.setLineDash([]); x.fillStyle = "#fff"; x.fill(); } else { x.setLineDash([15, 11]); x.lineWidth = 6; x.strokeStyle = "#fff"; x.stroke(); }
  }
  let y = 340 + Math.ceil(n / jeReihe) * g + 18;
  text(o.dabei, y, 46, 500); y += 74; text(o.fehlt, y, 66, 800); y += 96;
  for (const z of umbruch(o.titel, 62, 3)) { text(z, y, 62, 800); y += 72; }
  y += 6; for (const z of o.zeilen) { text(z, y, 40, 500); y += 54; }
  text(o.url, H - 118, 38, 800); text(o.stand, H - 66, 32, 500);
  return new Promise((f, r) => c.toBlob((b) => (b ? f(b) : r(new Error("Bild"))), "image/png"));
}
