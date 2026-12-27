import qrcode from "qrcode-generator";
import { useMemo } from "react";
import { schoen, type Kurs } from "../lib/kurs";
import { useI18n } from "../i18n";
import { Plaetze } from "./Bausteine";

export function Qr({ text }: { text: string }) {
  const { n, pfad } = useMemo(() => {
    const q = qrcode(0, "M"); q.addData(text); q.make();
    const n = q.getModuleCount(); let pfad = "";
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) pfad += `M${x} ${y}h1v1h-1z`;
    return { n, pfad };
  }, [text]);
  return <svg viewBox={`-2 -2 ${n + 4} ${n + 4}`} className="qr" aria-hidden="true" shapeRendering="crispEdges"><path d={pfad} fill="#000" /></svg>;
}

/** Aushang mit Abreißstreifen. Nur im Druck sichtbar (siehe styles.css). */
export function Zettel({ k, stand, url, wannWo }: { k: Kurs; stand: string; url: string; wannWo: string[] }) {
  const { t, datumVoll } = useI18n(), kurz = url.replace(/^https?:\/\//, "");
  return (
    <div className="zettel" aria-hidden="true">
      <div className="zettel-oben">
        <p className="zettel-titel" lang="de">Fehlst du?</p>
        <p className="zettel-kurs" lang="de">{schoen(k.name)}</p>
        <Plaetze kurs={k} gross />
        <p className="zettel-lage">{t.zettel.dabei(k.angemeldet)} <strong>{t.zettel.fehlt(k.fehlt)}.</strong></p>
        <div className="zettel-fuss"><div>{wannWo.map((z) => <p key={z}>{z}</p>)}<p className="zettel-klein">{t.zettel.stand(datumVoll(stand))}<br />{t.zettel.hinweis}</p></div><Qr text={url} /></div>
      </div>
      <div className="streifen">{Array.from({ length: 9 }, (_, j) => <div key={j}><span><b lang="de">Fehlst du?</b> {k.name.length > 27 ? `${k.name.slice(0, 25).trimEnd()}…` : k.name}<br />{kurz}</span></div>)}</div>
    </div>
  );
}
