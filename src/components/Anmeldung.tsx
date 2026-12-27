import { useEffect, useRef, useState, type FormEvent, type InputHTMLAttributes } from "react";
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
    <div className="unterschrift">
      <p id="unterschrift-name"><strong>{x.unterschrift}</strong></p><p className="leise" id="unterschrift-hilfe">{x.unterschriftHilfe}</p>
      <canvas ref={ref} role="img" aria-labelledby="unterschrift-name" aria-describedby="unterschrift-hilfe" />
      {!leer && <button type="button" className="textknopf" onClick={loesche}>{x.loeschen}</button>}
    </div>
  );
}

const Feld = ({ name, titel, breit, ...rest }: { name: string; titel: string; breit?: boolean } & InputHTMLAttributes<HTMLInputElement>) => <label className={breit ? "feld breit" : "feld"}><span>{titel}</span><input name={name} maxLength={80} {...rest} /></label>;

/** Anmelden ohne Konto: Das offizielle Formular wird im Browser ausgefüllt und selbst per E-Mail verschickt. */
export function Anmeldung({ k, kontakt, eilig }: { k: Kurs; kontakt: Kontakt; eilig: boolean }) {
  const { t } = useI18n(), x = t.anmeldung, [mail] = kontakt, vhs = `Volkshochschule ${BEZIRKE[k.bezirk].name}`;
  const [offen, setOffen] = useState(false), [lage, setLage] = useState<"form" | "laeuft" | "fertig" | "fehler">("form"), [zahlung, setZahlung] = useState<Zahlung>("sepa"), [inhaber, setInhaber] = useState<string | null>(null), [namen, setNamen] = useState(["", ""]);
  const [datei, setDatei] = useState<File | null>(null), [absender, setAbsender] = useState(""), [kopiert, setKopiert] = useState(false), hole = useRef<() => Promise<Uint8Array | null>>(async () => null), kopf = useRef<HTMLHeadingElement>(null), iban = useRef<HTMLInputElement>(null);
  const kostet = k.preis > 0, teilbar = !!datei && typeof navigator.share === "function" && !!navigator.canShare?.({ files: [datei] });
  useEffect(() => { if (lage === "fertig" || lage === "fehler") kopf.current?.focus(); }, [lage]);

  const erstelle = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget), w = (n: string) => String(f.get(n) ?? ""), sepa = kostet && zahlung === "sepa";
    const a: Angaben = { vorname: w("vorname"), nachname: w("nachname"), strasse: w("strasse"), ort: w("ort"), mail: w("mail"), telefon: w("telefon"), jahr: w("jahr"), ermaessigung: f.has("ermaessigung"), zahlung: kostet ? zahlung : null, inhaber: w("inhaber"), iban: sepa ? w("iban") : "", bank: w("bank") };
    if (sepa && !ibanGueltig(a.iban)) { iban.current?.setCustomValidity(x.ibanFalsch); iban.current?.reportValidity(); return; }
    setLage("laeuft");
    try {
      const r = await fetch("/api/formular"); if (!r.ok) throw new Error(String(r.status));
      const preis = a.ermaessigung && k.ermaessigt !== null ? k.ermaessigt : k.preis;
      const pdf = await fuelleFormular(await r.arrayBuffer(), { nr: k.nr, titel: k.name, entgelt: preis.toFixed(2).replace(".", ",") }, a, await hole.current(), tagDe(new Date()), textBild);
      setDatei(new File([pdf as BlobPart], `Anmeldung_${k.nr.replace(/[^\w.-]+/g, "_")}.pdf`, { type: "application/pdf" })); setAbsender(`${a.vorname.trim()} ${a.nachname.trim()}`); setLage("fertig");
    } catch { setLage("fehler"); }
  };
  const kopiere = () => navigator.clipboard?.writeText(mail).then(() => { setKopiert(true); setTimeout(() => setKopiert(false), 4000); }, () => {});
  // Die E-Mail geht an ein Berliner Amt und ist deshalb immer auf Deutsch.
  const betreff = `Anmeldung zum Kurs ${k.nr}`, text = `Guten Tag,\n\nhiermit melde ich mich zum Kurs ${k.nr} „${k.name}“ (Beginn ${tagDe(new Date(k.beginn))}) an. Das ausgefüllte Anmeldeformular hängt an.\n\nBitte bestätigen Sie mir die Anmeldung.\n\nMit freundlichen Grüßen\n${absender}`;
  const schicke = () => { kopiere(); navigator.share({ files: [datei!], title: betreff, text }).catch(() => {}); };

  return (
    <section className="anmeldung" id="anmeldung">
      <h2 ref={kopf} tabIndex={-1}>{lage === "fertig" ? x.fertig : x.titel}</h2>
      {lage !== "fertig" && <p>{x.satz}</p>}
      <p className="sicher"><Icon n="device-mobile" /><span>{x.privat}</span></p>
      {eilig && lage !== "fertig" && <p className="hinweis">{x.eilig}</p>}
      {!offen && <p className="knopfreihe"><button type="button" className="knopf" onClick={() => setOffen(true)}><Icon n="pencil-simple" />{x.los}</button><a className="knopf hell" href={FORMULAR_URL} target="_blank" rel="noopener noreferrer"><Icon n="file-pdf" />{x.papier}</a></p>}

      {offen && (
        <form className="formular" onSubmit={erstelle} hidden={lage === "fertig"} autoComplete="on">
          <fieldset><legend>{x.person}</legend>
            <Feld name="vorname" titel={x.vorname} required autoComplete="given-name" onChange={(e) => setNamen([e.target.value, namen[1]])} /><Feld name="nachname" titel={x.nachname} required autoComplete="family-name" onChange={(e) => setNamen([namen[0], e.target.value])} />
            <Feld name="strasse" titel={x.strasse} required autoComplete="address-line1" /><Feld name="ort" titel={x.ort} required placeholder="10405 Berlin" />
            <Feld name="mail" titel={x.mail} type="email" required autoComplete="email" /><Feld name="telefon" titel={x.telefon} type="tel" required autoComplete="tel" />
            <Feld name="jahr" titel={x.jahr} inputMode="numeric" pattern="(19|20)[0-9]{2}" maxLength={4} autoComplete="bday-year" />
            {kostet && k.ermaessigt !== null && k.ermaessigt < k.preis && <label className="haken breit"><input type="checkbox" name="ermaessigung" />{x.ermaessigung}</label>}
          </fieldset>
          {kostet && <fieldset><legend>{x.zahlung}</legend>
            <div className="wege breit">{(["sepa", "ec", "kredit", "bar"] as const).map((z) => <label key={z} className="chip"><input type="radio" name="zahlung" checked={zahlung === z} onChange={() => setZahlung(z)} />{x[z]}</label>)}</div>
            {zahlung === "sepa" ? <>
              <Feld name="inhaber" titel={x.inhaber} required value={inhaber ?? namen.join(" ").trim()} onChange={(e) => setInhaber(e.target.value)} autoComplete="off" />
              <Feld name="bank" titel={x.bank} autoComplete="off" />
              <label className="feld breit"><span>{x.iban}</span><input ref={iban} name="iban" required maxLength={42} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="DE" onInput={(e) => e.currentTarget.setCustomValidity("")} /></label>
              <p className="leise breit">{x.mandat}</p>
            </> : <p className="leise breit">{x.vorOrt}</p>}
          </fieldset>}
          <Unterschrift melde={(f) => { hole.current = f; }} />
          <label className="haken"><input type="checkbox" required /><span>{x.zustimmung} <a href={AGB_URL} target="_blank" rel="noopener noreferrer">{x.agb}</a>.</span></label>
          <button className="knopf gross" type="submit" disabled={lage === "laeuft"}>{lage === "laeuft" ? x.laeuft : x.erstellen}</button>
        </form>
      )}

      {lage === "fehler" && <p role="alert" className="hinweis">{x.fehler} <a href={FORMULAR_URL} target="_blank" rel="noopener noreferrer">{x.original}</a>, <a href={`mailto:${mail}`}>{mail}</a></p>}
      {lage === "fertig" && datei && (
        <div className="abschicken">
          <p><strong>{x.abschicken(vhs)}</strong></p>
          {teilbar && <div className="weg"><button type="button" className="knopf gross" onClick={schicke}><Icon n="paper-plane-tilt" />{x.teilen}</button><p className="leise">{x.teilenHilfe}</p></div>}
          <div className="weg"><div className="knopfreihe"><button type="button" className={teilbar ? "knopf hell" : "knopf"} onClick={() => ladeHerunter(datei, datei.name)}><Icon n="file-pdf" />{x.laden}</button><a className={teilbar ? "knopf hell" : "knopf"} href={`mailto:${mail}?subject=${encodeURIComponent(betreff)}&body=${encodeURIComponent(text)}`}><Icon n="envelope-simple" />{x.mailOeffnen}</a></div><p className="leise">{x.mailHilfe}</p></div>
          <p className="adresse"><span>{mail}</span><button type="button" className="textknopf mit-icon" onClick={kopiere}><Icon n={kopiert ? "check" : "copy"} /><span role="status">{kopiert ? t.teilen.kopiert : x.adresse}</span></button></p>
          <p className="hinweis">{x.danach}</p>
          <button type="button" className="textknopf" onClick={() => setLage("form")}>{x.aendern}</button>
        </div>
      )}
    </section>
  );
}
