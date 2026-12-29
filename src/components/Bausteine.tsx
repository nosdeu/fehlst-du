import { useState, type ReactNode, type CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { ohneAnhang } from "../lib/adresse";
import { ALT_AB_TAGEN, type Zustand } from "../lib/daten";
import { DRINGEND_TAGE } from "../lib/dringend";
import { motiv, type Motiv } from "../lib/gruppen";
import { schoen, tageBisEntscheidung, type Kurs } from "../lib/kurs";
import { useI18n } from "../i18n";
import { KOEPFE, kopf } from "./koepfe";
import { GROSS, KLEIN, type Gross, type Klein } from "./symbole";
import { fristText, gibWeiter, kursAdresse, lageArt, motto, ortKurz, runde, teiltext, wannText } from "./worte";

/** GitHub-Zeichen aus Octicons (MIT, © GitHub). */
export const GitHub = () => <svg className="icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" /></svg>;

export const Icon = ({ n }: { n: Klein }) => <svg className="icon" viewBox="0 0 256 256" aria-hidden="true"><path d={KLEIN[n]} /></svg>;
export const Bild = ({ n }: { n: Gross }) => <svg className="bild" viewBox="0 0 256 256" aria-hidden="true"><path d={GROSS[n][0]} className="bild-grund" /><path d={GROSS[n][1]} /></svg>;

/** Alle Köpfe einmal im Dokument; <Kopf> verweist nur darauf. */
export const KopfVorrat = () => <svg width="0" height="0" className="vorrat" aria-hidden="true">{Array.from({ length: KOEPFE }, (_, i) => <symbol key={i} id={`kopf-${i}`} viewBox="0 0 64 64" dangerouslySetInnerHTML={{ __html: kopf(i) }} />)}</svg>;

/** Kachel eines Kurses: Symbol des Themas oder ein Gruß in der Sprache, die man lernt. */
export function Kachel({ m, gross }: { m: Motiv; gross?: boolean }) {
  return <span className={gross ? "kachel gross" : "kachel"} aria-hidden="true">{m.gruss ? <span style={{ "--n": Math.max(3.4, [...m.gruss].length * (/[\u0e00-\u0e7f\u3000-\u9fff\uac00-\ud7af]/.test(m.gruss) ? 1.5 : 1)) } as React.CSSProperties}>{m.gruss}</span> : <Bild n={m.symbol} />}</span>;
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

export const Kopf = ({ i }: { i: number }) => <svg viewBox="0 0 64 64"><use href={`#kopf-${i % KOEPFE}`} /></svg>;
/** Ein paar Menschen und ein freier Platz, zum Beispiel unter der Überschrift. */
export const Reihe = ({ n, ab = 0, klasse = "" }: { n: number; ab?: number; klasse?: string }) => {
  const { t } = useI18n();
  return <span className={`runde ${klasse}`} aria-hidden="true">{Array.from({ length: n }, (_, i) => <Kopf key={i} i={ab + i} />)}<span className="offen">{t.lage.du}</span></span>;
};

/** Wer schon dabei ist und welche Plätze bis zum Start frei sind. Die Köpfe sind gezeichnet, nicht echt. */
export function Runde({ k, gross }: { k: Kurs; gross?: boolean }) {
  const { t } = useI18n(), { koepfe, mehr, offen, rest } = runde(k, gross ? 12 : 10), ab = Number(k.id) % KOEPFE || 0;
  return (
    <span className={gross ? "runde sitze gross" : "runde sitze"} style={{ "--n": koepfe + (mehr ? 1 : 0) + offen } as CSSProperties} aria-hidden="true">
      {Array.from({ length: koepfe }, (_, i) => <Kopf key={i} i={ab + i} />)}
      {mehr > 0 && <span className="mehr-koepfe">+{mehr}</span>}
      {Array.from({ length: offen }, (_, i) => <span key={i} className="offen">{!i ? t.lage.du : i === offen - 1 && rest ? `+${rest}` : ""}</span>)}
    </span>
  );
}
export const Frist = ({ k, heute }: { k: Kurs; heute: string }) => {
  const i = useI18n(), rest = tageBisEntscheidung(k, heute);
  return <span className={rest <= DRINGEND_TAGE ? "frist bald" : "frist"}><Icon n="clock" />{fristText(k, heute, i)}</span>;
};

/** Kurs weitergeben, ohne ihn zu öffnen. */
function KarteTeilen({ k, stand }: { k: Kurs; stand: string }) {
  const i = useI18n(), { t } = i, [kopiert, setKopiert] = useState(false);
  const los = async () => { if (await gibWeiter({ titel: k.name, text: teiltext(k, i, stand), url: kursAdresse(k, i) }) === "kopiert") { setKopiert(true); setTimeout(() => setKopiert(false), 2500); } };
  return <button type="button" className="karte-teilen" onClick={los}><Icon n={kopiert ? "check" : "share-network"} /><span role="status">{kopiert ? t.teilen.kopiert : t.teilen.senden}</span><span className="nur-vorlesen" lang="de">: {k.name}</span></button>;
}

export function KursListe({ kurse, heute, stand, zusatz }: { kurse: Kurs[]; heute: string; stand: string; zusatz?: (k: Kurs) => ReactNode }) {
  const i = useI18n(), { t } = i;
  return (
    <ul className="kursliste">
      {kurse.map((k) => {
        const m = motiv(k), art = lageArt(k);
        return (
          <li key={k.id} className={`kurskarte ${art} g-${m.gruppe.id}`}>
            <Kachel m={m} />
            <div className="karte-text">
              <h3><Link to="/{-$lang}/kurs/$id" params={{ lang: i.lang, id: k.id }} lang="de">{schoen(k.name)}</Link></h3>
              <p>{wannText(k, i)}</p>
              <p>{ortKurz(k, i)}, {k.preis ? i.euro(k.preis) : t.kurs.kostenlos}{zusatz?.(k)}</p>
            </div>
            <div className="karte-lage">
              <strong className="motto">{motto(k, i)}</strong>
              {!k.voll && <Runde k={k} />}
              <p>{art === "fehlt" ? <><span>{t.lage.von(k.angemeldet, k.min)}</span><Frist k={k} heute={heute} /></> : !k.voll && <span>{t.lage.frei(k.frei)}</span>}</p>
              {!k.voll && <KarteTeilen k={k} stand={stand} />}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Große, farbige Karten für die Kurse, bei denen bald entschieden wird. */
export function PlakatListe({ kurse, heute, stand }: { kurse: Kurs[]; heute: string; stand: string }) {
  const i = useI18n(), { t } = i;
  return (
    <ul className="plakate">
      {kurse.map((k) => {
        const m = motiv(k);
        return (
          <li key={k.id} className={`plakat g-${m.gruppe.id}`}>
            <div className="plakat-kopf"><Kachel m={m} gross /><Frist k={k} heute={heute} /></div>
            <h3><Link to="/{-$lang}/kurs/$id" params={{ lang: i.lang, id: k.id }} lang="de">{schoen(k.name)}</Link></h3>
            <p>{wannText(k, i)}<br />{ortKurz(k, i)}, {k.preis ? i.euro(k.preis) : t.kurs.kostenlos}</p>
            <div className="plakat-ziel"><strong className="motto">{motto(k, i)}</strong><Runde k={k} /></div>
            <div className="plakat-fuss"><p>{t.lage.von(k.angemeldet, k.min)}</p><KarteTeilen k={k} stand={stand} /></div>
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
export function TeilenKnopf({ text, url, klasse = "knopf hell", children }: { text: string; url?: string; klasse?: string; children: ReactNode }) {
  const { t } = useI18n(), [kopiert, setKopiert] = useState(false);
  const los = async () => { if (await gibWeiter({ titel: "Fehlst du?", text, url: url ? new URL(url, location.origin).href : ohneAnhang(location.href) }) === "kopiert") { setKopiert(true); setTimeout(() => setKopiert(false), 2500); } };
  return <button type="button" className={klasse} onClick={los}><Icon n={kopiert ? "check" : "share-network"} /><span role="status">{kopiert ? t.teilen.kopiert : children}</span></button>;
}
