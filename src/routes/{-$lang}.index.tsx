import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { KursListe, Laden, StandZeile, Stuhlkreis, Wahl } from "../components/Bausteine";
import { BEZIRKE } from "../lib/bezirke";
import { useKurse, type Daten } from "../lib/daten";
import { tageZwischen } from "../lib/kurs";
import { LEER, suche, verstehe, type Filter, type Verstanden } from "../lib/suche";
import { useI18n } from "../i18n";

/** Der ganze Suchzustand steht in der Adresse, damit man jede Suche als Link weitergeben kann. */
interface Such { q?: string; bezirk?: number; tag?: number; zeit?: "morgens" | "nachmittags" | "abends"; format?: "ort" | "online"; barrierefrei?: boolean; bildungszeit?: boolean; zeige?: "knapp" | "alle" }
const eines = <T extends string>(x: unknown, werte: readonly T[]) => (werte.includes(x as T) ? (x as T) : undefined);
const zahl = (x: unknown, max: number) => (typeof x === "number" && Number.isInteger(x) && x >= 0 && x <= max ? x : undefined);

export const Route = createFileRoute("/{-$lang}/")({
  validateSearch: (s: Record<string, unknown>): Such => ({
    q: s.q === undefined || s.q === "" ? undefined : String(s.q).slice(0, 80), bezirk: zahl(s.bezirk, 11), tag: zahl(s.tag, 127) || undefined,
    zeit: eines(s.zeit, ["morgens", "nachmittags", "abends"] as const), format: eines(s.format, ["ort", "online"] as const),
    barrierefrei: s.barrierefrei === true || undefined, bildungszeit: s.bildungszeit === true || undefined, zeige: eines(s.zeige, ["knapp", "alle"] as const),
  }),
  component: Start,
});

const SEITE = 20;

function Start() {
  const i = useI18n(), { t } = i, s = Route.useSearch(), z = useKurse(), navigate = useNavigate({ from: Route.fullPath });
  const [eingabe, setEingabe] = useState(s.q ?? ""), spaet = useDeferredValue(eingabe);
  const setze = (neu: Partial<Such>) => navigate({ search: (alt) => ({ ...alt, ...neu }), replace: true, resetScroll: false });
  // Eingabe mit kurzer Verzögerung in die Adresse übernehmen
  useEffect(() => { if ((s.q ?? "") === eingabe) return; const w = setTimeout(() => setze({ q: eingabe || undefined }), 400); return () => clearTimeout(w); }, [eingabe]);
  useEffect(() => { setEingabe((e) => (s.q ?? "") !== e && document.activeElement?.id !== "suche" ? s.q ?? "" : e); }, [s.q]);

  const eine = useMemo(() => z.lage !== "da" ? null : z.daten.kurse.filter((k) => k.min > 1 && k.fehlt === 1 && k.beginn > z.daten.heute && tageZwischen(z.daten.heute, k.beginn) <= 45).length, [z]);
  const los = (q?: string) => { if (q) setEingabe(q); document.getElementById("treffer")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };

  return (
    <>
      <section className="held">
        <div className="breite held-reihe">
          <div className="held-text">
            <h1 lang="de">{t.start.titel}</h1>
            <p className="held-satz">{t.start.satz(eine)}</p>
            <p className="held-satz stark">{t.start.satz2}</p>
          </div>
          <Stuhlkreis />
        </div>
      </section>
      <div className="breite">
        <form className="suchfeld" role="search" onSubmit={(e) => { e.preventDefault(); los(); }}>
          <label htmlFor="suche">{t.start.suche}</label>
          <div className="suchfeld-reihe">
            <input id="suche" type="search" value={eingabe} onChange={(e) => setEingabe(e.target.value)} placeholder={t.start.platzhalter} autoComplete="off" enterKeyHint="search" maxLength={80} />
            <button className="knopf" type="submit">{t.start.suchen}</button>
          </div>
          <p className="beispiele"><span>{t.start.beispiele}:</span> {t.start.beispielListe.map((b) => <button key={b} type="button" onClick={() => los(b)}>{b}</button>)}</p>
        </form>
        {z.lage === "da" ? <Ergebnis d={z.daten} s={s} q={spaet} setze={setze} leere={() => { setEingabe(""); navigate({ search: {}, replace: true, resetScroll: false }); }} /> : <Laden z={z} />}
      </div>
    </>
  );
}

