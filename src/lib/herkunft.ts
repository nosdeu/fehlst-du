import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestUrl } from "@tanstack/react-start/server";
import { PROJEKT } from "../config";

/** Adresse dieser Seite. Vorschaubilder für WhatsApp und Co. brauchen einen vollständigen Link. */
export const herkunft = createIsomorphicFn()
  .server(() => { try { return PROJEKT.seite || getRequestUrl({ xForwardedHost: true, xForwardedProto: true }).origin; } catch { return PROJEKT.seite; } })
  .client(() => PROJEKT.seite || location.origin);
