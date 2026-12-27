/** Alles, was man bei einer eigenen Kopie anpassen muss, steht hier. */
export const PROJEKT = {
  name: "Fehlst du?",
  /** Öffentlicher Quellcode */
  repo: "https://github.com/nosdeu/fehlst-du",
  /** Adresse der veröffentlichten Seite, z. B. "https://fehlst-du.lovable.app". Nur für das Vorschaubild geteilter Links. */
  seite: ((import.meta.env.VITE_SEITE_URL as string | undefined) ?? "").replace(/\/$/, ""),
  /**
   * Ordner mit den täglich erneuerten Dateien (Zweig „daten“), z. B.
   * "https://raw.githubusercontent.com/ORG/fehlst-du/daten". Leer = nur die mitgelieferte Kopie in public/daten.
   */
  datenUrl: (import.meta.env.VITE_DATEN_URL as string | undefined) ?? "https://raw.githubusercontent.com/nosdeu/fehlst-du/daten",
};

/** Offizielles Anmeldeformular aller Berliner Volkshochschulen und ihre Geschäftsbedingungen, verlinkt auf https://www.berlin.de/vhs/hilfe/ */
export const FORMULAR_URL = "https://www.berlin.de/vhs/hilfe/29102024_anmeldeformular_vhs_berlin-alle-ausfuellbar.pdf";
export const AGB_URL = "https://www.berlin.de/vhs/service/geschaeftsbedingungen/";

/** Angaben fürs Impressum, übernommen aus https://nosdeu.com/legal/aviso-legal */
export const BETREIBER = {
  name: "nosDeu",
  firma: "NOSDEU S. COOP. GALLEGA",
  anschrift: ["Praza Sofía, portal 8, planta 1, puerta C", "15707 Santiago de Compostela", "España"],
  steuernummer: "F24948788",
  register: "Registro de Cooperativas de Galicia",
  mail: "info@nosdeu.com",
  web: "https://nosdeu.com",
  impressum: "https://nosdeu.com/legal/aviso-legal",
};
