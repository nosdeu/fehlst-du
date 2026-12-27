import qrcode from "qrcode-generator";
import { useMemo } from "react";
import type { Motiv } from "../lib/gruppen";
import { mitMindestzahl, schoen, type Kurs } from "../lib/kurs";
import { useI18n } from "../i18n";
import { Kachel, Ziel } from "./Bausteine";
import { Marke } from "./Rahmen";
import { motto } from "./worte";

export function Qr({ text }: { text: string }) {
  const { n, pfad } = useMemo(() => {
    const q = qrcode(0, "M"); q.addData(text); q.make();
    const n = q.getModuleCount(); let pfad = "";
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) pfad += `M${x} ${y}h1v1h-1z`;
    return { n, pfad };
  }, [text]);
  return <svg viewBox={`-2 -2 ${n + 4} ${n + 4}`} className="qr" aria-hidden="true" shapeRendering="crispEdges"><path d={pfad} fill="#000" /></svg>;
}

/** Aushang in A4. Nur im Druck sichtbar (siehe styles.css). */
export function Zettel({ k, m, stand, url, zeilen }: { k: Kurs; m: Motiv; stand: string; url: string; zeilen: string[] }) {
  const i = useI18n(), { t, datumVoll } = i, min = mitMindestzahl(k);
  return (
    <div className={`zettel g-${m.gruppe.id}`} aria-hidden="true">
      <div className="zettel-oben"><Kachel m={m} gross /><p className="zettel-frage">{t.zettel.titel}</p><p className="zettel-kurs" lang="de">{schoen(k.name)}</p>{zeilen.map((z) => <p key={z} className="zettel-zeile">{z}</p>)}</div>
      <div className="zettel-mitte">{min && <Ziel k={k} gross />}<p><strong>{motto(k, i)}</strong> {min && k.fehlt ? t.lage.von(k.angemeldet, k.min) : t.lage.frei(k.frei)}</p></div>
      <div className="zettel-fuss"><Qr text={url} /><div><p className="zettel-scan">{t.zettel.scan}</p><p className="zettel-klein">{t.zettel.stand(datumVoll(stand))}<br />{t.zettel.hinweis}</p><p className="zettel-marke"><Marke />Fehlst du?</p></div></div>
    </div>
  );
}
