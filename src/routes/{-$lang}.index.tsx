import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Bild, Icon, KursListe, Laden, PlakatListe, Reihe, StandZeile, TeilenKnopf, Wahl } from "../components/Bausteine";
import { SUCHFELDER } from "../lib/adresse";
import { BEZIRKE } from "../lib/bezirke";
import { useKurse, useVerlauf, type Daten } from "../lib/daten";
import { auswahl, dringend } from "../lib/dringend";
import { GRUPPEN, themenVon } from "../lib/gruppen";
import { tageZwischen } from "../lib/kurs";
import { LEER, suche, verstehe, type Filter, type Verstanden } from "../lib/suche";
import { THEMEN } from "../lib/themen";
import { useI18n } from "../i18n";

/** Der ganze Suchzustand steht in der Adresse, damit man jede Suche als Link weitergeben kann. */
interface Such { q?: string; gruppe?: string; thema?: string; bezirk?: number; tag?: number; zeit?: "morgens" | "nachmittags" | "abends"; format?: "ort" | "online"; barrierefrei?: boolean; bildungszeit?: boolean; zeige?: "jetzt" | "knapp" | "alle" }
const eines = <T extends string>(x: unknown, werte: readonly T[]) => (werte.includes(x as T) ? (x as T) : undefined);
const zahl = (x: unknown, max: number) => (typeof x === "number" && Number.isInteger(x) && x >= 0 && x <= max ? x : undefined);

export const Route = createFileRoute("/{-$lang}/")({
  staticData: { sitemap: true },
  validateSearch: (s: Record<string, unknown>): Such => ({
    q: s.q === undefined || s.q === "" ? undefined : String(s.q).slice(0, 80), gruppe: eines(s.gruppe, GRUPPEN.map((g) => g.id)), thema: eines(s.thema, THEMEN.map((t) => t.id)), bezirk: zahl(s.bezirk, 11), tag: zahl(s.tag, 127) || undefined,
    zeit: eines(s.zeit, ["morgens", "nachmittags", "abends"] as const), format: eines(s.format, ["ort", "online"] as const),
    barrierefrei: s.barrierefrei === true || undefined, bildungszeit: s.bildungszeit === true || undefined, zeige: eines(s.zeige, ["jetzt", "knapp", "alle"] as const),
  }),
  component: Start,
});

const SEITE = 12;

function Start() {
  const i = useI18n(), { t } = i, s = Route.useSearch(), z = useKurse(), navigate = useNavigate({ from: Route.fullPath });
  const [eingabe, setEingabe] = useState(s.q ?? ""), spaet = useDeferredValue(eingabe);
  const setze = (neu: Partial<Such>) => navigate({ search: (alt) => ({ ...alt, ...neu }), replace: true, resetScroll: false });
  // Eingabe mit kurzer Verzögerung in die Adresse übernehmen
  useEffect(() => { if ((s.q ?? "") === eingabe) return; const w = setTimeout(() => setze({ q: eingabe || undefined }), 400); return () => clearTimeout(w); }, [eingabe]);
  useEffect(() => { setEingabe((e) => (s.q ?? "") !== e && document.activeElement?.id !== "suche" ? s.q ?? "" : e); }, [s.q]);

  const eine = useMemo(() => z.lage !== "da" ? null : z.daten.kurse.filter((k) => k.min > 1 && k.fehlt === 1 && k.beginn > z.daten.heute && tageZwischen(z.daten.heute, k.beginn) <= 45).length, [z]);
  const los = () => { (document.activeElement as HTMLElement | null)?.blur(); document.getElementById("treffer")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };

  // Nur eigene Felder zählen: Links aus sozialen Netzwerken bringen oft fremde Angaben wie „fbclid“ mit.
  const ruhig = !eingabe.trim() && !SUCHFELDER.some((x) => s[x] !== undefined);

  return (
    <>
      <section className="breite held">
        <div className="held-reihe">
          <div className="held-text">
            <h1>{t.start.titel}</h1>
            <p className="held-satz">{t.start.satz(eine)}</p>
            <Reihe n={6} klasse="held-runde" />
            <form className="suchfeld" role="search" onSubmit={(e) => { e.preventDefault(); los(); }}>
              <label htmlFor="suche">{t.start.suche}</label>
              <div className="suchfeld-reihe">
                <Icon n="magnifying-glass" />
                <input id="suche" type="search" value={eingabe} onChange={(e) => setEingabe(e.target.value)} placeholder={t.start.platzhalter} autoComplete="off" enterKeyHint="search" maxLength={80} />
                <button className="knopf" type="submit">{t.start.suchen}</button>
              </div>
            </form>
          </div>
          <Menschen />
        </div>
      </section>
      {z.lage === "da" && ruhig && <Band d={z.daten} />}
      <div className="breite">
        {!eingabe.trim() && <Themenwahl s={s} setze={setze} />}
        {z.lage === "da" ? <Ergebnis d={z.daten} s={s} q={spaet} setze={setze} leere={() => { setEingabe(""); navigate({ search: {}, replace: true, resetScroll: false }); }} /> : <Laden z={z} />}
        <section className="weitersagen"><div><Reihe n={4} ab={4} /><h2>{t.start.weiter}</h2><p>{t.start.weiterSatz}</p></div><TeilenKnopf klasse="knopf" text={t.meta.teilen}>{t.start.weiterKnopf}</TeilenKnopf></section>
      </div>
    </>
  );
}

