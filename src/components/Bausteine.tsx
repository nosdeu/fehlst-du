import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { BEZIRKE } from "../lib/bezirke";
import { ALT_AB_TAGEN, type Zustand } from "../lib/daten";
import { motiv, type Motiv } from "../lib/gruppen";
import { mitMindestzahl, schoen, tageBisEntscheidung, tageZwischen, type Kurs } from "../lib/kurs";
import { useI18n, type I18n } from "../i18n";
import { KOEPFE, kopf } from "./koepfe";
import { GROSS, KLEIN, type Gross, type Klein } from "./symbole";

export const Icon = ({ n }: { n: Klein }) => <svg className="icon" viewBox="0 0 256 256" aria-hidden="true"><path d={KLEIN[n]} /></svg>;
export const Bild = ({ n }: { n: Gross }) => <svg className="bild" viewBox="0 0 256 256" aria-hidden="true"><path d={GROSS[n][0]} className="bild-grund" /><path d={GROSS[n][1]} /></svg>;

/** Alle Köpfe einmal im Dokument; <Kopf> verweist nur darauf. */
export const KopfVorrat = () => <svg width="0" height="0" className="vorrat" aria-hidden="true">{Array.from({ length: KOEPFE }, (_, i) => <symbol key={i} id={`kopf-${i}`} viewBox="0 0 64 64" dangerouslySetInnerHTML={{ __html: kopf(i) }} />)}</svg>;
export const Kopf = ({ i }: { i: number }) => <svg className="kopf-bild" viewBox="0 0 64 64" aria-hidden="true"><use href={`#kopf-${i % KOEPFE}`} /></svg>;

/** Wer schon dabei ist und welche Plätze bis zum Start offen sind. Die Köpfe sind gezeichnet, nicht echt. */
export function Runde({ kurs, max, gross }: { kurs: Kurs; max: number; gross?: boolean }) {
  const { t } = useI18n(), start = Number(kurs.id) % KOEPFE || 0;
  // Auf Karten höchstens zwei offene Plätze, damit immer Gesichter zu sehen sind
  const grenze = gross ? 3 : 2, offen = mitMindestzahl(kurs) && !kurs.voll ? Math.min(kurs.fehlt, grenze) : 0, frei = max - offen, koepfe = kurs.angemeldet > frei ? frei - 1 : kurs.angemeldet, mehr = kurs.angemeldet - koepfe;
  return (
    <span className={gross ? "runde gross" : "runde"} aria-hidden="true">
      {Array.from({ length: koepfe }, (_, i) => <Kopf key={i} i={start + i} />)}
      {mehr > 0 && <span className="mehr-koepfe">+{mehr}</span>}
      {Array.from({ length: offen }, (_, i) => <span key={i} className="offen">{i === grenze - 1 && kurs.fehlt > grenze ? `+${kurs.fehlt - grenze + 1}` : !i && gross ? t.lage.du : ""}</span>)}
    </span>
  );
}

/** Kachel eines Kurses: Symbol des Themas oder ein Gruß in der Sprache, die man lernt. */
export function Kachel({ m, gross }: { m: Motiv; gross?: boolean }) {
  return <span className={`kachel${gross ? " gross" : ""}${m.gruss ? " gruss" : ""}`} aria-hidden="true">{m.gruss ? <span style={{ "--n": Math.max(3.4, [...m.gruss].length * (/[\u0e00-\u0e7f\u3000-\u9fff\uac00-\ud7af]/.test(m.gruss) ? 1.5 : 1)) } as React.CSSProperties}>{m.gruss}</span> : <Bild n={m.symbol} />}</span>;
}

export function StandZeile({ stand, alter }: { stand: string; alter: number }) {
  const { t, datum } = useI18n();
  return <p className="stand">{t.stand.zeile(datum(stand), alter)}.{alter > ALT_AB_TAGEN && <> {t.stand.alt}</>}</p>;
}

export function Laden({ z }: { z: Zustand<unknown> }) {
  const { t } = useI18n();
  if (z.lage === "laedt") return <><div className="laden" role="status"><span className="nur-vorlesen">{t.laden.laeuft}</span>{[0, 1, 2, 3].map((i) => <i key={i} />)}</div><noscript><p>{t.laden.ohneJs} <a href="https://www.berlin.de/vhs/">berlin.de/vhs</a></p></noscript></>;
  if (z.lage === "fehler") return <div role="alert" className="leer"><p>{t.laden.fehler}</p><button className="knopf" onClick={z.nochmal}>{t.laden.nochmal}</button></div>;
  return null;
}

