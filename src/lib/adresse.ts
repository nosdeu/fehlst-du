/** Angaben, die zu einer Suche gehören und in der Adresse stehen dürfen. */
export const SUCHFELDER = ["q", "gruppe", "thema", "bezirk", "tag", "zeit", "format", "barrierefrei", "bildungszeit", "zeige"] as const;

/** Soziale Netzwerke hängen Kennungen wie „fbclid“ an Links. Beim Weitergeben bleibt nur, was die Seite selbst kennt. */
export function ohneAnhang(href: string): string {
  const u = new URL(href), bekannt: readonly string[] = [...SUCHFELDER, "frage"];
  for (const k of [...u.searchParams.keys()]) if (!bekannt.includes(k)) u.searchParams.delete(k);
  u.hash = "";
  return u.href;
}

/** Link zu nosDeu mit fester Kennung, damit nosDeu sieht, dass jemand von hier kommt. Sie sagt nur, an welcher Stelle der Link steht, nichts über die Person. */
export function mitUtm(href: string, stelle: "header" | "footer" | "impressum"): string {
  const u = new URL(href);
  for (const [k, w] of [["source", "fehlst-du"], ["medium", "referral"], ["campaign", "fehlst-du"], ["content", stelle]]) u.searchParams.set(`utm_${k}`, w);
  return u.href;
}
