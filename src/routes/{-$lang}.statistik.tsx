import { Link, createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Laden, StandZeile, Wahl } from "../components/Bausteine";
import { Doppelbalken, Figur, Legende, Linie, Saeulen } from "../components/Diagramme";
import { BEZIRKE } from "../lib/bezirke";
import { alsCsv, useKurse, useVerlauf, type Daten, type Verlauf } from "../lib/daten";
import { fehlendeVerteilung, jeBezirk, jeThema, jeVorlauf, jeWoche, jeZeit, kennzahlen, waehle, wirkung, type Auswahl } from "../lib/statistik";
import { kursLink, type Kurs } from "../lib/kurs";
import { THEMEN } from "../lib/themen";
import { seitentitel, useI18n } from "../i18n";

export const Route = createFileRoute("/{-$lang}/statistik")({ head: ({ params }) => seitentitel(params.lang, "statistik"), component: Statistik });

const ROT = "var(--s-rot)", HELL = "var(--s-rot-hell)", BLAU = "var(--s-blau)", GRAU = "var(--s-grau)";

function Statistik() {
  const { t } = useI18n(), z = useKurse(), s = t.statistik;
  return (
    <div className="breite statistik">
      <h1>{s.titel}</h1><p className="lesen">{s.satz}</p>
      {z.lage === "da" ? <Auswertung d={z.daten} /> : <Laden z={z} />}
    </div>
  );
}

function Auswertung({ d }: { d: Daten }) {
  const i = useI18n(), { t } = i, s = t.statistik, v = useVerlauf();
  const [a, setA] = useState<Auswahl>({ tage: 45, bezirk: null, format: "alle" });
  const ks = useMemo(() => waehle(d.kurse, d.heute, a), [d, a]);
  return (
    <>
      <div className="filter statistik-filter">
        <Wahl name={s.zeitraum} wert={a.tage} setze={(x) => setA({ ...a, tage: +x })} optionen={[21, 45, 90, 182].map((n) => [String(n), s.tage(n)])} />
        <Wahl name={t.filter.bezirk} wert={a.bezirk ?? ""} setze={(x) => setA({ ...a, bezirk: x === "" ? null : +x })} optionen={[["", t.filter.alleBezirke], ...BEZIRKE.slice(0, 12).map((b, j) => [String(j), b.name] as [string, string])]} />
        <Wahl name={t.filter.format} wert={a.format} setze={(x) => setA({ ...a, format: x as Auswahl["format"] })} optionen={[["alle", t.filter.alleFormate], ["ort", t.filter.ort], ["online", t.filter.online]]} />
      </div>
      <StandZeile stand={d.stand} alter={d.alter} />
      {ks.length < 15 ? <p className="leer">{s.zuWenig}</p> : <>
        <Wirkung ks={ks} />
        <Kennzahlen ks={ks} />
        <div className="figuren">
          <Themen ks={ks} /><Verteilung ks={ks} /><Wochen ks={ks} d={d} /><Zeiten ks={ks} /><Vorlauf d={d} a={a} /><Bezirke d={d} a={a} />
        </div>
        <p><button className="knopf hell" onClick={() => kurseCsv(ks)}>{s.alsCsvKurse}</button></p>
      </>}
      {v.lage === "da" && <Kohorte v={v.daten} />}
    </>
  );
}

function kurseCsv(ks: Kurs[]) {
  alsCsv("fehlst-du-kurse", ["Kursnummer", "Titel", "Bezirk", "Thema", "Beginn", "Mindestzahl", "Höchstzahl", "Freie Plätze", "Angemeldet", "Es fehlen", "Online", "Preis", "Link"],
    ks.map((k) => [k.nr, k.name, BEZIRKE[k.bezirk].name, THEMEN[k.thema].de, k.beginn, k.min, k.max, k.frei, k.angemeldet, k.fehlt, k.online ? "ja" : "nein", k.preis, kursLink(k.id)]));
}

