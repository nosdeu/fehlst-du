import { useEffect, useMemo, useRef, useState } from "react";
import { BEZIRKE } from "../lib/bezirke";
import { ladeHerunter, type Daten } from "../lib/daten";
import { mitBeratung } from "../lib/dringend";
import { tageBisEntscheidung } from "../lib/kurs";
import { kennzahlen, knappste, waehle, wirkung } from "../lib/statistik";
import { useI18n } from "../i18n";
import { Icon, Kopf, KursListe, Wahl } from "./Bausteine";
import { FELD_FARBEN, zeichneFeld } from "./feldbild";
import { gibWeiter } from "./worte";

/** Ein Block je Anzahl benötigter Leute; der letzte fasst „7 und mehr“ zusammen. */
const STUFEN = 7;

/** Ein Kästchen je Kurs. Die ersten `an` leuchten. Gezeichnet auf einer Fläche, weil es Tausende sind. */
function Fenster({ n, an }: { n: number; an: number }) {
  const ref = useRef<HTMLCanvasElement>(null), [breite, setBreite] = useState(0);
  useEffect(() => {
    const huelle = ref.current?.parentElement; if (!huelle) return;
    const o = new ResizeObserver(([e]) => setBreite(Math.floor(e.contentRect.width)));
    o.observe(huelle); return () => o.disconnect();
  }, []);
  useEffect(() => {
    const c = ref.current; if (!c || !breite) return;
    const weit = breite < 520 ? 7.5 : 10, fuge = breite < 520 ? 1.8 : 2.4, spalten = Math.floor((breite + fuge) / weit), hoehe = Math.ceil(n / spalten) * weit - fuge, dichte = window.devicePixelRatio || 1;
    c.width = Math.round(breite * dichte); c.height = Math.round(hoehe * dichte); c.style.width = `${breite}px`; c.style.height = `${hoehe}px`;
    const x = c.getContext("2d")!; x.scale(dichte, dichte);
    for (let i = 0; i < n; i++) { x.fillStyle = i < an ? FELD_FARBEN.an : FELD_FARBEN.aus; x.fillRect((i % spalten) * weit, Math.floor(i / spalten) * weit, weit - fuge, weit - fuge); }
  }, [n, an, breite]);
  return <canvas ref={ref} aria-hidden="true" />;
}

