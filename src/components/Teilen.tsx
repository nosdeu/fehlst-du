import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BEZIRKE } from "../lib/bezirke";
import { ladeHerunter } from "../lib/daten";
import type { Motiv } from "../lib/gruppen";
import { berlinTag, mitMindestzahl, schoen, tageBisEntscheidung, type Kurs } from "../lib/kurs";
import { useI18n, type I18n } from "../i18n";
import { Icon } from "./Bausteine";
import { zeichneBild, type BildAngaben, type Format } from "./bild";
import { entscheidung, gibWeiter, kursAdresse, motto, teiltext, wann } from "./worte";
import { Zettel } from "./Zettel";

/** Öffnet das Teilen-Menü des Geräts, wenn möglich gleich mit dem Bild. Sonst geht es zum Abschnitt mit allen Wegen. */
export async function teile(k: Kurs, i: I18n, stand: string, bild?: Blob | null) {
  if (typeof navigator.share !== "function") return document.getElementById("teilen")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  await gibWeiter({ titel: k.name, text: teiltext(k, i, stand), url: kursAdresse(k, i), bild, datei: `fehlst-du-${k.id}.png` });
}

export function Teilen({ k, m, stand }: { k: Kurs; m: Motiv; stand: string }) {
  const i = useI18n(), { t } = i, x = t.teilen, ref = useRef<HTMLElement>(null);
  const [kopiert, setKopiert] = useState(false), [url, setUrl] = useState(""), [nativ, setNativ] = useState(false), [bild, setBild] = useState<{ blob: Blob; url: string } | null>(null);
  const text = teiltext(k, i, stand), [tag, zeit] = wann(k, i), min = mitMindestzahl(k), zeilen = [[tag, zeit].filter(Boolean).join(", "), k.online ? t.liste.online : [k.ort?.[0], BEZIRKE[k.bezirk].name].filter(Boolean).join(", ")];
  const angaben = (): BildAngaben => ({
    m, frage: t.zettel.titel, titel: schoen(k.name), zeilen, motto: motto(k, i), ziel: min ? { da: Math.min(k.angemeldet, k.min), von: k.min } : null, zielText: min && k.fehlt ? t.lage.von(k.angemeldet, k.min) : t.lage.frei(k.frei),
    frist: min && k.fehlt && tageBisEntscheidung(k, berlinTag(new Date())) > 0 ? x.entscheidung(i.datum(entscheidung(k))) : "", stand: t.stand.zeile(i.datum(stand), 0).replace(/ \(.*\)$/, ""), url: kursAdresse(k, i).replace(/^https?:\/\//, ""),
  });
  useEffect(() => { setUrl(kursAdresse(k, i)); setNativ(typeof navigator.share === "function"); }, [k, i.sprache]);
  // Das Bild entsteht im Browser, sobald der Abschnitt in die Nähe kommt.
  useEffect(() => {
    let da = true, link = "";
    const o = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; o.disconnect();
      zeichneBild(angaben()).then((blob) => { if (da) { link = URL.createObjectURL(blob); setBild({ blob, url: link }); } }, () => {});
    }, { rootMargin: "400px" });
    if (ref.current) o.observe(ref.current);
    return () => { da = false; o.disconnect(); if (link) URL.revokeObjectURL(link); };
  }, [k, i.sprache]);

  const kopiere = async () => { try { await navigator.clipboard.writeText(`${text}\n${url}`); setKopiert(true); setTimeout(() => setKopiert(false), 2500); } catch { prompt(x.kopieren, url); } };
  const story = async () => {
    const f: Format = "story", blob = await zeichneBild(angaben(), f).catch(() => null); if (!blob) return;
    const datei = new File([blob], `fehlst-du-${k.id}-story.png`, { type: "image/png" });
    if (nativ && navigator.canShare?.({ files: [datei] }) && matchMedia("(pointer: coarse)").matches) await navigator.share({ files: [datei] }).catch(() => {}); else ladeHerunter(blob, datei.name);
  };
  return (
    <section className="teilen" id="teilen" ref={ref}>
      <div className={`teilen-bild g-${m.gruppe.id}`}>{bild ? <img src={bild.url} alt={x.bildAlt} width="1080" height="1350" /> : <span />}</div>
      <div className="teilen-wege">
        <h2>{x.titel}</h2><p>{x.satz}</p>
        <div className="knopfreihe haupt">
          <a className={nativ ? "knopf hell" : "knopf"} href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`} target="_blank" rel="noopener noreferrer"><Icon n="whatsapp-logo" />WhatsApp</a>
          {nativ && <button className="knopf" onClick={() => teile(k, i, stand, bild?.blob)}><Icon n="share-network" />{x.senden}</button>}
        </div>
        <ul className="teilen-liste">
          <li><button onClick={story}><Icon n="device-mobile" />{x.story}</button></li>
          <li><button disabled={!bild} onClick={() => bild && ladeHerunter(bild.blob, `fehlst-du-${k.id}.png`)}><Icon n="image-square" />{x.bild}</button></li>
          <li><button onClick={kopiere}><Icon n={kopiert ? "check" : "link"} /><span role="status">{kopiert ? x.kopiert : x.kopieren}</span></button></li>
          <li><a href={`mailto:?subject=${encodeURIComponent(x.betreff(k.name))}&body=${encodeURIComponent(`${text}\n\n${url}`)}`}><Icon n="envelope-simple" />{x.mail}</a></li>
          <li><button onClick={() => print()}><Icon n="printer" />{x.zettel}</button></li>
        </ul>
      </div>
      {url && createPortal(<Zettel k={k} m={m} stand={stand} url={url} zeilen={zeilen} />, document.body)}
    </section>
  );
}
