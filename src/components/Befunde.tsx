import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { BEZIRKE } from "../lib/bezirke";
import { gruppeVon } from "../lib/gruppen";
import type { Daten } from "../lib/daten";
import type { Kurs } from "../lib/kurs";
import { jeBezirk, jeThema, waehle, zwillinge } from "../lib/statistik";
import { THEMEN } from "../lib/themen";
import { useI18n } from "../i18n";
import { ortKurz, wannText } from "./worte";

/** Drei Dinge, die in den Daten stecken: als Satz, als Bild und mit einem nächsten Schritt. */
export function Befunde({ d }: { d: Daten }) {
  const { t } = useI18n(), s = t.statistik.f;
  const ks = useMemo(() => waehle(d.kurse, d.heute, { tage: 45, bezirk: null, format: "alle" }), [d]);
  return (
    <section className="befunde" aria-labelledby="befunde-titel">
      <h2 id="befunde-titel">{s.titel}</h2>
      <Themen ks={ks} />
      <Paare ks={ks} />
      <Bezirke ks={ks} />
    </section>
  );
}

/** Ausgebucht hier, freie Plätze dort. */
function Themen({ ks }: { ks: Kurs[] }) {
  const { t, prozent, sprache, lang } = useI18n(), s = t.statistik.f.themen, x = useMemo(() => jeThema(ks), [ks]);
  if (x.length < 8) return null;
  const voll = [...x].sort((a, b) => b.voll - a.voll).slice(0, 4), leer = [...x].sort((a, b) => b.unter - a.unter).slice(0, 4), name = (j: number) => THEMEN[j][sprache];
  const liste = (titel: string, zeilen: typeof x, wert: (z: (typeof x)[number]) => number, art: string, zeige: "alle" | "knapp") => (
    <div className={`gegen gegen-${art}`}>
      <h4>{titel}</h4>
      <ul>{zeilen.map((z) => <li key={z.thema}><Link to="/{-$lang}" params={{ lang }} search={{ gruppe: gruppeVon(z.thema).id, thema: THEMEN[z.thema].id, zeige }}><span>{name(z.thema)}</span><strong>{prozent(wert(z))}</strong><i aria-hidden="true"><b style={{ width: `${wert(z) * 100}%` }} /></i></Link></li>)}</ul>
    </div>
  );
  return (
    <article className="befund">
      <h3>{s.titel}</h3>
      <p>{s.satz(name(voll[0].thema), prozent(voll[0].voll), name(leer[0].thema), prozent(leer[0].unter))}</p>
      <div className="gegenueber">{liste(s.voll, voll, (z) => z.voll, "voll", "alle")}{liste(s.leer, leer, (z) => z.unter, "sucht", "knapp")}</div>
      <p className="leise">{s.folge}</p>
    </article>
  );
}

/** Ausgebuchter Kurs und sein Zwilling, der noch Leute braucht. */
function Paare({ ks }: { ks: Kurs[] }) {
  const i = useI18n(), { t, zahl, lang } = i, s = t.statistik.f.paare, [ab, setAb] = useState(0);
  const paare = useMemo(() => zwillinge(ks).sort((a, b) => a.frei.fehlt - b.frei.fehlt || Number(b.frei.bezirk === b.voll.bezirk) - Number(a.frei.bezirk === a.voll.bezirk) || (a.voll.beginn < b.voll.beginn ? -1 : 1)), [ks]);
  // Jeden Titel nur einmal zeigen, und zwar mit dem besten Paar (dem ersten in der Sortierung)
  const einmal = useMemo(() => { const gesehen = new Set<string>(); return paare.filter((p) => !gesehen.has(p.titel) && !!gesehen.add(p.titel)); }, [paare]);
  if (!einmal.length) return null;
  const sicht = Array.from({ length: Math.min(3, einmal.length) }, (_, j) => einmal[(ab + j) % einmal.length]);
  const wo = (k: Kurs) => `${ortKurz(k, i)} · ${wannText(k, i)}`;
  return (
    <article className="befund">
      <h3>{s.titel}</h3>
      <p>{s.satz(zahl(paare.length))}</p>
      <ul className="paare" aria-live="polite">
        {sicht.map(({ voll, frei }) => (
          <li key={voll.id}>
            <h4 lang="de">{voll.name}</h4>
            <p className="paar-voll"><Link to="/{-$lang}/kurs/$id" params={{ lang, id: voll.id }}><b>{s.voll}</b> {wo(voll)}</Link></p>
            <p className="paar-frei"><Link to="/{-$lang}/kurs/$id" params={{ lang, id: frei.id }}><b>{s.frei(frei.fehlt)}</b> {wo(frei)}</Link></p>
          </li>
        ))}
      </ul>
      {einmal.length > 3 && <button type="button" className="knopf hell" onClick={() => setAb((x) => x + 3)}>{s.mehr}</button>}
    </article>
  );
}

/** Wo noch am meisten Leute gebraucht werden. */
function Bezirke({ ks }: { ks: Kurs[] }) {
  const { t, zahl, prozent, lang } = useI18n(), s = t.statistik.f.bezirke;
  const x = useMemo(() => jeBezirk(ks).sort((a, b) => b.anteil - a.anteil), [ks]);
  if (x.length < 2) return null;
  const n = (j: number) => BEZIRKE[j].name, letzte = x.at(-1)!;
  return (
    <article className="befund">
      <h3>{s.titel}</h3>
      <p>{s.satz(n(x[0].bezirk), prozent(x[0].anteil), n(letzte.bezirk), prozent(letzte.anteil))}</p>
      <ul className="bezirke-liste">
        {x.map((z) => <li key={z.bezirk}><Link to="/{-$lang}" params={{ lang }} search={{ bezirk: z.bezirk, zeige: "knapp" }}><span>{n(z.bezirk)}</span><strong>{prozent(z.anteil)}</strong><i aria-hidden="true"><b style={{ width: `${z.anteil * 100}%` }} /></i><small>{s.eine(z.eine, zahl(z.eine))}</small></Link></li>)}
      </ul>
      <p className="leise">{s.hinweis}</p>
    </article>
  );
}
