/** Angaben, die zu einer Suche gehören und in der Adresse stehen dürfen. */
export const SUCHFELDER = ["q", "gruppe", "thema", "bezirk", "tag", "zeit", "format", "barrierefrei", "bildungszeit", "zeige"] as const;

/** Soziale Netzwerke hängen Kennungen wie „fbclid“ an Links. Beim Weitergeben bleibt nur, was die Seite selbst kennt. */
export function ohneAnhang(href: string): string {
  const u = new URL(href), bekannt: readonly string[] = [...SUCHFELDER, "frage"];
  for (const k of [...u.searchParams.keys()]) if (!bekannt.includes(k)) u.searchParams.delete(k);
  u.hash = "";
  return u.href;
}
