import { Link, useLocation } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { BETREIBER, PROJEKT } from "../config";
import { SPRACHEN, TEXTE, useI18n } from "../i18n";

export const Marke = () => (
  <svg className="marke-punkte" viewBox="0 0 62 14" aria-hidden="true">
    <circle cx="7" cy="7" r="5.5" /><circle cx="23" cy="7" r="5.5" /><circle cx="39" cy="7" r="5.5" />
    <circle cx="55" cy="7" r="5" className="offen" />
  </svg>
);

export function Rahmen({ children }: { children: ReactNode }) {
  const { t, lang, sprache } = useI18n(), ort = useLocation();
  const ohne = ort.pathname.replace(/^\/(en|es)(?=\/|$)/, "") || "/";
  return (
    <>
      <a className="sprung" href="#inhalt">{t.nav.inhalt}</a>
      <header className="kopf">
        <div className="breite kopf-reihe">
          <Link to="/{-$lang}" params={{ lang }} className="marke" aria-label={`Fehlst du? ${t.nav.start}`}><Marke />Fehlst du?</Link>
          <nav aria-label={t.nav.haupt} className="menue">
            <Link to="/{-$lang}" params={{ lang }} activeOptions={{ exact: true, includeSearch: false }}>{t.nav.start}</Link>
            <Link to="/{-$lang}/statistik" params={{ lang }}>{t.nav.statistik}</Link>
            <Link to="/{-$lang}/methode" params={{ lang }}>{t.nav.methode}</Link>
          </nav>
          <nav aria-label={t.nav.sprachwahl} className="sprachen">
            {SPRACHEN.map((s) => (
              <a key={s} href={`${s === "de" ? "" : `/${s}`}${s !== "de" && ohne === "/" ? "" : ohne}${ort.searchStr}`} hrefLang={s} lang={s} aria-current={s === sprache ? "true" : undefined}>{s.toUpperCase()}<span className="nur-vorlesen"> {TEXTE[s].sprache}</span></a>
            ))}
          </nav>
        </div>
      </header>
      <main id="inhalt" tabIndex={-1}>{children}</main>
      <footer className="fuss">
        <div className="breite fuss-reihe">
          <p>{t.fuss.unabhaengig}</p>
          <p>{t.fuss.quelle} (<a href="https://daten.berlin.de/datensaetze/kurse">daten.berlin.de</a>, <a href="https://creativecommons.org/licenses/by/4.0/deed.de">CC BY 4.0</a>)</p>
          <p className="fuss-links">
            <Link to="/{-$lang}/impressum" params={{ lang }}>{t.nav.impressum}</Link>
            {PROJEKT.repo && <a href={PROJEKT.repo}>{t.fuss.code}</a>}
            <span>{t.fuss.von} <a href={BETREIBER.web}>{BETREIBER.name}</a></span>
          </p>
        </div>
      </footer>
    </>
  );
}
