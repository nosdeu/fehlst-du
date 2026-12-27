import { useEffect, useRef, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from "react";
import { AGB_URL, FORMULAR_URL } from "../config";
import { BEZIRKE } from "../lib/bezirke";
import { ladeHerunter } from "../lib/daten";
import { fuelleFormular, ibanGueltig, type Angaben, type Zahlung } from "../lib/formular";
import type { Kontakt, Kurs } from "../lib/kurs";
import { useI18n } from "../i18n";
import { Icon } from "./Bausteine";

const alsBytes = (c: HTMLCanvasElement) => new Promise<Uint8Array>((f, r) => c.toBlob((b) => (b ? b.arrayBuffer().then((x) => f(new Uint8Array(x)), r) : r(new Error("Bild"))), "image/png"));
/** Text als kleines Bild, für Schriftzeichen, die der PDF-Schrift fehlen. */
async function textBild(text: string, hoehe: number) {
  const c = document.createElement("canvas"), x = c.getContext("2d")!, s = 4, schrift = `${hoehe * s}px Helvetica, Arial, sans-serif`;
  x.font = schrift; c.width = Math.ceil(x.measureText(text).width) + 8; c.height = 14 * s;
  x.font = schrift; x.fillText(text, 2, 11 * s);
  return { png: await alsBytes(c), breite: c.width / s };
}

const tagDe = (d: Date) => new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Berlin" }).format(d);

/** Feld für die Unterschrift. Gibt den beschriebenen Ausschnitt als Bild zurück oder null, wenn es leer ist. */
function Unterschrift({ melde }: { melde: (hole: () => Promise<Uint8Array | null>) => void }) {
  const { t } = useI18n(), x = t.anmeldung, ref = useRef<HTMLCanvasElement>(null), rand = useRef<[number, number, number, number] | null>(null), [leer, setLeer] = useState(true);
  useEffect(() => {
    const c = ref.current!, s = Math.max(2, devicePixelRatio), passe = () => { const r = c.getBoundingClientRect(); if (!r.width || (c.width === Math.round(r.width * s) && c.height === Math.round(r.height * s))) return; c.width = Math.round(r.width * s); c.height = Math.round(r.height * s); rand.current = null; setLeer(true); };
    passe(); const o = new ResizeObserver(passe); o.observe(c);
    let vorher: [number, number] | null = null;
    const ort = (e: PointerEvent): [number, number] => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * (c.width / r.width), (e.clientY - r.top) * (c.height / r.height)]; };
    const strich = (e: PointerEvent) => {
      if (!vorher) return; const g = c.getContext("2d")!, p = ort(e), b = rand.current;
      g.lineWidth = 2.200 * s; g.lineCap = "round"; g.strokeStyle = "#0b1f6b"; g.beginPath(); g.moveTo(...vorher); g.lineTo(p[0], p[1] + 0.01); g.stroke();
      rand.current = b ? [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])] : [Math.min(vorher[0], p[0]), Math.min(vorher[1], p[1]), Math.max(vorher[0], p[0]), Math.max(vorher[1], p[1])];
      vorher = p; setLeer(false);
    };
    const an = (e: PointerEvent) => { if (e.button) return; e.preventDefault(); c.setPointerCapture(e.pointerId); vorher = ort(e); strich(e); }, aus = () => { vorher = null; };
    c.addEventListener("pointerdown", an); c.addEventListener("pointermove", strich); c.addEventListener("pointerup", aus); c.addEventListener("pointercancel", aus);
    melde(async () => {
      const b = rand.current; if (!b) return null;
      const p = 3 * s, [l, o2, r, u] = [b[0] - p, b[1] - p, b[2] + p, b[3] + p], z = document.createElement("canvas");
      z.width = Math.ceil(r - l); z.height = Math.ceil(u - o2); z.getContext("2d")!.drawImage(c, -l, -o2); return alsBytes(z);
    });
    return () => o.disconnect();
  }, []);
  const loesche = () => { const c = ref.current!; c.getContext("2d")!.clearRect(0, 0, c.width, c.height); rand.current = null; setLeer(true); };
  return (
    <div className="unterschrift breit">
      <canvas ref={ref} role="img" aria-label={x.unterschrift} aria-describedby="unterschrift-hilfe" />
      <p className="leise" id="unterschrift-hilfe">{x.unterschriftHilfe}</p>
      {!leer && <button type="button" className="textknopf" onClick={loesche}>{x.loeschen}</button>}
    </div>
  );
}

const Feld = ({ name, titel, breit, ...rest }: { name: string; titel: string; breit?: boolean } & InputHTMLAttributes<HTMLInputElement>) => <label className={breit ? "feld breit" : "feld"}><span>{titel}</span><input name={name} maxLength={80} {...rest} /></label>;

type Schritt = "person" | "adresse" | "zahlung" | "unterschrift";

