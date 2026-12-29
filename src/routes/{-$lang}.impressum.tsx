import { createFileRoute } from "@tanstack/react-router";
import { BETREIBER as B } from "../config";
import { mitUtm } from "../lib/adresse";
import { seitentitel, useI18n } from "../i18n";

export const Route = createFileRoute("/{-$lang}/impressum")({ staticData: { sitemap: true }, head: ({ params }) => seitentitel(params.lang, "impressum"), component: Impressum });

function Impressum() {
  const { impressum: m } = useI18n().t;
  return (
    <div className="breite textseite">
      <h1>{m.titel}</h1>
      <h2>{m.angaben}</h2>
      <address>{B.firma}<br />{B.anschrift.map((z) => <span key={z}>{z}<br /></span>)}</address>
      <p>{m.steuer}: {B.steuernummer}<br />{m.register}: {B.register}<br />{m.kontakt}: <a href={`mailto:${B.mail}`}>{B.mail}</a></p>
      <p><a href={mitUtm(B.impressum, "impressum")}>{m.mehr}</a></p>
      <h2>{m.verh}</h2><p>{m.verhText}</p>
      <h2>{m.ds}</h2>{m.dsText.map((x) => <p key={x}>{x}</p>)}
      <h2>{m.bf}</h2><p>{m.bfText}</p>
    </div>
  );
}
