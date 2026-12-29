import { Link, useLocation } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { BETREIBER, PROJEKT } from "../config";
import { SPRACHEN, TEXTE, useI18n } from "../i18n";
import { mitUtm } from "../lib/adresse";
import { Icon, KopfVorrat, GitHub } from "./Bausteine";
import { LOGO } from "./logo";

/** Ein freier Platz, der sich freut. */
export const Marke = () => <svg className="marke-bild" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" /><path d="M12.500 23.500q7.500 8 15 0" /><circle cx="14.500" cy="16.500" r="2.300" /><circle cx="25.500" cy="16.500" r="2.300" /></svg>;

export function Rahmen({ children }: { children: ReactNode }) {
  const { t, lang, sprache } = useI18n(), ort = useLocation(), n = t.nav;
  const ohne = ort.pathname.replace(/^\/(en|es)(?=\/|$)/, "") || "/", aufKurs = ohne === "/" || ohne.startsWith("/kurs/");
  return (
    <>
      <a className="sprung" href="#inhalt">{n.inhalt}</a>
      <KopfVorrat />
      <header className="kopf">
        <div className="breite kopf-reihe">
          <div className="marke-reihe">
            <Link to="/{-$lang}" params={{ lang }} className="marke" aria-label={`Fehlst du? ${n.start}`}><Marke /><span lang="de">Fehlst du?</span></Link>
            <a className="marke-von" lang="en" href={mitUtm(BETREIBER.web, "header")}>by {BETREIBER.name}</a>
          </div>
          <nav aria-label={n.haupt} className="menue">
            <Link to="/{-$lang}" params={{ lang }} className={aufKurs ? "aktiv" : undefined} activeOptions={{ exact: true, includeSearch: false }}><Icon n="magnifying-glass" />{n.kurz[0]}</Link>
            <Link to="/{-$lang}/statistik" params={{ lang }} activeOptions={{ includeSearch: false }}><Icon n="chart-bar" />{n.kurz[1]}</Link>
            <Link to="/{-$lang}/methode" params={{ lang }}><Icon n="info" />{n.kurz[2]}</Link>
          </nav>
          <nav aria-label={n.sprachwahl} className="sprachen">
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
            <Link to="/{-$lang}/impressum" params={{ lang }}>{n.impressum}</Link>
            {PROJEKT.repo && <a className="mit-icon" href={PROJEKT.repo}><GitHub />{t.fuss.code}</a>}
          </p>
          <p className="fuss-von"><span>{t.fuss.von}</span><a href={mitUtm(BETREIBER.web, "footer")} aria-label={BETREIBER.name}><svg viewBox={LOGO.rahmen} aria-hidden="true">{LOGO.pfade.map((d) => <path key={d} d={d} />)}</svg></a></p>
        </div>
      </footer>
    </>
  );
}
