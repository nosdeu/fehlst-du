import { Link, createFileRoute, useCanGoBack, useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, type ReactNode } from "react";
import { Icon, Kachel, KursListe, Laden, Runde, StandZeile, einTag, fristText, ortKurz, wann, wannText } from "../components/Bausteine";
import { Teilen, teile } from "../components/Teilen";
import type { Klein } from "../components/symbole";
import { aehnliche } from "../lib/aehnlich";
import { PROJEKT } from "../config";
import { BEZIRKE } from "../lib/bezirke";
import { useKurse, type Daten } from "../lib/daten";
import { gruppeVon, motiv } from "../lib/gruppen";
import { herkunft } from "../lib/herkunft";
import { ENTSCHEIDUNG_TAGE, kursLink, mitMindestzahl, plusTage, schoen, tageBisEntscheidung, type Kurs } from "../lib/kurs";
import { THEMEN } from "../lib/themen";
import { i18nFuer, spracheAus, useI18n } from "../i18n";

export const Route = createFileRoute("/{-$lang}/kurs/$id")({
  loader: async ({ params }) => (import.meta.env.SSR ? (await import("../lib/vorschau")).kursVorschau(params.id, PROJEKT.datenUrl) : null),
  // Wird der Link geteilt, zeigen WhatsApp und Co. den Kurs selbst.
  head: ({ loaderData: v, params }) => {
    if (!v) return {};
    const i = i18nFuer(spracheAus(params.lang)), { lage } = i.t, stand = v.voll ? lage.voll : v.fehlt ? lage.fehlt(v.fehlt) : "";
    const text = [`${wannText(v, i)}, ${ortKurz(v, i)}`, v.angemeldet > 0 && !v.voll ? lage.dabei(v.angemeldet) : "", i.t.stand.zeile(i.datum(v.stand), 0).replace(/ \(.*\)$/, "")].filter(Boolean).join(". ");
    return { meta: [
      { title: `${v.name} | Fehlst du?` }, { name: "description", content: text }, { property: "og:title", content: [v.name, stand].filter(Boolean).join(" – ") }, { property: "og:description", content: text },
      { property: "og:image", content: `${herkunft()}/teilen/${gruppeVon(v.thema).id}.png` },
    ] };
  },
  component: Seite,
});

function Seite() {
  const { id } = Route.useParams(), { t, lang } = useI18n(), z = useKurse();
  if (z.lage !== "da") return <div className="breite kurs-laden"><Laden z={z} /></div>;
  const k = z.daten.kurse.find((x) => x.id === id);
  if (k && k.beginn > z.daten.heute) return <KursDetail k={k} d={z.daten} />;
  return (
    <div className="breite leerseite"><h1>{t.kurs.weg}</h1><p>{t.kurs.wegSatz}</p>
      <p className="knopfreihe"><Link className="knopf" to="/{-$lang}" params={{ lang }}>{t.kurs.andere}</Link>{/^\d+$/.test(id) && <a className="knopf hell" href={kursLink(id)}>{t.kurs.offiziell}</a>}</p></div>
  );
}

function Zurueck() {
  const { t, lang } = useI18n(), router = useRouter(), kann = useCanGoBack();
  return <Link to="/{-$lang}" params={{ lang }} className="zurueck" onClick={(e) => { if (kann && !e.metaKey && !e.ctrlKey) { e.preventDefault(); router.history.back(); } }}><Icon n="arrow-left" />{t.kurs.zurueck}</Link>;
}

const Eckdatum = ({ icon, name, stark, children }: { icon: Klein; name: string; stark: string; children?: ReactNode }) => <div className="eckdatum"><dt><Icon n={icon} />{name}</dt><dd><strong>{stark}</strong>{children}</dd></div>;