function Wirkung({ ks }: { ks: Kurs[] }) {
  const { t, zahl } = useI18n(), s = t.statistik.w, f = useMemo(() => wirkung(ks), [ks]);
  const max = Math.min(1000, ks.reduce((x, k) => x + k.fehlt, 0)), [n, setN] = useState(100), m = Math.min(n, max), w = f(m);
  return (
    <section className="wirkung">
      <h2>{s.titel}</h2>
      <label htmlFor="menschen">{s.regler}: <output htmlFor="menschen">{zahl(m)}</output></label>
      <input id="menschen" type="range" min={Math.min(1, max)} max={max} step={1} value={m} onChange={(e) => setN(+e.target.value)} />
      <p className="wirkung-satz">{s.satz(zahl(m))}</p>
      <div className="wirkung-zahlen" aria-live="polite"><p><strong>{zahl(w.kurse)}</strong>{s.kurse}</p><p><strong>{zahl(w.dabei)}</strong>{s.dabei}</p><p><strong>{zahl(w.stunden)}</strong>{s.stunden}</p></div>
      <p className="leise">{s.hinweis}</p>
    </section>
  );
}

function Kennzahlen({ ks }: { ks: Kurs[] }) {
  const { t, zahl, prozent } = useI18n(), s = t.statistik.kz, k = kennzahlen(ks);
  const x: [string, string, string?][] = [[zahl(k.kurse), s.kurse], [zahl(k.unter), s.unter, prozent(k.unter / k.kurse)], [zahl(k.eine), s.eine], [zahl(k.wartende), s.wartende], [zahl(k.voll), s.voll, prozent(k.voll / k.kurse)]];
  return <ul className="kennzahlen">{x.map(([n, name, p]) => <li key={name}><strong>{n}</strong>{p && <em>{p}</em>}<span>{name}</span></li>)}</ul>;
}

function Themen({ ks }: { ks: Kurs[] }) {
  const { t, prozent, sprache } = useI18n(), s = t.statistik.t, x = jeThema(ks).sort((a, b) => b.voll - b.unter - (a.voll - a.unter)), name = (j: number) => THEMEN[j][sprache];
  if (x.length < 2) return null;
  const voll = [...x].sort((a, b) => b.voll - a.voll)[0], leer = [...x].sort((a, b) => b.unter - a.unter)[0];
  return (
    <Figur breit titel={s.titel} satz={s.satz(name(voll.thema), prozent(voll.voll), name(leer.thema), prozent(leer.unter))} hinweis={s.hinweis} datei="themen" kopf={[s.thema, s.kurse, `${s.unter} (%)`, `${s.voll} (%)`]} zeilen={x.map((z) => [name(z.thema), z.kurse, Math.round(z.unter * 1000) / 10, Math.round(z.voll * 1000) / 10])}>
      <Doppelbalken gespiegelt serien={[{ name: s.unter, farbe: ROT }, { name: s.voll, farbe: BLAU }]} format={[prozent, prozent]} zeilen={x.map((z) => ({ name: name(z.thema), a: z.unter, b: z.voll, info: `${name(z.thema)}: ${z.kurse} ${s.kurse}` }))} />
    </Figur>
  );
}

function Verteilung({ ks }: { ks: Kurs[] }) {
  const { t, zahl } = useI18n(), s = t.statistik.v, x = fehlendeVerteilung(ks), alle = x.reduce((a, b) => a + b.kurse, 0), drei = x.slice(0, 3).reduce((a, b) => a + b.kurse, 0);
  if (!alle) return null;
  const name = (n: number) => (n === 10 ? s.mehr : String(n));
  return (
    <Figur titel={s.titel} satz={s.satz(zahl(drei), zahl(alle))} datei="es-fehlen" kopf={[s.x, s.y]} zeilen={x.map((z) => [name(z.fehlt), z.kurse])}>
      <Saeulen name={s.titel} xName={s.x} serien={[{ name: s.y, farbe: ROT }]} farbeVon={(i) => (i < 3 ? ROT : GRAU)} beschriftet={(i) => i < 3} daten={x.map((z) => ({ kurz: name(z.fehlt), lang: z.fehlt === 10 ? `${s.x}: ${s.mehr}` : t.lage.fehlt(z.fehlt), werte: [z.kurse] }))} />
    </Figur>
  );
}

