import { createFileRoute, type AnyRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";
import { SPRACHEN, langTeil } from "../i18n";
import { isSitemapRouteIncluded, sitemapPathForLocation, sitemapStaticPaths, sitemapXML } from "../lib/sitemap";

/** Öffentliche Adresse der Seite. Bei einer neuen Domain hier und in public/robots.txt ändern. */
const BASE_URL = "https://fehlst-du-kurskompass.lovable.app";

export const Route = createFileRoute("/sitemap.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        const router = await getRouterInstance(), pfade = sitemapStaticPaths(router);
        // Jede feste Seite einmal je Sprache
        for (const route of Object.values(router.routesById) as AnyRoute[]) {
          if (!isSitemapRouteIncluded(route) || !route.fullPath.startsWith("/{-$lang}") || route.fullPath.replace("{-$lang}", "").includes("$")) continue;
          for (const s of SPRACHEN) {
            const pfad = sitemapPathForLocation(router, router.buildLocation({ to: route.fullPath, params: { lang: langTeil(s) }, search: () => ({}), hash: "" } as never), route.id);
            if (pfad) pfade.push(pfad);
          }
        }
        return new Response(sitemapXML(BASE_URL, pfade.map((path) => ({ path }))), { headers: { "content-type": "application/xml", "cache-control": "public, max-age=3600" } });
      },
    },
  },
});