/** Eine Runde, in der noch ein Platz frei ist. */
function Menschen() {
  const { t } = useI18n(), k: [x: number, y: number, r: number][] = [[92, 92, 62], [216, 62, 50], [322, 112, 56], [70, 220, 48], [334, 232, 54], [118, 326, 54], [232, 338, 47], [334, 342, 44]];
  return (
    <svg className="menschen" viewBox="0 0 400 400" aria-hidden="true">
      {k.map(([x, y, r], i) => <g key={i} className="mensch" style={{ animationDelay: `${i * 60}ms` }}><circle className="rand" cx={x} cy={y} r={r + 5} /><use href={`#kopf-${i}`} x={x - r} y={y - r} width={2 * r} height={2 * r} /></g>)}
      <circle className="frei" cx="202" cy="206" r="70" /><text x="202" y="206" dy="0.34em" textAnchor="middle">{t.lage.du}</text>
    </svg>
  );
}

/** Kurse, bei denen in den nächsten Tagen die Entscheidung fällt. */
function Band({ d }: { d: Daten }) {
  const i = useI18n(), { t, lang } = i, b = t.band, v = useVerlauf();
  const { alle, wahl, summe } = useMemo(() => { const alle = d.kurse.filter((k) => dringend(k, d.heute)); return { alle, wahl: auswahl(alle, 10), summe: alle.reduce((s, k) => s + k.fehlt, 0) }; }, [d]);
  if (alle.length < 3) return null;
  const nah = v.lage === "da" ? v.daten.gruppen.filter((g) => g.id === "1" || g.id === "2-3") : [], n = nah.reduce((s, g) => s + g.n, 0), e = nah.reduce((s, g) => s + g.erreicht, 0);
  return (
    <section className="band">
      <div className="breite band-kopf"><div><h2>{b.titel}</h2><p>{b.satz(i.zahl(alle.length), i.zahl(summe))}</p></div>
        <p className="knopfreihe"><Link className="knopf" to="/{-$lang}" params={{ lang }} search={{ zeige: "jetzt" }} hash="treffer">{b.alle}</Link><TeilenKnopf text={b.teiltext(i.zahl(alle.length))} url={`${lang ? `/${lang}` : "/"}?zeige=jetzt`}>{b.teilen}</TeilenKnopf></p></div>
      <div className="breite"><PlakatListe kurse={wahl} heute={d.heute} stand={d.stand} /></div>
      {n >= 20 && e / n > 0.5 && <p className="breite band-beleg">{b.beleg(i.zahl(e), i.zahl(n))} <Link to="/{-$lang}/statistik" params={{ lang }}>{b.mehr}</Link></p>}
    </section>
  );
}