function Wochen({ ks, d }: { ks: Kurs[]; d: Daten }) {
  const { t, datum, datumKurz, zahl } = useI18n(), s = t.statistik.s, x = jeWoche(ks, d.heute), top = [...x].sort((a, b) => b.knapp + b.weit - a.knapp - a.weit)[0];
  if (!top) return null;
  const serien = [{ name: s.knapp, farbe: ROT }, { name: s.weit, farbe: HELL }, { name: s.steht, farbe: GRAU }];
  return (
    <Figur titel={s.titel} satz={s.satz(datum(top.montag), zahl(top.knapp + top.weit))} datei="wochen" kopf={[s.woche, s.knapp, s.weit, s.steht]} zeilen={x.map((z) => [z.montag, z.knapp, z.weit, z.steht])}>
      <Legende teile={serien.map((y) => [y.farbe, y.name])} />
      <Saeulen name={s.titel} xName={s.woche} serien={serien} daten={x.map((z) => ({ kurz: datumKurz(z.montag), lang: `${s.woche} ${datum(z.montag)}`, werte: [z.knapp, z.weit, z.steht] }))} />
    </Figur>
  );
}

const STUFEN = ["#cce3fd", "#9dc8f7", "#6aabf1", "#338ced", "#1b64be", "#0e3d7e"];
function Zeiten({ ks }: { ks: Kurs[] }) {
  const { t, prozent, wochentag, zahl } = useI18n(), s = t.statistik.h, x = jeZeit(ks), alle = x.flatMap((r, i) => r.map((c, j) => ({ ...c, i, j }))).filter((c) => c.kurse >= 15), top = [...alle].sort((a, b) => b.belegung - a.belegung)[0];
  if (!top) return null;
  const min = Math.min(...alle.map((c) => c.belegung)), max = top.belegung, stufe = (v: number) => Math.min(5, Math.floor(((v - min) / (max - min || 1)) * 6));
  return (
    <Figur titel={s.titel} satz={s.satz(wochentag(top.j, "long"), s.zeiten[top.i], prozent(top.belegung))} hinweis={s.hinweis} datei="wochentag-uhrzeit" kopf={["", ...[0, 1, 2, 3, 4, 5, 6].map((j) => wochentag(j))]} zeilen={x.map((r, i) => [s.zeiten[i], ...r.map((c) => (c.kurse >= 15 ? prozent(c.belegung) : "–"))])}>
      <table className="waerme"><thead><tr><td />{[0, 1, 2, 3, 4, 5, 6].map((j) => <th key={j} scope="col">{wochentag(j)}</th>)}</tr></thead>
        <tbody>{x.map((r, i) => <tr key={i}><th scope="row">{s.zeiten[i]}</th>{r.map((c, j) => c.kurse >= 15
          ? <td key={j} title={`${wochentag(j, "long")}, ${s.zeiten[i]}: ${s.kurse(zahl(c.kurse))}`} style={{ background: STUFEN[stufe(c.belegung)], color: stufe(c.belegung) >= 4 ? "#fff" : "#0b0b0b" }}>{prozent(c.belegung)}</td>
          : <td key={j} className="ohne"><span className="nur-vorlesen">{s.wenig}</span></td>)}</tr>)}</tbody></table>
      <p className="skala" aria-hidden="true">{s.legende}: {prozent(min)} {STUFEN.map((f) => <i key={f} style={{ background: f }} />)} {prozent(max)}</p>
    </Figur>
  );
}

function Vorlauf({ d, a }: { d: Daten; a: Auswahl }) {
  const { t, prozent, zahl } = useI18n(), s = t.statistik.l, x = useMemo(() => jeVorlauf(d.kurse, d.heute, a), [d, a]);
  if (x.length < 6) return null;
  const nah = (w: number) => x.reduce((m, p) => (Math.abs(p.wochen - w) < Math.abs(m.wochen - w) ? p : m)), zwei = nah(2), zehn = nah(10), passt = zwei.wochen === 2 && zehn.wochen === 10;
  return (
    <Figur titel={s.titel} satz={passt ? s.satz(prozent(zwei.belegung), prozent(zehn.belegung)) : undefined} hinweis={s.hinweis} datei="vorlauf" kopf={[s.x, t.statistik.t.kurse, `${s.y} (%)`]} zeilen={x.map((p) => [p.wochen, p.kurse, Math.round(p.belegung * 1000) / 10])}>
      <Linie name={s.titel} xName={s.x} farbe={BLAU} punkte={x.map((p) => ({ x: p.wochen, y: p.belegung }))} spitze={(i) => ({ titel: s.woche(x[i].wochen), werte: [{ wert: prozent(x[i].belegung), name: s.y }, { wert: zahl(x[i].kurse), name: t.statistik.t.kurse }] })} />
    </Figur>
  );
}

