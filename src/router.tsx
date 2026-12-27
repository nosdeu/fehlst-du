import { createRouter } from "@tanstack/react-router";
import { NichtGefunden } from "./components/NichtGefunden";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  return createRouter({ routeTree, scrollRestoration: true, defaultPreload: "intent", defaultNotFoundComponent: NichtGefunden });
}
declare module "@tanstack/react-router" { interface Register { router: ReturnType<typeof getRouter> } }
