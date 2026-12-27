import { useLocation } from "@tanstack/react-router";
import { TEXTE, spracheAus } from "../i18n";

export function NichtGefunden() {
  const s = spracheAus(useLocation().pathname.split("/")[1]), t = TEXTE[s].fehler404;
  return <main className="breite leerseite"><h1>{t.titel}</h1><p>{t.satz}</p><p><a className="knopf" href={s === "de" ? "/" : `/${s}`}>{t.zurueck}</a></p></main>;
}