function Bezirke({ d, a }: { d: Daten; a: Auswahl }) {
  const { t, prozent, zahl1 } = useI18n(), s = t.statistik.b, x = useMemo(() => jeBezirk(waehle(d.kurse, d.heute, { ...a, bezirk: null })).sort((p, q) => q.je10000 - p.je10000), [d, a]);
  if (x.length < 2) return null;
  const n = (j: number) => BEZIRKE[j].name, letzte = x.at(-1)!;
  return (
    <Figur breit titel={s.titel} satz={s.satz(n(x[0].bezirk), zahl1(x[0].je10000), n(letzte.bezirk), zahl1(letzte.je10000))} hinweis={s.hinweis} datei="bezirke" kopf={[t.filter.bezirk, t.statistik.t.kurse, s.dichte, `${s.unter} (%)`, s.eineSpalte]} zeilen={x.map((z) => [n(z.bezirk), z.kurse, Math.round(z.je10000 * 10) / 10, Math.round(z.anteil * 1000) / 10, z.eine])}>
      <Doppelbalken serien={[{ name: s.dichte, farbe: BLAU }, { name: s.unter, farbe: ROT }]} format={[zahl1, prozent]} hervor={a.bezirk === null ? undefined : x.findIndex((z) => z.bezirk === a.bezirk)} zeilen={x.map((z) => ({ name: n(z.bezirk), a: z.je10000, b: z.anteil, info: `${n(z.bezirk)}: ${z.kurse} ${t.statistik.t.kurse}` }))} />
    </Figur>
  );
}

function Kohorte({ v }: { v: Verlauf }) {
  const { t, lang, zahl, prozent, datumVoll, datum } = useI18n(), s = t.statistik.k, n = v.gruppen.reduce((a, g) => a + g.n, 0), e = v.gruppen.reduce((a, g) => a + g.erreicht, 0);
  if (!n) return null;
  return (
    <section className="kohorte">
      <Figur breit titel={s.titel} satz={s.satz(zahl(n), zahl(e), datumVoll(v.seit))} hinweis={`${s.fest} ${s.hinweis(v.staende.length, v.schwerpunkt.anteil > 0.4 ? BEZIRKE[v.schwerpunkt.bezirk].name : "", prozent(v.schwerpunkt.anteil))}`} datei="verlauf" kopf={[s.gruppe, s.beobachtet, s.erreicht, s.weg]} zeilen={v.gruppen.map((g) => [s.personen(g.id.replace("-", "–")), g.n, g.erreicht, g.weg])}>
        <p className="messer-kopf leise" aria-hidden="true"><span>{s.gruppe}</span><span>{s.erreicht}</span></p>
        <div className="messer">{v.gruppen.map((g) => <div key={g.id}><span>{s.personen(g.id.replace("-", "–"))}</span><div className="spur"><i style={{ width: `${g.n ? (g.erreicht / g.n) * 100 : 0}%` }} /></div><span><strong>{g.erreicht} / {g.n}</strong>{g.n >= 20 && <> ({prozent(g.erreicht / g.n)})</>}</span></div>)}</div>
      </Figur>
      {v.erreicht.length > 0 && <details className="erfolge"><summary>{s.liste}</summary><ul>{v.erreicht.slice(0, 12).map((x) => <li key={x.id}><Link to="/{-$lang}/kurs/$id" params={{ lang, id: x.id }} lang="de">{x.name}</Link> <span className="leise">{BEZIRKE[x.bezirk].name}, {t.kurs.ab} {datum(x.beginn)}</span></li>)}</ul></details>}
    </section>
  );
}
