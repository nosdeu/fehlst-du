import { Outlet, createFileRoute, notFound } from "@tanstack/react-router";
import { Rahmen } from "../components/Rahmen";
import { herkunft } from "../lib/herkunft";
import { SprachRahmen, TEXTE, spracheAus } from "../i18n";

export const Route = createFileRoute("/{-$lang}")({
  staticData: { sitemap: false },
  beforeLoad: ({ params }) => { if (params.lang && params.lang !== "en" && params.lang !== "es") throw notFound(); },
  head: ({ params }) => {
    const m = TEXTE[spracheAus(params.lang)].meta;
    return { meta: [
      { title: m.titel }, { name: "description", content: m.beschreibung }, { property: "og:site_name", content: "Fehlst du?" }, { property: "og:type", content: "website" },
      { property: "og:title", content: m.teilen }, { property: "og:description", content: m.beschreibung }, { property: "og:image", content: `${herkunft()}/teilen/alle.png` },
      { property: "og:image:width", content: "1200" }, { property: "og:image:height", content: "630" }, { name: "twitter:card", content: "summary_large_image" },
    ] };
  },
  component: () => {
    const { lang } = Route.useParams();
    return <SprachRahmen sprache={spracheAus(lang)}><Rahmen><Outlet /></Rahmen></SprachRahmen>;
  },
});
