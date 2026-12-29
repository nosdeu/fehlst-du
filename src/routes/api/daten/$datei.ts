import { createFileRoute } from "@tanstack/react-router";
import { PROJEKT } from "../../../config";

const ERLAUBT = /^(kurse|verlauf|status|texte-\d\d)\.json$/;

/**
 * Reicht die frischen Dateien aus dem Zweig „daten“ durch. So spricht der Browser der Besucher:innen
 * nur mit diesem Server und nicht mit GitHub. Ohne Quelle geht es zur mitgelieferten Kopie.
 */
export const Route = createFileRoute("/api/daten/$datei")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ params }) => {
        if (!ERLAUBT.test(params.datei)) return new Response("Nicht gefunden", { status: 404 });
        const ersatz = () => new Response(null, { status: 302, headers: { location: `/daten/${params.datei}` } });
        if (!PROJEKT.datenUrl) return ersatz();
        try {
          const r = await fetch(`${PROJEKT.datenUrl.replace(/\/$/, "")}/${params.datei}`, { signal: AbortSignal.timeout(8000) });
          if (!r.ok) return ersatz();
          return new Response(r.body, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=600, stale-while-revalidate=86400" } });
        } catch { return ersatz(); }
      },
    },
  },
});
