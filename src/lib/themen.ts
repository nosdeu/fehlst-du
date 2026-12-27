/**
 * Themen: fasst die Statistikkategorien des Deutschen Volkshochschul-Verbands (DVV, Version 2.0)
 * zu alltagstauglichen Gruppen zusammen. Die erste passende Regel gewinnt.
 */
export interface Thema { id: string; de: string; en: string; es: string; codes: string[] }

export const THEMEN: Thema[] = [
  { id: "deutsch", de: "Deutsch als Fremdsprache", en: "German as a foreign language", es: "Alemán para extranjeros", codes: ["4.04"] },
  { id: "englisch", de: "Englisch", en: "English", es: "Inglés", codes: ["4.05", "4.06"] },
  { id: "spanisch", de: "Spanisch", en: "Spanish", es: "Español", codes: ["4.22"] },
  { id: "italienisch", de: "Italienisch", en: "Italian", es: "Italiano", codes: ["4.09"] },
  { id: "franzoesisch", de: "Französisch", en: "French", es: "Francés", codes: ["4.08"] },
  { id: "sprachen", de: "Weitere Sprachen", en: "Other languages", es: "Otros idiomas", codes: ["4."] },
  { id: "entspannung", de: "Yoga und Entspannung", en: "Yoga and relaxation", es: "Yoga y relajación", codes: ["3.01"] },
  { id: "fitness", de: "Fitness und Gymnastik", en: "Fitness and exercise", es: "Gimnasia y ejercicio", codes: ["3.02"] },
  { id: "kochen", de: "Kochen und Ernährung", en: "Cooking and nutrition", es: "Cocina y nutrición", codes: ["3.05"] },
  { id: "gesundheit", de: "Gesundheit", en: "Health", es: "Salud", codes: ["3."] },
  { id: "malen", de: "Malen und Zeichnen", en: "Painting and drawing", es: "Pintura y dibujo", codes: ["2.07"] },
  { id: "keramik", de: "Keramik und Bildhauerei", en: "Ceramics and sculpture", es: "Cerámica y escultura", codes: ["2.08"] },
  { id: "naehen", de: "Nähen und Mode", en: "Sewing and fashion", es: "Costura y moda", codes: ["2.09"] },
  { id: "handwerk", de: "Kunsthandwerk", en: "Arts and crafts", es: "Artesanía", codes: ["2.10"] },
  { id: "foto", de: "Fotografie und Film", en: "Photography and film", es: "Fotografía y cine", codes: ["2.11"] },
  { id: "musik", de: "Musik", en: "Music", es: "Música", codes: ["2.12", "2.13"] },
  { id: "tanz", de: "Tanz", en: "Dance", es: "Baile", codes: ["2.05"] },
  { id: "theater", de: "Theater", en: "Theatre", es: "Teatro", codes: ["2.03", "2.04"] },
  { id: "schreiben", de: "Literatur und Schreiben", en: "Literature and writing", es: "Literatura y escritura", codes: ["2.01", "2.02"] },
  { id: "kultur", de: "Weitere Kultur", en: "Other culture", es: "Más cultura", codes: ["2."] },
  { id: "digital", de: "Computer und Medien", en: "Computers and media", es: "Informática y medios", codes: ["5.01", "5.02", "5.03", "5.05"] },
  { id: "beruf", de: "Beruf und Kommunikation", en: "Work and communication", es: "Trabajo y comunicación", codes: ["5."] },
  { id: "gesellschaft", de: "Politik, Gesellschaft, Umwelt", en: "Politics, society, environment", es: "Política, sociedad y medio ambiente", codes: ["1."] },
  { id: "grundbildung", de: "Grundbildung und Schule", en: "Basic skills and school", es: "Formación básica y escuela", codes: ["6.", "7."] },
];

export function themaIndex(code: string): number {
  for (let i = 0; i < THEMEN.length; i++) {
    if (THEMEN[i].codes.some((c) => (c.endsWith(".") ? code.startsWith(c) : code === c))) return i;
  }
  return THEMEN.findIndex((t) => t.id === "gesellschaft");
}
