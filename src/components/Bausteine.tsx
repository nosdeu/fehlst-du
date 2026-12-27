import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ALT_AB_TAGEN, type Zustand } from "../lib/daten";
import { DRINGEND_TAGE } from "../lib/dringend";
import { motiv, type Motiv } from "../lib/gruppen";
import { mitMindestzahl, schoen, tageBisEntscheidung, type Kurs } from "../lib/kurs";
import { useI18n } from "../i18n";
import { KOEPFE, kopf } from "./koepfe";
import { GROSS, KLEIN, type Gross, type Klein } from "./symbole";
import { fristText, gibWeiter, kursAdresse, lageArt, motto, ortKurz, teiltext, wannText } from "./worte";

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

/** Das Ziel vor Augen: ein Feld je Anmeldung bis zur Mindestzahl. Große Kurse werden auf zwölf Felder verkleinert. */
export function Ziel({ k, gross }: { k: Kurs; gross?: boolean }) {
  const n = k.min <= 14 ? k.min : 12, da = !k.fehlt ? n : k.min <= 14 ? Math.max(0, k.angemeldet) : Math.min(n - 1, Math.floor((k.angemeldet / k.min) * n));
  return <span className={gross ? "ziel gross" : "ziel"} aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} className={i < da ? "da" : "offen"} />)}</span>;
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
        const m = motiv(k), art = lageArt(k), min = mitMindestzahl(k);
        return (
          <li key={k.id} className={`kurskarte ${art} g-${m.gruppe.id}`}>
            <Kachel m={m} />
            <div className="karte-text">
              <h3><Link to="/{-$lang}/kurs/$id" params={{ lang: i.lang, id: k.id }} lang="de">{schoen(k.name)}</Link></h3>
              <p>{wannText(k, i)}</p>
              <p>{ortKurz(k, i)}, {k.preis ? i.euro(k.preis) : t.kurs.kostenlos}{zusatz?.(k)}</p>
            </div>
            <div className="karte-lage">
              {min && !k.voll && <Ziel k={k} />}
              <div><strong className="motto">{motto(k, i)}</strong>
                <p>{art === "fehlt" ? <><span>{t.lage.von(k.angemeldet, k.min)}</span><Frist k={k} heute={heute} /></> : !k.voll && <span>{t.lage.frei(k.frei)}</span>}</p></div>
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
            <div className="plakat-ziel"><Ziel k={k} /><p>{t.lage.von(k.angemeldet, k.min)}</p></div>
            <div className="plakat-fuss"><strong className="motto">{motto(k, i)}</strong><KarteTeilen k={k} stand={stand} /></div>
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
  const los = async () => { if (await gibWeiter({ titel: "Fehlst du?", text, url: url ? new URL(url, location.origin).href : location.href.split("#")[0] }) === "kopiert") { setKopiert(true); setTimeout(() => setKopiert(false), 2500); } };
  return <button type="button" className={klasse} onClick={los}><Icon n={kopiert ? "check" : "share-network"} /><span role="status">{kopiert ? t.teilen.kopiert : children}</span></button>;
}
