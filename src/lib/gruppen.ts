/** Acht große Themen für die Startseite, je mit Farbe und Symbol. Sie bündeln die feineren THEMEN. */
import type { Gross } from "../components/symbole.ts";
import type { Kurs } from "./kurs.ts";
import { THEMEN } from "./themen.ts";

/** `hell` und `kraft` gelten für Bilder und Druck; auf der Seite stehen dieselben Farben in styles.css (.g-…). */
export interface Gruppe { id: string; symbol: Gross; hell: string; kraft: string; themen: string[]; de: string; en: string; es: string }
export const GRUPPEN: Gruppe[] = [
  { id: "sprachen", symbol: "chats-circle", hell: "#c5e1ec", kraft: "#013a4b", themen: ["deutsch", "englisch", "spanisch", "italienisch", "franzoesisch", "sprachen"], de: "Sprachen", en: "Languages", es: "Idiomas" },
  { id: "bewegung", symbol: "person-simple-tai-chi", hell: "#83c6cf", kraft: "#410423", themen: ["entspannung", "fitness", "gesundheit"], de: "Bewegung", en: "Fitness", es: "En forma" },
  { id: "kochen", symbol: "cooking-pot", hell: "#edc78f", kraft: "#410423", themen: ["kochen"], de: "Kochen", en: "Cooking", es: "Cocina" },
  { id: "kreativ", symbol: "palette", hell: "#fab9db", kraft: "#7f0946", themen: ["malen", "keramik", "naehen", "handwerk", "foto"], de: "Kreativ", en: "Creative", es: "Creatividad" },
  { id: "buehne", symbol: "guitar", hell: "#7f0946", kraft: "#fab9db", themen: ["musik", "tanz", "theater"], de: "Musik und Tanz", en: "Music and dance", es: "Música y baile" },
  { id: "digital", symbol: "laptop", hell: "#013a4b", kraft: "#c5e1ec", themen: ["digital"], de: "Digital", en: "Digital", es: "Digital" },
  { id: "beruf", symbol: "briefcase", hell: "#d98f22", kraft: "#011d26", themen: ["beruf", "grundbildung"], de: "Beruf und Schule", en: "Work and school", es: "Trabajo y escuela" },
  { id: "wissen", symbol: "globe-hemisphere-west", hell: "#cec3bd", kraft: "#410423", themen: ["gesellschaft", "kultur", "schreiben"], de: "Wissen und Kultur", en: "Ideas and culture", es: "Saber y cultura" },
];
const SYMBOL: Record<string, Gross> = {
  entspannung: "flower-lotus", fitness: "hantel", gesundheit: "heartbeat", kochen: "cooking-pot", malen: "palette", keramik: "vase", naehen: "needle", handwerk: "hammer", foto: "camera", musik: "guitar", tanz: "disco-ball", theater: "mask-happy",
  digital: "laptop", beruf: "briefcase", grundbildung: "book-open-text", gesellschaft: "globe-hemisphere-west", kultur: "ticket", schreiben: "pen-nib", sprachen: "chats-circle",
};
export const themenVon = (g: Gruppe) => g.themen.map((id) => THEMEN.findIndex((t) => t.id === id));
const JE_THEMA = THEMEN.map((t) => GRUPPEN.find((g) => g.themen.includes(t.id))!);
export const gruppeVon = (thema: number) => JE_THEMA[thema];

/** Sprachkurse zeigen statt eines Symbols ein „Hallo“ in der Sprache, die man lernt. */
const GRUSS: [RegExp, string][] = [
  [/gebärden|\bdgs\b/i, ""], [/arabisch/i, "مرحبا"], [/chinesisch|mandarin|kantonesisch/i, "你好"], [/japanisch/i, "こんにちは"], [/koreanisch/i, "안녕"], [/türkisch/i, "Merhaba"], [/kurdisch|kurmanc/i, "Silav"], [/polnisch/i, "Cześć"], [/russisch/i, "Привет"], [/ukrainisch/i, "Привіт"],
  [/portugiesisch/i, "Olá"], [/griechisch/i, "Γεια"], [/schwedisch|dänisch/i, "Hej"], [/norwegisch/i, "Hei"], [/finnisch/i, "Moi"], [/isländisch/i, "Hæ"], [/niederländisch/i, "Hoi"], [/tschechisch/i, "Ahoj"], [/ungarisch/i, "Szia"], [/rumänisch/i, "Salut"], [/hebräisch|iwrit/i, "שלום"], [/persisch|farsi/i, "سلام"],
  [/spanisch/i, "Hola"], [/italienisch/i, "Ciao"], [/französisch/i, "Salut"], [/englisch/i, "Hello"], [/vietnamesisch/i, "Xin chào"], [/latein/i, "Salve"], [/irisch|gälisch/i, "Dia duit"], [/katalanisch/i, "Bon dia"], [/kroatisch|serbisch|bosnisch/i, "Zdravo"], [/bulgarisch/i, "Здравей"], [/esperanto/i, "Saluton"], [/thailändisch|\bthai\b/i, "สวัสดี"], [/hindi/i, "नमस्ते"], [/swahili|suaheli/i, "Jambo"], [/litauisch/i, "Labas"], [/lettisch/i, "Sveiki"], [/estnisch/i, "Tere"],
];
const FEST: Record<string, string> = { deutsch: "Hallo", englisch: "Hello", spanisch: "Hola", italienisch: "Ciao", franzoesisch: "Salut" };

export interface Motiv { gruppe: Gruppe; symbol: Gross; gruss: string }
/** Was auf der Kachel eines Kurses zu sehen ist. */
export function motiv(k: Pick<Kurs, "thema" | "name" | "tags">): Motiv {
  const id = THEMEN[k.thema].id, gruppe = gruppeVon(k.thema);
  if (FEST[id]) return { gruppe, symbol: "chats-circle", gruss: FEST[id] };
  if (id === "sprachen") {
    const treffer = GRUSS.find(([r]) => r.test(k.name)) ?? GRUSS.find(([r]) => r.test(k.tags.join(" ")));
    return { gruppe, symbol: treffer && !treffer[1] ? "hand-waving" : "translate", gruss: treffer?.[1] ?? "" };
  }
  return { gruppe, symbol: SYMBOL[id], gruss: "" };
}