function KursDetail({ k, d }: { k: Kurs; d: Daten }) {
  const i = useI18n(), { t, sprache } = i, m = motiv(k), min = mitMindestzahl(k), fehlt = min && k.fehlt > 0 && !k.voll, rest = tageBisEntscheidung(k, d.heute);
  useEffect(() => { const vorher = document.title; document.title = `${k.name} | Fehlst du?`; return () => { document.title = vorher; }; }, [k]);
  const verwandt = useMemo(() => aehnliche(k, d.kurse, d.heute), [k, d]);
  const [tag, zeit] = wann(k, i), kurzUnter = k.unter.length <= 110;
  const titel = k.voll ? t.lage.voll : fehlt ? (k.fehlt === 1 ? t.kurs.mitDir : t.lage.fehlt(k.fehlt)) : min ? t.kurs.geschafft : t.kurs.offen;
  const zeitraum = !einTag(k) ? `${t.kurs.vonBis(i.datum(k.beginn), i.datum(k.ende))}${k.termine ? `, ${t.kurs.termine(k.termine)}` : ""}` : zeit;
  const karte = !k.online && k.ort?.[3] && k.ort[4] ? `https://www.openstreetmap.org/?mlat=${k.ort[3]}&mlon=${k.ort[4]}#map=17/${k.ort[3]}/${k.ort[4]}` : null;
  const details: [Klein, string, string][] = [
    ...(k.online ? [] : [["wheelchair", t.kurs.zugang, k.barrierefrei ? t.kurs.barrierefrei : t.kurs.nichtBarrierefrei] as [Klein, string, string]]),
    ...(k.bildungszeit ? [["certificate", t.kurs.bildungszeit, t.kurs.bildungszeitJa] as [Klein, string, string]] : []),
    ["hash", t.kurs.nummer, k.nr],
  ];
  return (
    <article className={`kurs g-${m.gruppe.id}`}>
      <header className="kurs-held">
        <div className="breite">
          <div className="kurs-held-reihe">
            <Zurueck /><p className="kurs-thema">{THEMEN[k.thema][sprache]}</p>
            <div className="kurs-titel"><h1 lang="de">{schoen(k.name)}</h1>{k.unter && kurzUnter && <p className="unter" lang="de">{k.unter}</p>}</div>
            <Kachel m={m} gross />
          </div>
        </div>
      </header>
      <div className="breite kurs-inhalt">
        <dl className="eckdaten">
          <Eckdatum icon="calendar-blank" name={t.kurs.wann} stark={tag}><span>{zeitraum}</span></Eckdatum>
          <Eckdatum icon="map-pin" name={t.kurs.wo} stark={k.online ? t.liste.online : k.ort?.[0] || t.kurs.ohneOrt}><span>{k.online ? `VHS ${BEZIRKE[k.bezirk].name}` : [k.ort?.[1], [k.ort?.[2], BEZIRKE[k.bezirk].name].filter(Boolean).join(" ")].filter(Boolean).join(", ")}</span>{karte && <a href={karte} target="_blank" rel="noopener noreferrer">{t.kurs.karte}</a>}</Eckdatum>
          <Eckdatum icon="coins" name={t.kurs.preis} stark={k.preis ? i.euro(k.preis) : t.kurs.kostenlos}>{k.preis > 0 && k.ermaessigt !== null && k.ermaessigt < k.preis && <span>{t.kurs.ermaessigt(i.euro(k.ermaessigt))}</span>}</Eckdatum>
          <Eckdatum icon="users" name={t.kurs.plaetze} stark={k.voll ? t.lage.voll : t.kurs.nochFrei(k.frei)}><span>{t.kurs.belegt(k.angemeldet, k.max)}</span></Eckdatum>
        </dl>

        <section className={`mitmachen ${k.voll ? "voll" : fehlt ? "fehlt" : "steht"}`}>
          {!k.voll && <Runde kurs={k} max={min ? 12 : 8} gross />}
          <h2>{titel}</h2>
          {k.voll ? <p>{t.kurs.vollSatz}</p> : <>
            <p className="mitmachen-zahlen"><strong>{t.lage.dabei(k.angemeldet)}</strong>{fehlt && k.fehlt === 1 && <span className="marke-lage fehlt">{t.lage.fehlt(1)}</span>}{fehlt && <span className={k.fehlt === 1 ? "leise" : "marke-lage fehlt"}>{fristText(k, d.heute, i)}</span>}</p>
            <p>{fehlt ? (rest > 0 ? t.kurs.erklaerung(k.min, i.datum(plusTage(k.beginn, -ENTSCHEIDUNG_TAGE))) : t.kurs.erklaerungBald(k.min)) : min ? t.kurs.geschafftSatz : ""}</p>
            {k.berechtigung && <p className="hinweis">{t.kurs.beratung}</p>}
            <a className="knopf gross" href={kursLink(k.id)}>{t.kurs.anmelden}<Icon n="arrow-up-right" /></a>
            <p className="leise">{t.kurs.anmeldenHinweis}</p>
          </>}
          <StandZeile stand={d.stand} alter={d.alter} />
        </section>

        {!k.voll && <Teilen k={k} m={m} stand={d.stand} />}

        <section className="details"><h2>{t.kurs.gutZuWissen}</h2>
          {k.unter && !kurzUnter && <p lang="de">{k.unter}</p>}
          <dl>{details.map(([icon, a, b]) => <div key={a}><dt><Icon n={icon} />{a}</dt><dd>{b}</dd></div>)}</dl></section>
      </div>
      {verwandt.length > 0 && (
        <section className="breite aehnlich"><h2>{t.kurs.aehnlich}</h2>
          <KursListe kurse={verwandt.map((x) => x.kurs)} heute={d.heute} zusatz={(x) => { const km = verwandt.find((y) => y.kurs === x)?.km; return km !== null && km !== undefined && km >= 0.1 ? <>, {t.kurs.km(i.zahl1(km))}</> : null; }} />
        </section>
      )}
      {!k.voll && <div className="kursleiste"><a className="knopf gross" href={kursLink(k.id)}>{t.kurs.anmelden}</a><button className="knopf gross hell" onClick={() => teile(k, i, d.stand)}><Icon n="share-network" />{t.teilen.senden}</button></div>}
    </article>
  );
}
