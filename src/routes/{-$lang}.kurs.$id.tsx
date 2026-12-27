import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import { KursListe, Laden, Plaetze, StandZeile, zeitText } from "../components/Bausteine";
import { Teilen } from "../components/Teilen";
import { aehnliche } from "../lib/aehnlich";
import { BEZIRKE } from "../lib/bezirke";
import { ALT_AB_TAGEN, useKurse, type Daten } from "../lib/daten";
import { ENTSCHEIDUNG_TAGE, kursLink, mitMindestzahl, plusTage, schoen, tageBisEntscheidung, type Kurs } from "../lib/kurs";
import { useI18n } from "../i18n";

export const Route = createFileRoute("/{-$lang}/kurs/$id")({ component: Seite });

function Seite() {
  const { id } = Route.useParams(), { t, lang } = useI18n(), z = useKurse();
  if (z.lage !== "da") return <div className="breite kursseite"><Laden z={z} /></div>;
  const k = z.daten.kurse.find((x) => x.id === id);
  return (
    <div className="breite kursseite">
      <p><Link to="/{-$lang}" params={{ lang }} className="zurueck">← {t.kurs.zurueck}</Link></p>
      {k && k.beginn > z.daten.heute ? <KursDetail k={k} d={z.daten} /> : (
        <><h1>{t.kurs.weg}</h1><p className="lesen">{t.kurs.wegSatz}</p>
          <p className="knopfreihe"><Link className="knopf" to="/{-$lang}" params={{ lang }}>{t.kurs.andere}</Link>{/^\d+$/.test(id) && <a className="knopf hell" href={kursLink(id)}>{t.kurs.offiziell}</a>}</p></>
      )}
    </div>
  );
}

function KursDetail({ k, d }: { k: Kurs; d: Daten }) {
  const i = useI18n(), { t } = i, alt = d.alter > ALT_AB_TAGEN;
  const fehlt = mitMindestzahl(k) && k.fehlt > 0 && !k.voll, rest = tageBisEntscheidung(k, d.heute), stichtag = plusTage(k.beginn, -ENTSCHEIDUNG_TAGE);
  useEffect(() => { const vorher = document.title; document.title = `${k.name} | Fehlst du?`; return () => { document.title = vorher; }; }, [k]);
  const verwandt = useMemo(() => aehnliche(k, d.kurse, d.heute), [k, d]);
  const kopf = k.voll ? t.lage.voll : fehlt ? (alt ? t.lage.fehlte(k.fehlt, i.datum(d.stand)) : t.lage.fehlt(k.fehlt)) : mitMindestzahl(k) ? t.kurs.geschafft : t.lage.frei(k.frei);
  const ort = k.online ? t.liste.online : [k.ort?.[0], k.ort?.[1], [k.ort?.[2], "Berlin"].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  const zeilen: [string, string][] = [
    [t.kurs.wann, `${zeitText(k, i)}, ${t.kurs.ab} ${i.datumVoll(k.beginn)}, ${t.kurs.termine(k.termine)}`],
    [t.kurs.wo, k.online ? `${ort} (VHS ${BEZIRKE[k.bezirk].name})` : `${ort} (${BEZIRKE[k.bezirk].name})`],
    [t.kurs.preis, k.preis ? [i.euro(k.preis), k.ermaessigt !== null && k.ermaessigt < k.preis ? t.kurs.ermaessigt(i.euro(k.ermaessigt)) : ""].filter(Boolean).join(", ") : t.kurs.kostenlos],
    [t.kurs.plaetze, k.frei < 0 ? t.kurs.ueberbucht(k.angemeldet, k.max) : mitMindestzahl(k) ? t.kurs.plaetzeText(k.angemeldet, k.min, k.max) : t.lage.frei(k.frei)],
    ...(k.online ? [] : [[t.kurs.zugang, k.barrierefrei ? t.kurs.barrierefrei : t.kurs.nichtBarrierefrei] as [string, string]]),
    [t.kurs.nummer, k.nr],
  ];
  // Ist der Kurs voll, stehen die Alternativen vor den Einzelheiten.
  const alternativen = verwandt.length > 0 && (
    <section className="aehnlich"><h2>{t.kurs.aehnlich}</h2><p className="leise">{t.kurs.aehnlichHinweis}</p>
      <KursListe kurse={verwandt.map((x) => x.kurs)} heute={d.heute} zusatz={(x) => { const km = verwandt.find((y) => y.kurs === x)?.km; return km !== null && km !== undefined && km >= 0.1 ? <span>{t.kurs.km(i.zahl1(km))}</span> : null; }} />
    </section>
  );
  return (
    <>
      <div className="kurs-kopf">
        <div>
          <h1 lang="de">{schoen(k.name)}</h1>
          {k.unter && <p className="unter" lang="de">{k.unter}</p>}
          {k.bildungszeit && <p className="marke-klein">{t.kurs.bildungszeit}</p>}
        </div>
        <section className={`lagekarte ${k.voll ? "voll" : fehlt ? "fehlt" : "steht"}`}>
          {fehlt && <p className="dabei">{t.lage.dabei(k.angemeldet)}</p>}
          <h2>{kopf}</h2>
          {!k.voll && <Plaetze kurs={k} gross />}
          {fehlt && (rest > 0 ? <p className="frist"><strong>{t.lage.tage(rest)}</strong> {t.kurs.bis(i.datum(stichtag))}</p> : <p className="frist"><strong>{t.lage.jetzt}.</strong> {t.kurs.knappVorher}</p>)}
          {!fehlt && <p className="frist">{k.voll ? t.kurs.vollSatz : `${mitMindestzahl(k) ? `${t.kurs.geschafftSatz} ` : ""}${mitMindestzahl(k) ? `${t.lage.frei(k.frei)}.` : ""}`}</p>}
          {!k.voll && <><a className="knopf gross" href={kursLink(k.id)}>{t.kurs.anmelden}</a><p className="leise">{t.kurs.anmeldenHinweis}</p></>}
          {k.berechtigung && <p className="hinweis">{t.kurs.beratung}</p>}
        </section>
      </div>
      <StandZeile stand={d.stand} alter={d.alter} />
      {!fehlt && alternativen}
      <div className="kurs-unten">
        <dl className="fakten">{zeilen.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
        {fehlt && <Teilen k={k} stand={d.stand} tage={rest} />}
      </div>
      {fehlt && alternativen}
    </>
  );
}