/** Dabei sein ohne Konto: Aus ein paar kurzen Schritten entsteht im Browser das offizielle Formular, das man selbst per E-Mail verschickt. */
export function Anmeldung({ k, kontakt, eilig }: { k: Kurs; kontakt: Kontakt; eilig: boolean }) {
  const { t, euro } = useI18n(), x = t.anmeldung, [mail] = kontakt, vhs = `Volkshochschule ${BEZIRKE[k.bezirk].name}`;
  const schritte: Schritt[] = ["person", "adresse", ...(k.preis > 0 ? ["zahlung" as const] : []), "unterschrift"];
  const [nr, setNr] = useState(-1), [lage, setLage] = useState<"form" | "laeuft" | "fertig" | "fehler">("form"), [zahlung, setZahlung] = useState<Zahlung>("sepa"), [ermaessigt, setErmaessigt] = useState(false);
  const [datei, setDatei] = useState<File | null>(null), [kopiert, setKopiert] = useState(false), werte = useRef<Record<string, string>>({}), hole = useRef<() => Promise<Uint8Array | null>>(async () => null), titel = useRef<HTMLHeadingElement>(null), iban = useRef<HTMLInputElement>(null);
  const jetzt = schritte[nr], letzter = nr === schritte.length - 1, preis = ermaessigt && k.ermaessigt !== null ? k.ermaessigt : k.preis;
  // Nach jedem Schritt die neue Überschrift ansagen und in den Blick holen
  useEffect(() => { if (nr < 0) return; const h = titel.current; h?.focus({ preventScroll: true }); h?.closest("section")?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [nr, lage === "fertig" || lage === "fehler"]);

  const weiter = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Nur der sichtbare Schritt ist aktiv, deshalb prüft der Browser genau seine Felder.
    for (const [n, w] of new FormData(e.currentTarget)) werte.current[n] = String(w);
    const w = werte.current;
    if (jetzt === "zahlung" && zahlung === "sepa" && !ibanGueltig(w.iban)) { iban.current?.setCustomValidity(x.ibanFalsch); iban.current?.reportValidity(); return; }
    if (!letzter) return setNr(nr + 1);
    const sepa = k.preis > 0 && zahlung === "sepa";
    const a: Angaben = { vorname: w.vorname, nachname: w.nachname, strasse: w.strasse, ort: `${w.plz} ${w.ort}`, mail: w.mail, telefon: w.telefon, ermaessigung: ermaessigt, zahlung: k.preis > 0 ? zahlung : null, iban: sepa ? w.iban : "" };
    setLage("laeuft");
    try {
      const r = await fetch("/api/formular"); if (!r.ok) throw new Error(String(r.status));
      const pdf = await fuelleFormular(await r.arrayBuffer(), { nr: k.nr, titel: k.name, entgelt: preis.toFixed(2).replace(".", ",") }, a, await hole.current(), tagDe(new Date()), textBild);
      setDatei(new File([pdf as BlobPart], `Anmeldung_${k.nr.replace(/[^\w.-]+/g, "_")}.pdf`, { type: "application/pdf" })); setLage("fertig");
    } catch { setLage("fehler"); }
  };
  const kopiere = () => navigator.clipboard?.writeText(mail).then(() => { setKopiert(true); setTimeout(() => setKopiert(false), 4000); }, () => {});
  // Die E-Mail geht an ein Berliner Amt und ist deshalb immer auf Deutsch.
  const betreff = `Anmeldung zum Kurs ${k.nr}`, text = `Guten Tag,\n\nhiermit melde ich mich zum Kurs ${k.nr} „${k.name}“ (Beginn ${tagDe(new Date(k.beginn))}) an. Das ausgefüllte Anmeldeformular hängt an.\n\nBitte bestätigen Sie mir die Anmeldung.\n\nMit freundlichen Grüßen\n${(werte.current.vorname ?? "").trim()} ${(werte.current.nachname ?? "").trim()}`;
  // Am Handy geht das PDF über das Teilen-Menü direkt in die Mail-App, am Rechner öffnet sich die E-Mail und das PDF wird gespeichert.
  const handy = !!datei && matchMedia("(pointer: coarse)").matches && typeof navigator.share === "function" && !!navigator.canShare?.({ files: [datei] });
  const schicke = () => { kopiere(); navigator.share({ files: [datei!], title: betreff, text }).catch(() => {}); };
  const feldsatz = (s: Schritt, name: string, inhalt: ReactNode) => <fieldset disabled={s !== jetzt} hidden={s !== jetzt}><legend><h2 ref={s === jetzt && lage !== "fertig" && lage !== "fehler" ? titel : undefined} tabIndex={-1}>{name}</h2></legend>{inhalt}</fieldset>;

  return (
    <section className="anmeldung" id="anmeldung">
      {nr < 0 && <>
        <h2>{x.titel}</h2><p>{x.satz}</p>
        {eilig && <p className="hinweis">{x.eilig}</p>}
        <p className="knopfreihe"><button type="button" className="knopf" onClick={() => setNr(0)}>{x.los}</button></p>
        <p className="leise">{x.privat} <a href={FORMULAR_URL} target="_blank" rel="noopener noreferrer">{x.papier}</a></p>
      </>}

      {nr >= 0 && (
        <form className="formular" onSubmit={weiter} hidden={lage === "fertig" || lage === "fehler"} autoComplete="on">
          <div className="fortschritt"><p>{x.schritt(nr + 1, schritte.length)}</p><span aria-hidden="true">{schritte.map((s, j) => <i key={s} className={j <= nr ? "da" : ""} />)}</span></div>
          {feldsatz("person", x.person, <>
            <Feld name="vorname" titel={x.vorname} required autoComplete="given-name" /><Feld name="nachname" titel={x.nachname} required autoComplete="family-name" />
            <Feld name="mail" titel={x.mail} type="email" required autoComplete="email" /><Feld name="telefon" titel={x.telefon} type="tel" required autoComplete="tel" />
          </>)}
          {feldsatz("adresse", x.adresse, <>
            <Feld name="strasse" titel={x.strasse} breit required autoComplete="address-line1" />
            <div className="plz-ort breit"><Feld name="plz" titel={x.plz} required inputMode="numeric" pattern="[0-9]{5}" maxLength={5} autoComplete="postal-code" /><Feld name="ort" titel={x.ort} required defaultValue="Berlin" autoComplete="address-level2" /></div>
          </>)}
          {k.preis > 0 && feldsatz("zahlung", x.zahlung(euro(preis)), <>
            {k.ermaessigt !== null && k.ermaessigt < k.preis && <label className="haken breit"><input type="checkbox" checked={ermaessigt} onChange={(e) => setErmaessigt(e.target.checked)} /><span>{x.ermaessigung(euro(k.ermaessigt))}</span></label>}
            <div className="wege breit">{(["sepa", "ec", "kredit", "bar"] as const).map((z) => <label key={z} className="chip"><input type="radio" name="zahlung" checked={zahlung === z} onChange={() => setZahlung(z)} />{x[z]}</label>)}</div>
            {zahlung === "sepa" ? <label className="feld breit"><span>{x.iban}</span><input ref={iban} name="iban" required maxLength={42} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="DE" aria-describedby="iban-hilfe" onInput={(e) => e.currentTarget.setCustomValidity("")} /></label> : null}
            <p className="leise breit" id="iban-hilfe">{zahlung === "sepa" ? x.mandat : x.vorOrt}</p>
          </>)}
          {feldsatz("unterschrift", x.unterschrift, <>
            <Unterschrift melde={(f) => { hole.current = f; }} />
            <label className="haken breit"><input type="checkbox" required /><span>{x.zustimmung} <a href={AGB_URL} target="_blank" rel="noopener noreferrer">{x.agb}</a> {x.und} <a href={FORMULAR_URL} target="_blank" rel="noopener noreferrer">{x.formText}</a>.</span></label>
          </>)}
          <div className="schrittknoepfe">{nr > 0 && <button type="button" className="knopf hell" onClick={() => setNr(nr - 1)}>{x.zurueck}</button>}<button className="knopf" type="submit" disabled={lage === "laeuft"}>{lage === "laeuft" ? x.laeuft : letzter ? x.erstellen : x.weiter}</button></div>
          {!nr && <p className="leise">{x.privat}</p>}
        </form>
      )}

      {lage === "fehler" && <><p role="alert">{x.fehler} <a href={FORMULAR_URL} target="_blank" rel="noopener noreferrer">{x.original}</a>, <a href={`mailto:${mail}`}>{mail}</a></p><button type="button" className="knopf hell" onClick={() => setLage("form")}>{x.zurueck}</button></>}
      {lage === "fertig" && datei && <>
        <h2 ref={titel} tabIndex={-1}>{x.fertig}</h2><p>{x.abschicken(vhs)}</p>
        {handy ? <button type="button" className="knopf gross" onClick={schicke}><Icon n="paper-plane-tilt" />{x.schicken}</button>
          : <a className="knopf gross" href={`mailto:${mail}?subject=${encodeURIComponent(betreff)}&body=${encodeURIComponent(text)}`} onClick={() => ladeHerunter(datei, datei.name)}><Icon n="paper-plane-tilt" />{x.schicken}</a>}
        <p>{handy ? x.teilenHilfe : x.mailHilfe}</p>
        <p className="adresse"><span>{mail}</span></p>
        <p className="nebenwege"><button type="button" className="textknopf" onClick={kopiere}><span role="status">{kopiert ? t.teilen.kopiert : x.adresseKopieren}</span></button><button type="button" className="textknopf" onClick={() => ladeHerunter(datei, datei.name)}>{x.laden}</button><button type="button" className="textknopf" onClick={() => { setLage("form"); setNr(0); }}>{x.aendern}</button></p>
        <p className="hinweis">{x.danach}</p>
      </>}
    </section>
  );
}
