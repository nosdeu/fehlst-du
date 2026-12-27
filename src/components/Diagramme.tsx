import { useRef, useState, type KeyboardEvent, type ReactNode, useLayoutEffect } from "react";
import { alsCsv } from "../lib/daten";
import { useI18n } from "../i18n";
import { TeilenKnopf } from "./Bausteine";

/** Rahmen für jedes Diagramm: Aussage, Grafik, Hinweis, dazu immer Tabelle und CSV. */
export function Figur({ titel, satz, hinweis, kopf, zeilen, datei, children }: { titel: string; satz?: string; hinweis?: string; kopf: string[]; zeilen: (string | number)[][]; datei: string; children: ReactNode }) {
  const { t, zahl, zahl1 } = useI18n(), s = t.statistik;
  const zeige = (x: string | number) => (typeof x === "string" ? x : Number.isInteger(x) ? zahl(x) : zahl1(x));
  return (
    <figure className="figur">
      <figcaption><h2>{titel}</h2>{satz && <p>{satz}</p>}</figcaption>
      <div className="grafik">{children}</div>
      {hinweis && <p className="leise">{hinweis}</p>}
      <div className="figur-fuss">
        <details><summary>{s.tabelle}</summary>
          <div className="tabelle-rollen" tabIndex={0} role="region" aria-label={titel}><table><thead><tr>{kopf.map((k) => <th key={k} scope="col">{k}</th>)}</tr></thead>
            <tbody>{zeilen.map((z, j) => <tr key={j}>{z.map((x, m) => (m ? <td key={m} className={typeof x === "number" ? "zahl" : undefined}>{zeige(x)}</td> : <th key={m} scope="row">{zeige(x)}</th>))}</tr>)}</tbody></table></div>
        </details>
        <button className="textknopf" onClick={() => alsCsv(`fehlst-du-${datei}`, kopf, zeilen)}>{s.csv}</button>
        <TeilenKnopf klasse="textknopf mit-icon" text={titel}>{t.teilen.senden}</TeilenKnopf>
      </div>
    </figure>
  );
}

function useBreite() {
  const ref = useRef<HTMLDivElement>(null), [b, setB] = useState(640);
  useLayoutEffect(() => {
    if (!ref.current) return;
    setB(Math.max(220, ref.current.clientWidth));
    const o = new ResizeObserver(([e]) => setB(Math.max(220, Math.round(e.contentRect.width))));
    o.observe(ref.current); return () => o.disconnect();
  }, []);
  return [ref, b] as const;
}
/** Runde Achsenschritte. */
function schritte(max: number, n = 4) {
  const roh = Math.max(max, 1) / n, p = 10 ** Math.floor(Math.log10(roh)), s = Math.max(1, [1, 2, 2.5, 5, 10].map((f) => f * p).find((x) => x >= roh)!), st = Math.ceil(s);
  return Array.from({ length: Math.ceil(max / st) + 1 }, (_, i) => i * st);
}
/** Ein Tabstopp je Diagramm, mit den Pfeiltasten von Wert zu Wert. */
function useAuswahl(n: number) {
  const [i, setI] = useState<number | null>(null);
  const onKeyDown = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (d) { e.preventDefault(); setI((x) => (x === null ? 0 : (x + d + n) % n)); } else if (e.key === "Escape") setI(null);
  };
  return { i: i !== null && i < n ? i : null, setI, tasten: { tabIndex: 0, onKeyDown, onFocus: (e: { currentTarget: HTMLElement }) => { if (e.currentTarget.matches(":focus-visible")) setI((x) => x ?? 0); }, onBlur: () => setI(null), onPointerLeave: () => setI(null) } };
}
function Spitze({ x, breite, titel, werte }: { x: number; breite: number; titel: string; werte: { farbe?: string; wert: string; name: string }[] }) {
  return (
    <div className="spitze" role="status" style={x > breite / 2 ? { right: breite - x + 10 } : { left: x + 10 }}>
      <p>{titel}</p>{werte.map((w) => <div key={w.name}>{w.farbe && <i style={{ background: w.farbe }} />}<strong>{w.wert}</strong> {w.name}</div>)}
    </div>
  );
}
export const Legende = ({ teile }: { teile: [farbe: string, name: string][] }) => <ul className="legende">{teile.map(([f, n]) => <li key={n}><i style={{ background: f }} />{n}</li>)}</ul>;