function Ergebnis({ d, s, q, setze, leere }: { d: Daten; s: Such; q: string; setze: (n: Partial<Such>) => void; leere: () => void }) {
  const i = useI18n(), { t } = i, f = t.filter;
  const zeige = s.zeige ?? (q.trim() ? "alle" : "knapp"), schluessel = JSON.stringify([q, s.bezirk, s.tag, s.zeit, s.format, s.barrierefrei, s.bildungszeit, zeige]);
  const [mehr, setMehr] = useState({ k: schluessel, n: SEITE }), n = mehr.k === schluessel ? mehr.n : SEITE;
  const { v, treffer } = useMemo(() => {
    const basis: Filter = { ...LEER, bezirk: s.bezirk ?? null, tage: s.tag ?? 0, zeit: s.zeit ?? null, online: s.format ? s.format === "online" : null, barrierefrei: !!s.barrierefrei, bildungszeit: !!s.bildungszeit, fastVoll: zeige === "knapp" };
    const v = verstehe(q, d.index, basis);
    return { v, treffer: suche(d.index, v, d.heute) };
  }, [schluessel, d]);
  const etwas = q || s.bezirk !== undefined || s.tag || s.zeit || s.format || s.barrierefrei || s.bildungszeit;

  return (
    <section id="treffer" aria-label={t.nav.start} className="treffer">
      <fieldset className="filter">
        <legend className="nur-vorlesen">{f.titel}</legend>
        <div className="umschalter" role="radiogroup" aria-label={f.zeige}>
          {(["knapp", "alle"] as const).map((x) => <label key={x}><input type="radio" name="zeige" checked={zeige === x} onChange={() => setze({ zeige: x })} /><span>{f[x]}</span></label>)}
        </div>
        <Wahl name={f.bezirk} wert={s.bezirk ?? ""} setze={(x) => setze({ bezirk: x === "" ? undefined : +x })} optionen={[["", f.alleBezirke], ...BEZIRKE.slice(0, 12).map((b, j) => [String(j), b.name] as [string, string])]} />
        <Wahl name={f.tag} wert={s.tag ?? ""} setze={(x) => setze({ tag: x === "" ? undefined : +x })} optionen={[["", f.alleTage], ...[0, 1, 2, 3, 4, 5, 6].map((j) => [String(1 << j), i.wochentag(j, "long")] as [string, string]), ["96", f.wochenende]]} />
        <Wahl name={f.zeit} wert={s.zeit ?? ""} setze={(x) => setze({ zeit: (x || undefined) as Such["zeit"] })} optionen={[["", f.alleZeiten], ["morgens", f.morgens], ["nachmittags", f.nachmittags], ["abends", f.abends]]} />
        <Wahl name={f.format} wert={s.format ?? ""} setze={(x) => setze({ format: (x || undefined) as Such["format"] })} optionen={[["", f.alleFormate], ["ort", f.ort], ["online", f.online]]} />
        <label className="haken"><input type="checkbox" checked={!!s.barrierefrei} onChange={(e) => setze({ barrierefrei: e.target.checked || undefined })} />{f.barrierefrei}</label>
        <label className="haken"><input type="checkbox" checked={!!s.bildungszeit} onChange={(e) => setze({ bildungszeit: e.target.checked || undefined })} />{f.bildungszeit}</label>
      </fieldset>

      <div className="treffer-kopf">
        <h2 aria-live="polite">{t.liste.anzahl(i.zahl(treffer.length), treffer.length === 1)}</h2>
        {q.trim() && <VerstandenAls v={v} />}
        {etwas && <button className="textknopf" onClick={leere}>{f.zuruecksetzen}</button>}
      </div>
      <StandZeile stand={d.stand} alter={d.alter} />

      {treffer.length ? <KursListe kurse={treffer.slice(0, n)} heute={d.heute} /> : (
        <div className="leer"><p><strong>{zeige === "knapp" ? t.liste.leerKnapp : t.liste.leer}</strong></p>
          {zeige === "knapp" ? <button className="knopf" onClick={() => setze({ zeige: "alle" })}>{t.liste.zeigAlle}</button> : <p>{t.liste.leerTipp}</p>}</div>
      )}
      {treffer.length > n && <p className="mehr"><button className="knopf hell" onClick={() => setMehr({ k: schluessel, n: n + SEITE })}>{t.liste.mehr}</button></p>}
    </section>
  );
}

/** Zeigt offen, wie die Suche die Eingabe gelesen hat. */
function VerstandenAls({ v }: { v: Verstanden }) {
  const i = useI18n(), f = i.t.filter, teile: string[] = [];
  for (const b of v.begriffe) teile.push(b.korrigiert ? f.statt(b.eingabe, b.korrigiert) : b.gemeint[0] === b.eingabe ? b.eingabe : `${b.eingabe} (${b.gemeint.slice(0, 2).join(", ")})`);
  if (v.filter.niveau) teile.push(v.filter.niveau);
  if (v.filter.bezirk !== null) teile.push(BEZIRKE[v.filter.bezirk].name);
  if (v.filter.tage) teile.push(v.filter.tage === 96 ? f.wochenende : i.tage(v.filter.tage));
  if (v.filter.zeit) teile.push(f[v.filter.zeit]);
  if (v.filter.online !== null) teile.push(v.filter.online ? f.online : f.ort);
  if (!teile.length) return null;
  return <p className="verstanden">{f.verstanden}: {teile.map((x, j) => <span key={j}>{x}</span>)}</p>;
}