/** Die Rechnung oben auf der Statistikseite: Wie viele Kurse gehen an, wenn Leute dazukommen? */
export function Rechnung({ d, bezirk, setzeBezirk }: { d: Daten; bezirk: number | null; setzeBezirk: (b: number | null) => void }) {
  const i = useI18n(), { t, zahl } = i, s = t.statistik.r;
  const ks = useMemo(() => waehle(d.kurse, d.heute, { tage: 45, bezirk, format: "alle" }), [d, bezirk]);
  const reihe = useMemo(() => knappste(ks), [ks]), f = useMemo(() => wirkung(ks), [ks]), kz = useMemo(() => kennzahlen(ks), [ks]);
  const alle = useMemo(() => reihe.reduce((a, k) => a + k.fehlt, 0), [reihe]);
  const [n, setN] = useState(0), [laeuft, setLaeuft] = useState(true), halt = useRef<() => void>(() => {});
  // Beim Öffnen gehen die Kurse an, denen eine Person genügt
  useEffect(() => {
    const ziel = kz.eine;
    if (document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(ziel); setLaeuft(false); return; }
    let bild = 0, start: number | undefined;
    setN(0); setLaeuft(true);
    const schritt = (z: number) => { start ??= z; const p = Math.min(1, (z - start) / 1800); setN(Math.round(ziel * (1 - (1 - p) ** 3))); if (p < 1) bild = requestAnimationFrame(schritt); else setLaeuft(false); };
    const warte = setTimeout(() => { bild = requestAnimationFrame(schritt); }, 500);
    halt.current = () => { clearTimeout(warte); cancelAnimationFrame(bild); setLaeuft(false); };
    return () => { clearTimeout(warte); cancelAnimationFrame(bild); };
  }, [kz.eine]);
  const stelle = (x: number) => { halt.current(); setN(x); };

  const m = Math.min(n, alle), w = f(m), naechste = reihe[w.kurse]?.fehlt;
  let rest = w.kurse, bis = 0;
  const stufen = Array.from({ length: STUFEN }, (_, j) => {
    const kurse = reihe.filter((k) => Math.min(k.fehlt, STUFEN) === j + 1), anzahl = kurse.length, an = Math.min(rest, anzahl); rest -= an; bis += kurse.reduce((a, k) => a + k.fehlt, 0);
    return { je: j + 1, anzahl, an, bis };
  }).filter((x) => x.anzahl);

  // Ein echter Kurs zum Mitmachen: einer, dem am wenigsten genügt und über den noch nicht entschieden ist
  const offene = useMemo(() => { const x = reihe.filter((k) => !mitBeratung(k) && tageBisEntscheidung(k, d.heute) >= 0); return x.filter((k) => k.fehlt === x[0]?.fehlt); }, [reihe, d.heute]);
  const [wahl, setWahl] = useState<number | null>(null), beispiel = wahl === null || !offene.length ? null : offene[wahl % offene.length];
  const zeige = () => setWahl((x) => (x === null ? Math.floor(Math.random() * offene.length) : x + 1 + Math.floor(Math.random() * Math.max(1, offene.length - 1))));

  const ort = bezirk === null ? "" : BEZIRKE[bezirk].name, eine = f(kz.eine);
  const adresse = () => `${location.origin}${i.lang ? `/${i.lang}` : ""}/statistik${bezirk === null ? "" : `?bezirk=${bezirk}`}`;
  const bild = () => zeichneFeld({ titel: s.titel(zahl(kz.eine), zahl(eine.dabei), ort), gesamt: reihe.length, an: kz.eine, legende: s.legende(zahl(kz.eine), zahl(reihe.length)), url: adresse().replace(/^https?:\/\//, "").replace(/\?.*/, ""), stand: t.stand.zeile(i.datum(d.stand), d.alter) });
  const [kopiert, setKopiert] = useState(false);
  const teile = async () => {
    const b = await bild().catch(() => null);
    if (await gibWeiter({ titel: "Fehlst du?", text: s.teilenText(zahl(kz.eine), zahl(eine.dabei), ort), url: adresse(), bild: b, datei: "fehlst-du-berlin.png" }) === "kopiert") { setKopiert(true); setTimeout(() => setKopiert(false), 2500); }
  };
  const speichere = async () => { const b = await bild().catch(() => null); if (b) ladeHerunter(b, "fehlst-du-berlin.png"); };

  return (
    <section className="rechnung" aria-labelledby="rechnung-titel">
      <div className="breite rechnung-reihe">
        <div className="rechnung-kopf">
          <p className="rechnung-wo">{s.kopf}</p>
          <h1 id="rechnung-titel">{kz.eine ? s.titel(zahl(kz.eine), zahl(eine.dabei), ort) : s.titelLeer}</h1>
          <p>{s.satz}</p>
          <Wahl name={t.filter.bezirk} wert={bezirk ?? ""} setze={(x) => { setWahl(null); setzeBezirk(x === "" ? null : +x); }} optionen={[["", t.filter.alleBezirke], ...BEZIRKE.slice(0, 12).map((b, j) => [String(j), b.name] as [string, string])]} />
        </div>
        <div className="rechnung-spiel">
          <div className="rechnung-steuer">
            <label htmlFor="menschen">{s.regler} <output htmlFor="menschen">{zahl(m)}</output></label>
            <input id="menschen" type="range" min={0} max={alle} step={1} value={m} onChange={(e) => stelle(+e.target.value)} />
            <dl className="rechnung-zahlen" aria-live={laeuft ? "off" : "polite"}>
              <div><dt>{s.kurse}</dt><dd>{zahl(w.kurse)}</dd></div>
              <div><dt>{s.dabei}</dt><dd>{zahl(w.dabei)}</dd></div>
              <div><dt>{s.stunden}</dt><dd>{zahl(Math.round(w.stunden))}</dd></div>
            </dl>
          </div>
          <div className="felder" role="group" aria-label={s.reihen}>
            <p className="felder-legende"><span><i className="an" />{s.an}</span><span><i />{s.aus}</span></p>
            {stufen.map((x) => (
              <button key={x.je} type="button" className="stufe" aria-pressed={m === x.bis} onClick={() => stelle(x.bis)}>
                <span className="stufe-kopf">
                  <span className="stufe-leute" aria-hidden="true">{Array.from({ length: x.je }, (_, j) => j < Math.ceil((x.je * x.an) / x.anzahl) ? <Kopf key={j} i={x.je * 3 + j} /> : <i key={j} />)}</span>
                  <span className="stufe-name">{x.je === STUFEN ? s.viele(STUFEN) : s.stufe(x.je)}</span>
                  <span>{s.gesichert(zahl(x.an), zahl(x.anzahl))}</span>
                </span>
                <span className="stufe-feld"><Fenster n={x.anzahl} an={x.an} /></span>
              </button>
            ))}
          </div>
        </div>
        <p className="rechnung-einsicht">{naechste === undefined ? s.fertig : naechste === 1 ? s.eins : s.mehrere(naechste)}</p>
        <div className="rechnung-fuss">
          <div className="knopfreihe">
            {offene.length > 0 && <button type="button" className="knopf" onClick={zeige}>{beispiel ? s.nochEiner : s.zeigMir}</button>}
            <button type="button" className="knopf hell" onClick={teile}><Icon n={kopiert ? "check" : "share-network"} /><span role="status">{kopiert ? t.teilen.kopiert : s.teilen}</span></button>
            <button type="button" className="textknopf" onClick={speichere}>{s.bild}</button>
          </div>
          <div aria-live="polite">{beispiel && <KursListe kurse={[beispiel]} heute={d.heute} stand={d.stand} />}</div>
          <p className="rechnung-hinweis">{s.hinweis}</p>
        </div>
      </div>
    </section>
  );
}