export interface Serie { name: string; farbe: string }
/** Säulen, bei mehreren Serien gestapelt. `farbeVon` hebt bei einer Serie einzelne Säulen hervor. */
export function Saeulen({ daten, serien, name, xName, farbeVon, beschriftet, hoehe = 250 }: { daten: { kurz: string; lang: string; werte: number[] }[]; serien: Serie[]; name: string; xName: string; farbeVon?: (i: number) => string; beschriftet?: (i: number) => boolean; hoehe?: number }) {
  const { zahl } = useI18n(), [ref, b] = useBreite(), a = useAuswahl(daten.length);
  const oben = 22, unten = 44, links = 42, innen = hoehe - oben - unten, max = Math.max(...daten.map((d) => d.werte.reduce((x, y) => x + y, 0))), st = schritte(max), ymax = st.at(-1)!;
  const band = (b - links) / daten.length, dick = Math.min(24, band * 0.62), y = (v: number) => oben + innen - (v / ymax) * innen, jede = Math.ceil(46 / band);
  return (
    <div ref={ref} className="svg-huelle" role="group" aria-label={name} {...a.tasten}>
      <svg width={b} height={hoehe} aria-hidden="true">
        {st.map((v) => <g key={v}><line x1={links} x2={b} y1={y(v)} y2={y(v)} className={v ? "gitter" : "grund"} /><text x={links - 8} y={y(v)} dy="0.32em" textAnchor="end">{zahl(v)}</text></g>)}
        {daten.map((d, i) => {
          const x = links + band * i + (band - dick) / 2, summe = d.werte.reduce((p, q) => p + q, 0); let unter = 0;
          const letzte = d.werte.reduce((m, v, j) => (v ? j : m), -1);
          return (
            <g key={d.kurz} onPointerEnter={() => a.setI(i)} className={a.i === i ? "an" : a.i === null ? "" : "aus"}>
              <rect x={links + band * i} y={oben} width={band} height={innen + unten} fill="transparent" />
              {d.werte.map((v, j) => {
                if (!v) return null;
                const y0 = y(unter), y1 = y(unter + v), h = Math.max(1, y0 - y1 - (j === letzte ? 0 : 2)), r = j === letzte ? Math.min(4, h) : 0; unter += v;
                return <path key={j} fill={farbeVon ? farbeVon(i) : serien[j].farbe} d={`M${x} ${y0}V${y0 - h + r}q0 ${-r} ${r} ${-r}h${dick - 2 * r}q${r} 0 ${r} ${r}V${y0}z`} />;
              })}
              {beschriftet?.(i) && <text x={x + dick / 2} y={y(summe) - 7} textAnchor="middle" className="wert">{zahl(summe)}</text>}
              {i % jede === 0 && <text x={x + dick / 2} y={hoehe - unten + 18} textAnchor="middle">{d.kurz}</text>}
            </g>
          );
        })}
        <text x={links + (b - links) / 2} y={hoehe - 5} textAnchor="middle">{xName}</text>
      </svg>
      {a.i !== null && <Spitze x={links + band * (a.i + 0.5)} breite={b} titel={daten[a.i].lang} werte={serien.map((s, j) => ({ farbe: serien.length > 1 ? s.farbe : undefined, wert: zahl(daten[a.i!].werte[j]), name: s.name }))} />}
    </div>
  );
}

