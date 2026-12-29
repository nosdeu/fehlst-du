import { createFileRoute } from "@tanstack/react-router";
import { PROJEKT } from "../config";
import { seitentitel, useI18n } from "../i18n";

export const Route = createFileRoute("/{-$lang}/methode")({ staticData: { sitemap: true }, head: ({ params }) => seitentitel(params.lang, "methode"), component: Methode });

function Methode() {
  const { t, datumVoll } = useI18n(), m = t.methode;
  const quellen: [string, string, string, string, string, string][] = [
    ["Kurse der Berliner Volkshochschulen", "https://daten.berlin.de/datensaetze/kurse", "Servicezentrum der Berliner Volkshochschulen", "CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/deed.de", m.q1],
    ["Suche nach anerkannten Veranstaltungen (Bildungszeit)", "https://daten.berlin.de/datensaetze/simple_search_wwwberlindesenarbeitweiterbildungbildungszeitsuche", "Senatsverwaltung für Arbeit, Soziales, Gleichstellung, Integration, Vielfalt und Antidiskriminierung", "CC0", "https://creativecommons.org/publicdomain/zero/1.0/deed.de", m.q2],
    ["Einwohnerdichte 2025 (Umweltatlas)", "https://daten.berlin.de/datensaetze/einwohnerdichte-2025-umweltatlas-wfs-b2654f6b", "Amt für Statistik Berlin-Brandenburg", "CC BY 3.0 DE", "https://creativecommons.org/licenses/by/3.0/de/", m.q3],
  ];
  return (
    <div className="breite textseite">
      <h1>{m.titel}</h1><p className="lesen">{m.satz}</p>
      <h2>{m.quellen}</h2>
      <div className="tabelle-rollen" tabIndex={0} role="region" aria-label={m.quellen}><table><thead><tr><th scope="col">{m.name}</th><th scope="col">{m.geber}</th><th scope="col">{m.lizenz}</th><th scope="col">{m.wofuer}</th></tr></thead>
        <tbody>{quellen.map(([n, u, g, l, lu, w]) => <tr key={n}><th scope="row" lang="de"><a href={u}>{n}</a></th><td lang="de">{g}</td><td><a href={lu}>{l}</a></td><td>{w}</td></tr>)}</tbody></table></div>
      {m.abschnitte.map(([titel, absaetze]) => <section key={titel}><h2>{titel}</h2>{absaetze.map((a) => <p key={a}>{a}</p>)}</section>)}
      <section><h2>{m.frische}</h2><p>{m.frischeSatz}</p>
        <table className="schmal"><thead><tr><th scope="col">{m.geprueft}</th><th scope="col">{m.alter}</th></tr></thead><tbody>{m.frischeWerte.map(([d, a]) => <tr key={d}><th scope="row">{datumVoll(d)}</th><td>{a}</td></tr>)}</tbody></table></section>
      <section><h2>{m.nutzen}</h2><p>{m.nutzenSatz}</p>
        <ul>{m.dateien.map(([n, x]) => <li key={n}><a href={`/api/daten/${n}`}>{n}</a>: {x}</li>)}</ul>{PROJEKT.repo && <p><a href={PROJEKT.repo}>{t.fuss.code}</a></p>}</section>
    </div>
  );
}
