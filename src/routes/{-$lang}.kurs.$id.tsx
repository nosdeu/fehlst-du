import { Link, createFileRoute, useCanGoBack, useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Anmeldung } from "../components/Anmeldung";
import { Frist, Icon, Kachel, KursListe, Laden, Runde, StandZeile } from "../components/Bausteine";
import { Teilen, teile } from "../components/Teilen";
import type { Klein } from "../components/symbole";
import { einTag, entscheidung, lageArt, motto, ortKurz, wann, wannText } from "../components/worte";
import { aehnliche } from "../lib/aehnlich";
import { AGB_URL, PROJEKT } from "../config";
import { BEZIRKE } from "../lib/bezirke";
import { useKurse, useKursText, type Daten, type KursText } from "../lib/daten";
import { mitBeratung } from "../lib/dringend";
import { gruppeVon, motiv } from "../lib/gruppen";
import { herkunft } from "../lib/herkunft";
import { kursLink, mitMindestzahl, schoen, tageBisEntscheidung, type Kurs } from "../lib/kurs";
import { THEMEN } from "../lib/themen";
import { i18nFuer, spracheAus, useI18n } from "../i18n";

export const Route = createFileRoute("/{-$lang}/kurs/$id")({
  // Kurse verschwinden nach dem Beginn, deshalb stehen sie nicht in der Sitemap
  staticData: { sitemap: false },
  loader: async ({ params }) => (import.meta.env.SSR ? (await import("../lib/vorschau")).kursVorschau(params.id, PROJEKT.datenUrl) : null),
  // Wird der Link geteilt, zeigen WhatsApp und Co. den Kurs selbst.
  head: ({ loaderData: v, params }) => {
    if (!v) return {};
    const i = i18nFuer(spracheAus(params.lang)), { lage } = i.t, stand = v.voll ? lage.voll : v.fehlt ? lage.motto(v.fehlt) : "";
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

/** Beschreibung aus den offenen Daten, erst einmal kurz. */
function Inhalt({ k, text: [beschreibung, zusatz, ziel] }: { k: Kurs; text: KursText }) {
  const { t } = useI18n(), [ganz, setGanz] = useState(false), absaetze = [k.unter.length > 110 ? k.unter : "", beschreibung, zusatz].filter(Boolean).join("\n\n"), lang = absaetze.length > 420;
  if (!absaetze) return null;
  return (
    <section className="inhalt"><h2>{t.kurs.inhalt}</h2>
      <div id="inhalt-text" className={lang && !ganz ? "inhalt-text kurz" : "inhalt-text"} lang="de">{absaetze.split(/\n{2,}/).map((a, j) => <p key={j}>{a}</p>)}</div>
      {lang && <button type="button" className="textknopf" aria-expanded={ganz} aria-controls="inhalt-text" onClick={() => setGanz(!ganz)}>{ganz ? t.kurs.weniger : t.kurs.mehr}</button>}
      {ziel && t.kurs.zielgruppe[ziel] && <p className="fuer"><Icon n="heart" />{t.kurs.fuer} {t.kurs.zielgruppe[ziel]}</p>}
    </section>
  );
}

function KursDetail({ k, d }: { k: Kurs; d: Daten }) {
  const i = useI18n(), { t, sprache } = i, m = motiv(k), min = mitMindestzahl(k), fehlt = min && k.fehlt > 0 && !k.voll, rest = tageBisEntscheidung(k, d.heute), text = useKursText(k.id), [geklickt, setGeklickt] = useState(false);
  // Beim Verlassen nur zurücksetzen, wenn die nächste Seite nicht schon ihren eigenen Titel gesetzt hat
  useEffect(() => { const vorher = document.title, eigen = `${k.name} | Fehlst du?`; document.title = eigen; return () => { if (document.title === eigen) document.title = vorher; }; }, [k]);
  const verwandt = useMemo(() => aehnliche(k, d.kurse, d.heute), [k, d]), kontakt = d.kontakt[k.bezirk] ?? null, perMail = !!kontakt && !k.voll && !mitBeratung(k);
  const [tag, zeit] = wann(k, i), kurzUnter = k.unter.length <= 110, bezirk = BEZIRKE[k.bezirk].name;
  const zeitraum = !einTag(k) ? `${t.kurs.vonBis(i.datum(k.beginn), i.datum(k.ende))}${k.termine ? `, ${t.kurs.termine(k.termine)}` : ""}` : zeit;
  const karte = !k.online && k.ort?.[3] && k.ort[4] ? `https://www.openstreetmap.org/?mlat=${k.ort[3]}&mlon=${k.ort[4]}#map=17/${k.ort[3]}/${k.ort[4]}` : null;
  const details: [Klein, string, ReactNode][] = [
    ["buildings", t.kurs.veranstalter, t.kurs.oeffentlich(bezirk)],
    ...(kontakt ? [["envelope-simple", t.kurs.fragen, <><a href={`mailto:${kontakt[0]}?subject=${encodeURIComponent(`Frage zum Kurs ${k.nr}`)}`}>{kontakt[0]}</a>{kontakt[1] && <>, <a href={`tel:${kontakt[1].replace(/^0/, "+49").replace(/\s/g, "")}`}>{kontakt[1]}</a></>}</>] as [Klein, string, ReactNode]] : []),
    ...(k.online ? [] : [["wheelchair", t.kurs.zugang, k.barrierefrei ? t.kurs.barrierefrei : t.kurs.nichtBarrierefrei] as [Klein, string, ReactNode]]),
    ...(k.bildungszeit ? [["certificate", t.kurs.bildungszeit, t.kurs.bildungszeitJa] as [Klein, string, ReactNode]] : []),
    ["hash", t.kurs.nummer, k.nr],
  ];
  return (
    <article className={`kurs g-${m.gruppe.id}`}>
      <header className="kurs-held">
        <div className="breite">
          <div className="kurs-held-reihe">
            <Zurueck /><p className="kurs-thema">{THEMEN[k.thema][sprache]}</p>
            <div className="kurs-titel"><h1 lang="de">{schoen(k.name)}</h1>{k.unter && kurzUnter && <p className="unter" lang="de">{k.unter}</p>}
              <p className="kurs-kurz"><span>{wannText(k, i)}</span><span>{ortKurz(k, i)}</span><span>{k.preis ? i.euro(k.preis) : t.kurs.kostenlos}</span></p></div>
            <Kachel m={m} gross />
          </div>
        </div>
      </header>
      <div className="breite kurs-inhalt">
        <section className={`mitmachen ${lageArt(k)}`}>
          <h2>{fehlt || k.voll || min ? motto(k, i) : t.kurs.offen}</h2>
          {k.voll ? <p>{t.kurs.vollSatz}</p> : <>
            <div className="zielkasten"><Runde k={k} gross /><p><strong>{fehlt ? t.lage.von(k.angemeldet, k.min) : t.lage.frei(k.frei)}</strong>{fehlt && <Frist k={k} heute={d.heute} />}</p></div>
            <p>{fehlt ? (rest > 0 ? t.kurs.erklaerung(k.min, i.datum(entscheidung(k))) : t.kurs.erklaerungBald(k.min)) : min ? t.kurs.geschafftSatz : ""}</p>
            {k.berechtigung && <p className="hinweis">{t.kurs.beratung}</p>}
            <a className="knopf gross" href={kursLink(k.id)} target="_blank" rel="noopener" onClick={() => setGeklickt(true)}>{t.kurs.anmelden}<Icon n="arrow-up-right" /></a>
            {geklickt ? <p className="danach" role="status"><span>{t.kurs.danach}</span><button type="button" className="knopf hell" onClick={() => teile(k, i, d.stand)}><Icon n="share-network" />{t.teilen.senden}</button></p> : <p className="leise">{t.kurs.anmeldenHinweis}</p>}
            {perMail && <p><a className="mail-weg" href="#anmeldung"><Icon n="envelope-simple" />{t.kurs.oderMail}</a></p>}
            {k.preis > 0 && <p className="leise ruhig">{t.kurs.ruhig} <a href={AGB_URL} target="_blank" rel="noopener noreferrer">{t.kurs.regeln}</a></p>}
          </>}
          <StandZeile stand={d.stand} alter={d.alter} />
        </section>

        <div className="kurs-spalte">
          <dl className="eckdaten">
            <Eckdatum icon="calendar-blank" name={t.kurs.wann} stark={tag}><span>{zeitraum}</span></Eckdatum>
            <Eckdatum icon="map-pin" name={t.kurs.wo} stark={k.online ? t.liste.online : k.ort?.[0] || t.kurs.ohneOrt}><span>{k.online ? `VHS ${bezirk}` : [k.ort?.[1], [k.ort?.[2], bezirk].filter(Boolean).join(" ")].filter(Boolean).join(", ")}</span>{karte && <a href={karte} target="_blank" rel="noopener noreferrer">{t.kurs.karte}</a>}</Eckdatum>
            <Eckdatum icon="coins" name={t.kurs.preis} stark={k.preis ? i.euro(k.preis) : t.kurs.kostenlos}>{k.preis > 0 && k.ermaessigt !== null && k.ermaessigt < k.preis && <span>{t.kurs.ermaessigt(i.euro(k.ermaessigt))}</span>}</Eckdatum>
            <Eckdatum icon="users" name={t.kurs.plaetze} stark={k.voll ? t.lage.voll : t.kurs.nochFrei(k.frei)}><span>{t.kurs.belegt(k.angemeldet, k.max)}</span></Eckdatum>
          </dl>
          {(text || !kurzUnter) && <Inhalt k={k} text={text ?? ["", "", ""]} />}
          {!k.voll && <Teilen k={k} m={m} stand={d.stand} />}
          {perMail && <Anmeldung key={k.id} k={k} kontakt={kontakt} eilig={rest <= 3} />}
          <section className="details"><h2>{t.kurs.gutZuWissen}</h2><dl>{details.map(([icon, a, b]) => <div key={a}><dt><Icon n={icon} />{a}</dt><dd>{b}</dd></div>)}</dl></section>
        </div>
      </div>
      {verwandt.length > 0 && (
        <section className="breite aehnlich"><h2>{t.kurs.aehnlich}</h2>
          <KursListe kurse={verwandt.map((x) => x.kurs)} heute={d.heute} stand={d.stand} zusatz={(x) => { const km = verwandt.find((y) => y.kurs === x)?.km; return km !== null && km !== undefined && km >= 0.1 ? <>, {t.kurs.km(i.zahl1(km))}</> : null; }} />
        </section>
      )}
      {!k.voll && <div className="kursleiste"><a className="knopf gross" href={kursLink(k.id)} target="_blank" rel="noopener" onClick={() => setGeklickt(true)}>{t.kurs.anmelden}</a><button className="knopf gross hell" onClick={() => teile(k, i, d.stand)}><Icon n="share-network" />{t.teilen.senden}</button></div>}
    </article>
  );
}