export const ortKurz = (k: Pick<Kurs, "online" | "bezirk">, i: I18n) => (k.online ? i.t.liste.online : BEZIRKE[k.bezirk].name);
export const uhrText = (k: Pick<Kurs, "von" | "bis">, i: I18n) => (k.von >= 0 ? `${i.uhr(k.von)}${k.bis > k.von ? `–${i.uhr(k.bis)}` : ""}` : "");
export const einTag = (k: Pick<Kurs, "beginn" | "ende">) => k.ende <= k.beginn;
/** Tag und Uhrzeit, darunter der Beginn. Bei einem einzelnen Termin steht das Datum vorn. */
export function wann(k: Pick<Kurs, "von" | "bis" | "tage" | "beginn" | "ende">, i: I18n): [string, string] {
  const uhr = uhrText(k, i);
  if (einTag(k)) return [i.datumTag(k.beginn), uhr];
  return [[i.tage(k.tage), uhr].filter(Boolean).join(", "), `${i.t.kurs.ab} ${i.datum(k.beginn)}`];
}
export const wannText = (k: Parameters<typeof wann>[0], i: I18n) => wann(k, i).filter(Boolean).join(", ");

export const lageArt = (k: Kurs) => (k.voll ? "voll" : mitMindestzahl(k) && k.fehlt ? "fehlt" : "steht");
export function lageText(k: Kurs, i: I18n): string {
  if (k.voll) return i.t.lage.voll;
  if (!mitMindestzahl(k)) return i.t.lage.ohneMin;
  return k.fehlt ? i.t.lage.fehlt(k.fehlt) : i.t.lage.steht;
}
/** Zeit bis zur Entscheidung; ist sie schon nah, zählt der Beginn. */
export function fristText(k: Kurs, heute: string, i: I18n) {
  const rest = tageBisEntscheidung(k, heute);
  return rest > 0 ? i.t.lage.tage(rest) : i.t.lage.startet(tageZwischen(heute, k.beginn));
}

export function KursListe({ kurse, heute, zusatz }: { kurse: Kurs[]; heute: string; zusatz?: (k: Kurs) => ReactNode }) {
  const i = useI18n();
  return (
    <ul className="kursliste">
      {kurse.map((k) => {
        const m = motiv(k), art = lageArt(k);
        return (
          <li key={k.id} className={`kurskarte g-${m.gruppe.id}`}>
            <Kachel m={m} />
            <div className="karte-text">
              <h3><Link to="/{-$lang}/kurs/$id" params={{ lang: i.lang, id: k.id }} lang="de">{schoen(k.name)}</Link></h3>
              <p><Icon n="calendar-blank" />{wannText(k, i)}</p>
              <p><Icon n="map-pin" />{ortKurz(k, i)}, {k.preis ? i.euro(k.preis) : i.t.kurs.kostenlos}{zusatz?.(k)}</p>
            </div>
            <div className="karte-lage">
              {!k.voll && <Runde kurs={k} max={4} />}
              <span className="karte-stand"><strong className={`marke-lage ${art}`}>{art === "fehlt" ? i.t.lage.kurz(k.fehlt) : lageText(k, i)}</strong><span className="leise">{art === "fehlt" ? fristText(k, heute, i) : k.voll ? null : i.t.lage.frei(k.frei)}</span></span>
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

/** Öffnet das Teilen-Menü des Geräts; wo es keines gibt, landet der Link in der Zwischenablage. */
export function TeilenKnopf({ text, klasse = "knopf hell", children }: { text: string; klasse?: string; children: ReactNode }) {
  const { t } = useI18n(), [kopiert, setKopiert] = useState(false);
  const los = async () => {
    const url = location.href.split("#")[0];
    if (navigator.share) return void navigator.share({ title: "Fehlst du?", text, url }).catch(() => {});
    try { await navigator.clipboard.writeText(`${text}\n${url}`); setKopiert(true); setTimeout(() => setKopiert(false), 2500); } catch { prompt(t.teilen.kopieren, url); }
  };
  return <button type="button" className={klasse} onClick={los}><Icon n={kopiert ? "check" : "share-network"} /><span role="status">{kopiert ? t.teilen.kopiert : children}</span></button>;
}
