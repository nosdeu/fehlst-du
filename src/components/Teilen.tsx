import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { BEZIRKE } from "../lib/bezirke";
import { ladeHerunter } from "../lib/daten";
import { schoen, type Kurs } from "../lib/kurs";
import { useI18n } from "../i18n";
import { zeitText } from "./Bausteine";
import { zeichneBild } from "./bild";
import { Zettel } from "./Zettel";

export function Teilen({ k, stand, tage }: { k: Kurs; stand: string; tage: number }) {
  const i = useI18n(), { t } = i, x = t.teilen;
  const [wir, setWir] = useState(false), [kopiert, setKopiert] = useState(false), [url, setUrl] = useState(""), [nativ, setNativ] = useState(false);
  useEffect(() => { setUrl(location.origin + location.pathname); setNativ(typeof navigator.share === "function"); }, []);
  const kannWir = k.angemeldet > 0, text = x.text({ wir: wir && kannWir, dabei: k.angemeldet, fehlt: k.fehlt, kurs: schoen(k.name), tage, stand: i.datumKurz(stand) });
  const wannWo = [`${zeitText(k, i)}, ${t.kurs.ab} ${i.datum(k.beginn)}`, k.online ? t.liste.online : [k.ort?.[0], BEZIRKE[k.bezirk].name].filter(Boolean).join(", ")];

  const kopiere = async () => {
    try { await navigator.clipboard.writeText(`${text}\n${url}`); setKopiert(true); setTimeout(() => setKopiert(false), 2500); }
    catch { const f = document.getElementById("teiltext"); if (f) getSelection()?.selectAllChildren(f); }
  };
  const bild = async () => ladeHerunter(await zeichneBild({ titel: schoen(k.name), dabei: t.zettel.dabei(k.angemeldet), fehlt: t.zettel.fehlt(k.fehlt), da: k.angemeldet, min: k.min, zeilen: wannWo, stand: t.stand.zeile(i.datumVoll(stand), 0).replace(/ \(.*\)$/, ""), url: url.replace(/^https?:\/\//, "") }), `fehlst-du-${k.id}.png`);

  return (
    <section className="teilen">
      <h2>{x.titel}</h2>
      <p>{x.satz}</p>
      {kannWir && <div className="umschalter" role="radiogroup" aria-label={x.rolle}>
        <label><input type="radio" name="rolle" checked={!wir} onChange={() => setWir(false)} /><span>{x.tipp}</span></label>
        <label><input type="radio" name="rolle" checked={wir} onChange={() => setWir(true)} /><span>{x.angemeldet}</span></label>
      </div>}
      <blockquote id="teiltext" aria-label={x.vorschau}>{text} <span className="url">{url}</span></blockquote>
      <div className="knopfreihe">
        {nativ && <button className="knopf" onClick={() => navigator.share({ title: "Fehlst du?", text, url }).catch(() => {})}>{x.senden}</button>}
        <a className="knopf hell" href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
        <a className="knopf hell" href={`mailto:?subject=${encodeURIComponent(x.betreff(k.name))}&body=${encodeURIComponent(`${text}\n\n${url}`)}`}>{x.mail}</a>
        <button className="knopf hell" onClick={kopiere}><span role="status">{kopiert ? x.kopiert : x.kopieren}</span></button>
        <button className="knopf hell" onClick={bild}>{x.bild}</button>
      </div>
      <p className="zettel-zeile"><button className="knopf hell" onClick={() => print()}>{x.zettel}</button> <span className="leise">{x.zettelSatz}</span></p>
      {url && createPortal(<Zettel k={k} stand={stand} url={url} wannWo={wannWo} />, document.body)}
    </section>
  );
}