function Themenwahl({ s, setze }: { s: Such; setze: (n: Partial<Such>) => void }) {
  const { t, sprache } = useI18n(), gewaehlt = GRUPPEN.find((g) => g.id === s.gruppe);
  return (
    <section className="themenwahl">
      <h2>{t.start.themen}</h2>
      <ul className="themen">
        {GRUPPEN.map((g) => <li key={g.id}><button type="button" className={`thema g-${g.id}`} aria-pressed={g === gewaehlt} onClick={() => setze({ gruppe: g === gewaehlt ? undefined : g.id, thema: undefined })}><span className="kachel"><Bild n={g.symbol} /></span>{g[sprache]}</button></li>)}
      </ul>
      {gewaehlt && gewaehlt.themen.length > 1 && (
        <ul className="unterthemen" aria-label={gewaehlt[sprache]}>
          {["", ...gewaehlt.themen].map((id) => <li key={id}><button type="button" className="chip" aria-pressed={(s.thema ?? "") === id} onClick={() => setze({ thema: id || undefined })}>{id ? THEMEN.find((x) => x.id === id)![sprache] : t.filter.alleThemen}</button></li>)}
        </ul>
      )}
    </section>
  );
}

function Ergebnis({ d, s, q, setze, leere }: { d: Daten; s: Such; q: string; setze: (n: Partial<Such>) => void; leere: () => void }) {
  const i = useI18n(), { t } = i, f = t.filter, [offen, setOffen] = useState(false);
  const gesucht = !!q.trim(), zeige = s.zeige ?? (gesucht ? "alle" : "knapp"), schluessel = JSON.stringify([q, gesucht || [s.gruppe, s.thema], s.bezirk, s.tag, s.zeit, s.format, s.barrierefrei, s.bildungszeit, zeige]);
  const [mehr, setMehr] = useState({ k: schluessel, n: SEITE }), n = mehr.k === schluessel ? mehr.n : SEITE;
  const { v, treffer } = useMemo(() => {
    const g = gesucht ? undefined : GRUPPEN.find((x) => x.id === s.gruppe), themen = g ? (s.thema && g.themen.includes(s.thema) ? [THEMEN.findIndex((x) => x.id === s.thema)] : themenVon(g)) : null;
    const basis: Filter = { ...LEER, bezirk: s.bezirk ?? null, tage: s.tag ?? 0, zeit: s.zeit ?? null, online: s.format ? s.format === "online" : null, barrierefrei: !!s.barrierefrei, bildungszeit: !!s.bildungszeit, fastVoll: zeige !== "alle", themen };
    const v = verstehe(q, d.index, basis);
    const alle = suche(d.index, v, d.heute); return { v, treffer: zeige === "jetzt" ? alle.filter((k) => dringend(k, d.heute)) : alle };
  }, [schluessel, d]);
  const aktiv: [string, Partial<Such>][] = [
    ...(s.bezirk !== undefined ? [[BEZIRKE[s.bezirk].name, { bezirk: undefined }]] : []), ...(s.tag ? [[s.tag === 96 ? f.wochenende : i.tage(s.tag), { tag: undefined }]] : []), ...(s.zeit ? [[f[s.zeit], { zeit: undefined }]] : []),
    ...(s.format ? [[f[s.format], { format: undefined }]] : []), ...(s.barrierefrei ? [[f.barrierefrei, { barrierefrei: undefined }]] : []), ...(s.bildungszeit ? [[f.bildungszeit, { bildungszeit: undefined }]] : []),
  ] as [string, Partial<Such>][];

  return (
    <section id="treffer" aria-label={t.nav.start} className="treffer">
      <div className="treffer-leiste">
        <div className="umschalter" role="radiogroup" aria-label={f.zeige}>
          {(["jetzt", "knapp", "alle"] as const).map((x) => <label key={x}><input type="radio" name="zeige" checked={zeige === x} onChange={() => setze({ zeige: x })} /><span>{f[x]}</span></label>)}
        </div>
        <button type="button" className="knopf hell filterknopf" aria-expanded={offen} aria-controls="filter" onClick={() => setOffen(!offen)}><Icon n="sliders-horizontal" /><span>{f.titel}</span>{aktiv.length > 0 && <b className="zahl-marke">{aktiv.length}</b>}</button>
      </div>
      <div id="filter" className="filter" hidden={!offen}>
        <Wahl name={f.bezirk} wert={s.bezirk ?? ""} setze={(x) => setze({ bezirk: x === "" ? undefined : +x })} optionen={[["", f.alleBezirke], ...BEZIRKE.slice(0, 12).map((b, j) => [String(j), b.name] as [string, string])]} />
        <Wahl name={f.tag} wert={s.tag ?? ""} setze={(x) => setze({ tag: x === "" ? undefined : +x })} optionen={[["", f.alleTage], ...[0, 1, 2, 3, 4, 5, 6].map((j) => [String(1 << j), i.wochentag(j, "long")] as [string, string]), ["96", f.wochenende]]} />
        <Wahl name={f.zeit} wert={s.zeit ?? ""} setze={(x) => setze({ zeit: (x || undefined) as Such["zeit"] })} optionen={[["", f.alleZeiten], ["morgens", f.morgens], ["nachmittags", f.nachmittags], ["abends", f.abends]]} />
        <Wahl name={f.format} wert={s.format ?? ""} setze={(x) => setze({ format: (x || undefined) as Such["format"] })} optionen={[["", f.alleFormate], ["ort", f.ort], ["online", f.online]]} />
        <label className="haken"><input type="checkbox" checked={!!s.barrierefrei} onChange={(e) => setze({ barrierefrei: e.target.checked || undefined })} />{f.barrierefrei}</label>
        <label className="haken"><input type="checkbox" checked={!!s.bildungszeit} onChange={(e) => setze({ bildungszeit: e.target.checked || undefined })} />{f.bildungszeit}</label>
      </div>
      {aktiv.length > 0 && <ul className="aktive">{aktiv.map(([name, ohne]) => <li key={name}><button type="button" className="chip" aria-label={f.weg(name)} onClick={() => setze(ohne)}>{name}<Icon n="x" /></button></li>)}</ul>}

      <div className="treffer-kopf">
        <h2 aria-live="polite">{t.liste.anzahl(i.zahl(treffer.length), treffer.length === 1)}</h2>
        <TeilenKnopf klasse="rundknopf" text={t.meta.teilen}><span className="nur-vorlesen">{t.liste.teilen}</span></TeilenKnopf>
        {zeige !== "alle" && treffer.length > 0 && <p>{t.liste[zeige]}</p>}
        {gesucht && <VerstandenAls v={v} />}
        {(gesucht || aktiv.length > 0) && <button className="textknopf" onClick={leere}>{f.zuruecksetzen}</button>}
      </div>

      {treffer.length ? <KursListe kurse={treffer.slice(0, n)} heute={d.heute} stand={d.stand} /> : (
        <div className="leer"><p><strong>{zeige === "alle" ? t.liste.leer : t.liste.leerKnapp}</strong></p>
          {zeige === "alle" ? <p>{t.liste.leerTipp}</p> : <button className="knopf" onClick={() => setze({ zeige: zeige === "jetzt" ? "knapp" : "alle" })}>{zeige === "jetzt" ? t.liste.zeigKnapp : t.liste.zeigAlle}</button>}</div>
      )}
      {treffer.length > n && <p className="mehr"><button className="knopf hell" onClick={() => setMehr({ k: schluessel, n: n + SEITE })}>{t.liste.mehr}</button></p>}
      <StandZeile stand={d.stand} alter={d.alter} />
    </section>
  );
}

