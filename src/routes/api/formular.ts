import { createFileRoute } from "@tanstack/react-router";
import { FORMULAR_URL } from "../../config";

/**
 * Reicht das leere, offizielle Anmeldeformular durch, weil Browser es von berlin.de nicht direkt laden dürfen.
 * Ausgefüllt wird es erst im Browser: Hier kommen keine persönlichen Angaben an.
 */
export const Route = createFileRoute("/api/formular")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        try {
          const r = await fetch(FORMULAR_URL, { signal: AbortSignal.timeout(8000) }), pdf = r.ok ? await r.arrayBuffer() : null;
          if (!pdf || pdf.byteLength > 3_000_000 || new TextDecoder("latin1").decode(pdf.slice(0, 5)) !== "%PDF-") return new Response("Formular nicht erreichbar", { status: 502 });
          return new Response(pdf, { headers: { "content-type": "application/pdf", "cache-control": "public, max-age=86400, stale-while-revalidate=604800" } });
        } catch { return new Response("Formular nicht erreichbar", { status: 502 }); }
      },
    },
  },
});
