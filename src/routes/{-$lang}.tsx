import { Outlet, createFileRoute, notFound } from "@tanstack/react-router";
import { PROJEKT } from "../config";
import { Rahmen } from "../components/Rahmen";
import { SprachRahmen, TEXTE, spracheAus } from "../i18n";

export const Route = createFileRoute("/{-$lang}")({
  beforeLoad: ({ params }) => { if (params.lang && params.lang !== "en" && params.lang !== "es") throw notFound(); },
  head: ({ params }) => {
    const m = TEXTE[spracheAus(params.lang)].meta;
    return { meta: [
      { title: m.titel }, { name: "description", content: m.beschreibung },
      { property: "og:title", content: "Fehlst du?" }, { property: "og:description", content: m.teilen }, { property: "og:type", content: "website" }, { property: "og:image", content: `${PROJEKT.seite}/teilen.png` }, { name: "twitter:card", content: "summary_large_image" },
    ] };
  },
  component: () => {
    const { lang } = Route.useParams();
    return <SprachRahmen sprache={spracheAus(lang)}><Rahmen><Outlet /></Rahmen></SprachRahmen>;
  },
});
