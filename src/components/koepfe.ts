/**
 * Acht gezeichnete Menschen als SVG-Text, damit Seite, Teilen-Bild und Vorschaubilder dieselben Köpfe zeigen.
 * Sie stehen für „jemand ist angemeldet“ und zeigen keine echten Teilnehmenden.
 */
const H = ["#f6d3b8", "#8d5a3c", "#e7b48f", "#5b3a29", "#f3c9a5", "#c98d63", "#fbdcc4", "#a86f4b"];
const auge = (y = 30) => `<circle cx="27.4" cy="${y}" r="1.55"/><circle cx="36.600" cy="${y}" r="1.55"/>`;
const mund = (art = 0) => art === 1 ? `<path d="M27.500 35h9a4.500 4.500 0 0 1-9 0z"/>` : `<path d="M27.500 35.200q4.500 4.300 9 0" fill="none" stroke="#2b2320" stroke-width="1.7" stroke-linecap="round"/>`;
const brille = (f = "#2b2320") => `<g fill="none" stroke="${f}" stroke-width="1.5"><circle cx="27.200" cy="30" r="4.100"/><circle cx="36.800" cy="30" r="4.100"/><path d="M31.300 29.600q.7-.6 1.400 0"/></g>`;

interface Kopf { grund: string; kleid: string; hinten?: string; vorn: string; gesicht: string }
const K: Kopf[] = [
  // Dutt
  { grund: "#ffd98a", kleid: "#017474", hinten: `<circle cx="32" cy="11.500" r="6" fill="#4a2c20"/>`, vorn: `<path d="M18.500 29C18 18.500 24 14 32 14s14 4.500 13.500 15c-3-1.200-5-4-6-7.500-4 3.500-12 4.500-21 7.500z" fill="#4a2c20"/>`, gesicht: auge() + mund() },
  // Kurze Locken
  { grund: "#bfe3df", kleid: "#e8734a", vorn: `<g fill="#241712"><circle cx="21" cy="21" r="5"/><circle cx="26" cy="16.500" r="5.500"/><circle cx="33" cy="15" r="5.800"/><circle cx="39.500" cy="17.500" r="5.300"/><circle cx="43.500" cy="22.500" r="4.500"/><path d="M20 24c4-4 20-5 24 0l-1-6-11-3-11 3z"/></g>`, gesicht: auge() + mund(1) },
  // Kopftuch
  { grund: "#f8c9b6", kleid: "#5a55a8", hinten: `<path d="M14.500 50C13 40 14 11.500 32 11.500S51 40 49.500 50c-4 6-31 6-35 0z" fill="#7b75cf"/>`, vorn: `<path d="M20 31c-1-9.500 4-14.500 12-14.500S45 21.500 44 31c-1.500-7-5-10-12-10s-10.500 3-12 10z" fill="#918bdf"/>`, gesicht: auge() + mund() },
  // Bart und Glatze
  { grund: "#cfe0ff", kleid: "#f0b429", vorn: `<path d="M19.500 30c.5 9 4 14.500 12.500 14.500S44 39 44.500 30c-1.500 2.500-4 3.200-6.500 2.800-2-.5-4-.8-6-.8s-4 .3-6 .8c-2.500.4-5-.3-6.500-2.800z" fill="#1d120d"/><path d="M28 36.500q4 3 8 0" fill="none" stroke="#fff" stroke-width="1.800" stroke-linecap="round"/>`, gesicht: auge(27.500) },
  // Graues Haar, Brille
  { grund: "#d9d2f2", kleid: "#b5476b", hinten: `<path d="M16.500 36C14 20 21 12 32 12s18 8 15.500 24c-1 5-4 6-6 5h-19c-2 1-5 0-6-5z" fill="#c9ced2"/>`, vorn: `<path d="M19 28c0-8 5-12.500 13-12.500S45 20 45 28c-5-1-9-3.500-11-7.500-3 4-8 6.500-15 7.500z" fill="#dfe3e6"/>`, gesicht: auge() + brille("#7a2f49") + mund() },
  // Mütze
  { grund: "#ffc9a3", kleid: "#2f5fb3", vorn: `<path d="M18.500 24.500C18.500 15 24 10.500 32 10.500S45.500 15 45.500 24.500z" fill="#d8503f"/><rect x="17" y="21.500" width="30" height="5.500" rx="2.700" fill="#b83c2e"/><circle cx="32" cy="9.500" r="3" fill="#f3a89d"/>`, gesicht: auge(31.500) + mund() },
  // Lange rote Haare
  { grund: "#c9e8c4", kleid: "#33404a", hinten: `<path d="M15.500 52C13.500 30 17 11.500 32 11.500S50.500 30 48.500 52c-6 3-27 3-33 0z" fill="#c65a22"/>`, vorn: `<path d="M19 29c0-9 5-13.500 13-13.500S45 20 45 29c-4-1.500-7.500-4-9-8-3.500 4-10 7-17 8z" fill="#d96a2c"/>`, gesicht: auge() + mund(1) },
  // Seitenscheitel, Brille
  { grund: "#ffe0ea", kleid: "#1f7a4d", vorn: `<path d="M18.800 27C18 17 24 13 32.500 13 41 13 46 18 45.200 27c-1.800-1-2.600-2.700-3-5-6 .5-12-.5-15.500-3-1.200 3.500-4 6.500-7.900 8z" fill="#2c1c14"/>`, gesicht: auge() + brille() + mund() },
];
export const KOEPFE = K.length;
/** Inhalt eines 64 × 64 großen Kopfes. */
export const kopf = (i: number) => {
  const j = i % K.length, k = K[j], haut = H[j];
  return `<clipPath id="kreis${j}"><circle cx="32" cy="32" r="32"/></clipPath><g clip-path="url(#kreis${j})"><rect width="64" height="64" fill="${k.grund}"/>${k.hinten ?? ""}<path d="M8 68c0-14 9-20 24-20s24 6 24 20z" fill="${k.kleid}"/><path d="M26.500 38h11v10.500q-5.500 5-11 0z" fill="${haut}"/><path d="M26.500 41.500q5.500 4.500 11 0v2.500q-5.500 4.500-11 0z" fill="#000" opacity=".12"/><ellipse cx="32" cy="29.500" rx="12.700" ry="13.800" fill="${haut}"/>${k.vorn}<g fill="#2b2320">${k.gesicht}</g></g>`;
};
export const kopfDatei = (i: number) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="256" height="256">${kopf(i)}</svg>`)}`;
