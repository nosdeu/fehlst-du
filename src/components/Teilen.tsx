import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BEZIRKE } from "../lib/bezirke";
import { ladeHerunter } from "../lib/daten";
import type { Motiv } from "../lib/gruppen";
import { mitMindestzahl, schoen, type Kurs } from "../lib/kurs";
import { useI18n, type I18n } from "../i18n";
import { Icon, ortKurz, wann, wannText } from "./Bausteine";
import { zeichneBild } from "./bild";
import { Zettel } from "./Zettel";

const adresse = () => location.origin + location.pathname;
const teiltext = (k: Kurs, i: I18n, stand: string) => i.t.teilen.text({ dabei: k.angemeldet, fehlt: mitMindestzahl(k) ? k.fehlt : 0, kurs: k.name, wann: `${wannText(k, i)}, ${ortKurz(k, i)}`, stand: i.datumKurz(stand) });

/** Öffnet das Teilen-Menü des Geräts, wenn möglich gleich mit dem Bild. Sonst geht es zum Abschnitt mit allen Wegen. */
export async function teile(k: Kurs, i: I18n, stand: string, bild?: Blob | null) {
  if (!navigator.share) return document.getElementById("teilen")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  const daten: ShareData = { title: k.name, text: teiltext(k, i, stand), url: adresse() }, files = bild ? [new File([bild], `fehlst-du-${k.id}.png`, { type: "image/png" })] : [];
  await navigator.share(files.length && navigator.canShare?.({ ...daten, files }) ? { ...daten, files } : daten).catch(() => {});
}

export function Teilen({ k, m, stand }: { k: Kurs; m: Motiv; stand: string }) {
  const i = useI18n(), { t } = i, x = t.teilen, ref = useRef<HTMLElement>(null);
  const [kopiert, setKopiert] = useState(false), [url, setUrl] = useState(""), [nativ, setNativ] = useState(false), [bild, setBild] = useState<{ blob: Blob; url: string } | null>(null);
  const text = teiltext(k, i, stand), [tag, zeit] = wann(k, i), zeilen = [`${tag}, ${zeit}`, k.online ? t.liste.online : [k.ort?.[0], BEZIRKE[k.bezirk].name].filter(Boolean).join(", ")];
  useEffect(() => { setUrl(adresse()); setNativ(typeof navigator.share === "function"); }, []);
  // Das Bild entsteht im Browser, sobald der Abschnitt in die Nähe kommt.
  useEffect(() => {
    let da = true, link = "";
    const o = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; o.disconnect();
      const fehlt = mitMindestzahl(k) ? k.fehlt : 0;
      zeichneBild({ m, frage: t.zettel.titel, titel: schoen(k.name), zeilen, dabei: t.lage.dabei(k.angemeldet), lage: fehlt ? t.lage.fehlt(fehlt) : t.lage.frei(k.frei), angemeldet: k.angemeldet, offen: Math.min(fehlt, 3), start: Number(k.id) || 0, du: t.lage.du, stand: t.stand.zeile(i.datum(stand), 0).replace(/ \(.*\)$/, ""), url: adresse().replace(/^https?:\/\//, "") })
        .then((blob) => { if (da) { link = URL.createObjectURL(blob); setBild({ blob, url: link }); } }, () => {});
    }, { rootMargin: "400px" });
    if (ref.current) o.observe(ref.current);
    return () => { da = false; o.disconnect(); if (link) URL.revokeObjectURL(link); };
  }, [k, i.sprache]);

  const kopiere = async () => { try { await navigator.clipboard.writeText(`${text}\n${url}`); setKopiert(true); setTimeout(() => setKopiert(false), 2500); } catch { prompt(x.kopieren, url); } };
  return (
    <section className="teilen" id="teilen" ref={ref}>
      <div className="teilen-bild">{bild ? <img src={bild.url} alt={x.bildAlt} width="1080" height="1350" /> : <span />}</div>
      <div className="teilen-wege">
        <h2>{x.titel}</h2><p>{x.satz}</p>
        <div className="knopfreihe haupt">
          <a className={nativ ? "knopf hell" : "knopf"} href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`} target="_blank" rel="noopener noreferrer"><Icon n="whatsapp-logo" />WhatsApp</a>
          {nativ && <button className="knopf" onClick={() => teile(k, i, stand, bild?.blob)}><Icon n="share-network" />{x.senden}</button>}
        </div>
        <ul className="teilen-liste">
          <li><button onClick={kopiere}><Icon n={kopiert ? "check" : "link"} /><span role="status">{kopiert ? x.kopiert : x.kopieren}</span></button></li>
          <li><a href={`mailto:?subject=${encodeURIComponent(x.betreff(k.name))}&body=${encodeURIComponent(`${text}\n\n${url}`)}`}><Icon n="envelope-simple" />{x.mail}</a></li>
          <li><button disabled={!bild} onClick={() => bild && ladeHerunter(bild.blob, `fehlst-du-${k.id}.png`)}><Icon n="image-square" />{x.bild}</button></li>
          <li><button onClick={() => print()}><Icon n="printer" />{x.zettel}</button></li>
        </ul>
      </div>
      {url && createPortal(<Zettel k={k} m={m} stand={stand} url={url} zeilen={zeilen} />, document.body)}
    </section>
  );
}