/** Eine Linie mit Fadenkreuz; die Zeit läuft von links auf den Kursbeginn zu. */
export function Linie({ punkte, name, xName, farbe, spitze }: { punkte: { x: number; y: number }[]; name: string; xName: string; farbe: string; spitze: (i: number) => { titel: string; werte: { wert: string; name: string }[] } }) {
  const { prozent } = useI18n(), [ref, b] = useBreite(), a = useAuswahl(punkte.length), H = 270, oben = 16, unten = 46, links = 48, rechts = 46, innen = H - oben - unten;
  const x0 = Math.max(...punkte.map((p) => p.x)), x1 = Math.min(...punkte.map((p) => p.x)), X = (v: number) => links + ((x0 - v) / (x0 - x1 || 1)) * (b - links - rechts), Y = (v: number) => oben + innen * (1 - v);
  const folge = [...punkte].sort((p, q) => q.x - p.x), pfad = folge.map((p, i) => `${i ? "L" : "M"}${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)}`).join(""), ende = folge.at(-1)!;
  const naechster = (px: number) => folge.reduce((m, p, i) => (Math.abs(X(p.x) - px) < Math.abs(X(folge[m].x) - px) ? i : m), 0);
  const p = a.i === null ? null : folge[a.i], s = p && spitze(punkte.indexOf(p));
  return (
    <div ref={ref} className="svg-huelle" role="group" aria-label={name} {...a.tasten} onPointerMove={(e) => a.setI(naechster(e.clientX - e.currentTarget.getBoundingClientRect().left))}>
      <svg width={b} height={H} aria-hidden="true">
        {[0, 0.25, 0.5, 0.75, 1].map((v) => <g key={v}><line x1={links} x2={b - rechts} y1={Y(v)} y2={Y(v)} className={v ? "gitter" : "grund"} /><text x={links - 8} y={Y(v)} dy="0.32em" textAnchor="end">{prozent(v)}</text></g>)}
        {[26, 20, 15, 10, 5, 2].filter((v) => v <= x0 && v >= x1).map((v) => <text key={v} x={X(v)} y={H - unten + 20} textAnchor="middle">{v}</text>)}
        <path d={`${pfad}L${X(ende.x)} ${Y(0)}L${X(folge[0].x)} ${Y(0)}Z`} fill={farbe} opacity="0.1" /><path d={pfad} fill="none" stroke={farbe} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {p && <line x1={X(p.x)} x2={X(p.x)} y1={oben} y2={Y(0)} className="faden" />}
        {[ende, ...(p ? [p] : [])].map((q, i) => <circle key={i} cx={X(q.x)} cy={Y(q.y)} r="5" fill={farbe} className="punkt" />)}
        <text x={X(ende.x) + 9} y={Y(ende.y)} dy="0.32em" className="wert">{prozent(ende.y)}</text>
        <text x={links + (b - links - rechts) / 2} y={H - 5} textAnchor="middle">{xName}</text>
      </svg>
      {p && s && <Spitze x={X(p.x)} breite={b} titel={s.titel} werte={s.werte} />}
    </div>
  );
}

/** Zwei Balkenspalten je Zeile. `gespiegelt`: links und rechts von einer gemeinsamen Mitte. */
export function Doppelbalken({ zeilen, serien, gespiegelt, format, hervor }: { zeilen: { name: string; a: number; b: number; info: string }[]; serien: [Serie, Serie]; gespiegelt?: boolean; format: [(x: number) => string, (x: number) => string]; hervor?: number }) {
  const ma = gespiegelt ? 1 : Math.max(...zeilen.map((z) => z.a)) * 1.25, mb = gespiegelt ? 1 : Math.max(...zeilen.map((z) => z.b)) * 1.25;
  const balken = (wert: number, max: number, s: Serie, f: (x: number) => string, links: boolean) => <div className={links ? "balken links" : "balken"}><i style={{ width: `${(wert / max) * 82}%`, background: s.farbe }} /><span>{f(wert)}</span></div>;
  return (
    <div className={gespiegelt ? "doppel gespiegelt" : "doppel"} aria-hidden="true">
      <div className="doppel-kopf"><span /><span><i style={{ background: serien[0].farbe }} />{serien[0].name}</span><span><i style={{ background: serien[1].farbe }} />{serien[1].name}</span></div>
      {zeilen.map((z, i) => <div key={z.name} className={`doppel-zeile${hervor !== undefined && hervor !== i ? " blass" : ""}`} title={z.info}><span>{z.name}</span>{balken(z.a, ma, serien[0], format[0], !!gespiegelt)}{balken(z.b, mb, serien[1], format[1], false)}</div>)}
    </div>
  );
}
