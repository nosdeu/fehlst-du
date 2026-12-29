import { HeadContent, Scripts, createRootRoute, useParams } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { spracheAus } from "../i18n";
import css from "../styles.css?url";

export const Route = createRootRoute({
  staticData: { sitemap: false },
  head: () => ({
    meta: [{ charSet: "utf-8" }, { name: "viewport", content: "width=device-width, initial-scale=1" }, { name: "theme-color", content: "#f6f3ec", media: "(prefers-color-scheme: light)" }, { name: "theme-color", content: "#011d26", media: "(prefers-color-scheme: dark)" }],
    links: [{ rel: "stylesheet", href: css }, { rel: "icon", href: "/icon.svg", type: "image/svg+xml" }],
  }),
  shellComponent: Dokument,
});

function Dokument({ children }: { children: ReactNode }) {
  const { lang } = useParams({ strict: false }) as { lang?: string };
  return (
    <html lang={spracheAus(lang)}>
      <head><HeadContent /></head>
      <body>{children}<Scripts /></body>
    </html>
  );
}