/** Zeigt offen, wie die Suche die Eingabe gelesen hat, sobald sie mehr als die Wörter selbst verstanden hat. */
function VerstandenAls({ v }: { v: Verstanden }) {
  const i = useI18n(), f = i.t.filter, teile: string[] = [];
  let mehr = false;
  for (const b of v.begriffe) { mehr ||= !!b.korrigiert || b.gemeint[0] !== b.eingabe; teile.push(b.korrigiert ? f.statt(b.eingabe, b.korrigiert) : b.gemeint[0] === b.eingabe ? b.eingabe : `${b.eingabe} (${b.gemeint.slice(0, 2).join(", ")})`); }
  const vorher = teile.length;
  if (v.filter.niveau) teile.push(v.filter.niveau);
  if (v.filter.bezirk !== null) teile.push(BEZIRKE[v.filter.bezirk].name);
  if (v.filter.tage) teile.push(v.filter.tage === 96 ? f.wochenende : i.tage(v.filter.tage));
  if (v.filter.zeit) teile.push(f[v.filter.zeit]);
  if (v.filter.online !== null) teile.push(v.filter.online ? f.online : f.ort);
  if (!mehr && teile.length === vorher) return null;
  return <p className="verstanden">{f.verstanden}: {teile.join(" + ")}</p>;
}
