import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { BEZIRKE } from "../lib/bezirke";
import { ALT_AB_TAGEN, type Zustand } from "../lib/daten";
import { mitMindestzahl, schoen, tageBisEntscheidung, type Kurs } from "../lib/kurs";
import { useI18n, type I18n } from "../i18n";

/** Ein Punkt je Platz bis zur Mindestzahl: gefüllt = angemeldet, offener Ring = fehlt noch. */
export function Plaetze({ kurs, gross }: { kurs: Kurs; gross?: boolean }) {
  const { t } = useI18n();
  if (!mitMindestzahl(kurs)) return null;
  const da = Math.min(kurs.angemeldet, kurs.min);
  return (
    <span className={gross ? "plaetze gross" : "plaetze"} role="img" aria-label={t.lage.plaetze(kurs.angemeldet, kurs.min)}>
      {Array.from({ length: Math.min(kurs.min, 40) }, (_, i) => <i key={i} className={i < da ? "da" : "offen"} />)}
    </span>
  );
}

export function Stuhlkreis() {
  const { t } = useI18n(), n = 8, leer = 3;
  return (
    <svg className="stuhlkreis" viewBox="0 0 400 400" role="img" aria-label={t.start.kreis}>
      {Array.from({ length: n }, (_, i) => {
        const w = (i / n) * 2 * Math.PI - Math.PI / 2 + Math.PI / n, x = 200 + 142 * Math.cos(w), y = 200 + 142 * Math.sin(w), frei = i === leer;
        return (
          <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
            <g transform={`rotate(${((w * 180) / Math.PI + 90).toFixed(1)})`} className={frei ? "stuhl frei" : "stuhl"}>
              <rect x="-34" y="-30" width="68" height="62" rx="12" /><path d="M-34 -42 H34" />
            </g>
            {frei ? <text textAnchor="middle" dy="0.35em">{t.start.du}</text> : <circle r="19" className="mensch" style={{ animationDelay: `${(i > leer ? i - 1 : i) * 90}ms` }} />}
          </g>
        );
      })}
    </svg>
  );
}

export function StandZeile({ stand, alter }: { stand: string; alter: number }) {
  const { t, datumVoll } = useI18n(), alt = alter > ALT_AB_TAGEN;
  return <p className={alt ? "stand alt" : "stand"}>{alt && <span aria-hidden="true" className="stand-zeichen">!</span>}<span><strong>{t.stand.zeile(datumVoll(stand), alter)}.</strong>{alt && <> {t.stand.alt}</>}</span></p>;
}

export function Laden({ z }: { z: Zustand<unknown> }) {
  const { t } = useI18n();
  if (z.lage === "laedt") return <><p className="laden" role="status">{t.laden.laeuft}</p><noscript><p>{t.laden.ohneJs} <a href="https://www.berlin.de/vhs/">berlin.de/vhs</a></p></noscript></>;
  if (z.lage === "fehler") return <div role="alert" className="laden"><p>{t.laden.fehler}</p><button className="knopf" onClick={z.nochmal}>{t.laden.nochmal}</button></div>;
  return null;
}

export const ortKurz = (k: Kurs, i: I18n) => (k.online ? i.t.liste.online : BEZIRKE[k.bezirk].name);
export const zeitText = (k: Kurs, i: I18n) => [i.tage(k.tage), k.von >= 0 ? `${i.uhr(k.von)}${k.bis > k.von ? `–${i.uhr(k.bis)}` : ""}` : ""].filter(Boolean).join(" ");

export function lageText(k: Kurs, i: I18n): string {
  if (k.voll) return i.t.lage.voll;
  if (!mitMindestzahl(k)) return i.t.lage.ohneMin;
  return k.fehlt ? i.t.lage.fehlt(k.fehlt) : i.t.lage.steht;
}
export const lageArt = (k: Kurs) => (k.voll ? "voll" : k.fehlt && mitMindestzahl(k) ? "fehlt" : "steht");

export function KursListe({ kurse, heute, zusatz }: { kurse: Kurs[]; heute: string; zusatz?: (k: Kurs) => ReactNode }) {
  const i = useI18n();
  return (
    <ul className="kursliste">
      {kurse.map((k) => {
        const rest = tageBisEntscheidung(k, heute), art = lageArt(k);
        return (
          <li key={k.id} className="kurszeile">
            <div className="kurs-haupt">
              <h3><Link to="/{-$lang}/kurs/$id" params={{ lang: i.lang, id: k.id }} lang="de">{schoen(k.name)}</Link></h3>
              <p className="kurs-meta">{[ortKurz(k, i), zeitText(k, i), `${i.t.kurs.ab} ${i.datum(k.beginn)}`, i.t.kurs.termine(k.termine), k.preis ? i.euro(k.preis) : i.t.kurs.kostenlos].filter(Boolean).map((x) => <span key={x}>{x}</span>)}{zusatz?.(k)}</p>
            </div>
            <div className={`kurs-lage ${art}`}>
              <strong>{lageText(k, i)}</strong>
              {!k.voll && <Plaetze kurs={k} />}
              <span className="leise">{art === "fehlt" ? (rest > 0 ? i.t.lage.tage(rest) : i.t.lage.jetzt) : k.voll ? null : i.t.lage.frei(k.frei)}</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function Wahl({ name, wert, setze, optionen }: { name: string; wert: string | number; setze: (x: string) => void; optionen: [string, string][] }) {
  return <label className="wahl"><span>{name}</span><select value={wert} onChange={(e) => setze(e.target.value)}>{optionen.map(([w, x]) => <option key={w} value={w}>{x}</option>)}</select></label>;
}
