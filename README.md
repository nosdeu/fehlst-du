# Fehlst du?

**Mit dir klappt’s: Kurse an Berlins Volkshochschulen, die nur noch auf wenige Leute warten.**

Kurse an Volkshochschulen brauchen eine Mindestzahl an Anmeldungen, sonst können sie ausfallen. „Fehlst du?“ zeigt mit offenen Daten, welche Kurse fast geschafft sind, und macht es leicht, mitzumachen oder jemanden mitzubringen. Die Seite gibt es auch auf Englisch und Spanisch.

- **Suchen:** verzeiht Tippfehler, kennt Synonyme, versteht Niveau, Bezirk, Tag und Uhrzeit („Joga abends Pankow“)
- **Gemeinsam schaffen:** Jeder Kurs zeigt seine Runde: gezeichnete Gesichter für alle, die dabei sind, ein freier Platz für dich, dazu die Zeit, die noch bleibt
- **Weitersagen:** per WhatsApp, Text, Bild, Story oder Aushang mit QR-Code, geteilte Links zeigen gleich den Kurs
- **Dabei sein ohne Konto:** in drei oder vier kurzen Schritten das offizielle Formular der Volkshochschulen ausfüllen, mit dem Finger unterschreiben und per E-Mail schicken. Das PDF entsteht im Browser, die Angaben erreichen unseren Server nicht
- **Ausweichen:** Ist ein Kurs voll, erscheinen ähnliche Kurse mit freien Plätzen
- **Verstehen:** Ein Kästchen je wartendem Kurs, ein Regler zeigt, wie viele Kurse angehen, wenn Leute dazukommen, mit Bild zum Weitergeben
- **Daraus lernen:** ausgebuchte und gesuchte Themen, volle Kurse mit einem Zwilling, der noch Leute braucht, und der Vergleich der Bezirke. Dazu ein Explorer, jede Grafik auch als Tabelle und CSV

Keine Cookies, keine Konten, keine Besuchsmessung. Im laufenden Betrieb keine KI.

> Unabhängiges Projekt für den Open-Data-Ideenwettbewerb Berlin 2026/27. Kein Angebot des Landes Berlin oder der Berliner Volkshochschulen.

*In English: a small website that uses open data to find courses at Berlin's adult education centres that are one to three people short of their minimum. Code is MIT, content is CC BY 4.0. The data pipeline is one Node script without dependencies, see below.*

## Starten

Node.js ab Version 22.12.

```bash
npm install
npm run dev
```

Die Seite läuft dann auf http://localhost:8080. Eine Kopie der Daten liegt bei, es braucht keine Schlüssel und keine Datenbank.

| Befehl | Zweck |
|---|---|
| `npm run daten` | Neue Kursdaten holen. Hat sich nichts geändert, endet das Skript nach einer kleinen Anfrage. |
| `npm test` | Tests für Aufbereitung, Suche, Statistik, Anmeldeformular und Übersetzungen |
| `npm run typecheck` | Typen prüfen |
| `npm run build` | Produktionsfassung bauen (für Lovable) |
| `npm run build:dev` | Entwicklungsfassung bauen. Lovable braucht diesen Befehl für die Vorschau, ohne ihn scheitert der Import. |
| `npm run preview` | Produktionsfassung bauen und lokal auf http://localhost:3000 ansehen |

## Datenquellen

| Datensatz | Herausgeber | Lizenz | Wofür |
|---|---|---|---|
| [Kurse der Berliner Volkshochschulen](https://daten.berlin.de/datensaetze/kurse) | Servicezentrum der Berliner Volkshochschulen | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de) | Kurse, Termine, Orte, Plätze |
| [Suche nach anerkannten Veranstaltungen (Bildungszeit)](https://daten.berlin.de/datensaetze/simple_search_wwwberlindesenarbeitweiterbildungbildungszeitsuche) | Senatsverwaltung für Arbeit, Soziales, Gleichstellung, Integration, Vielfalt und Antidiskriminierung | [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.de) | Anerkannte Bildungszeit-Kurse |
| [Einwohnerdichte 2025 (Umweltatlas)](https://daten.berlin.de/datensaetze/einwohnerdichte-2025-umweltatlas-wfs-b2654f6b) | Amt für Statistik Berlin-Brandenburg | [CC BY 3.0 DE](https://creativecommons.org/licenses/by/3.0/de/) | Einwohnerzahl je Bezirk |

Die Daten wurden ausgewählt, zusammengefasst und umgerechnet. Namen von Lehrenden entfernt ein Programm, soweit es sie erkennen kann. Von den Kontaktdaten übernehmen wir nur die allgemeine Adresse der jeweiligen Volkshochschule. Aufbau der erzeugten Dateien: [DATEN.md](DATEN.md).

**Achtung beim Nachnutzen:** Das Feld `aktuelle_teilnehmerzahl` enthält die *freien Plätze*, nicht die Anmeldungen. Belege stehen auf der Seite „Daten und Methode“. Eine schriftliche Bestätigung der Volkshochschulen steht noch aus.

## So bleibt die Seite aktuell

1. [`daten.yml`](.github/workflows/daten.yml) läuft sechsmal am Tag auf GitHub und fragt, ob es eine neue Datei gibt.
2. Nur dann lädt [`scripts/daten.mjs`](scripts/daten.mjs) die rund 76 MB, prüft sie und schreibt daraus knapp 3 MB für die Kursliste und 100 kleine Dateien mit den Beschreibungen. Davon lädt die Kursseite nur die eine, die sie braucht.
3. Das Ergebnis liegt im Zweig `daten`. Er hat immer genau einen Commit, damit das Repository klein bleibt.
4. Die Website holt die Dateien von dort und merkt sie sich zehn Minuten. Klappt das nicht, nutzt sie die mitgelieferte Kopie und zeigt deren Datum.

Wirkt eine neue Datei fehlerhaft (zu wenige Kurse, älter als die vorhandene, Felder mit anderer Bedeutung), wird sie verworfen. Der Lauf schlägt dann sichtbar fehl, und die Seite zeigt weiter den alten Stand mit Datum.

## Veröffentlichen

Dieses Repository ist in beide Richtungen mit einem Lovable-Projekt verbunden: Ein Push auf `main` erscheint in Lovable, Änderungen in Lovable landen als Commit hier. Online geht ein neuer Stand erst mit *Publish* in Lovable. Neue Kursdaten brauchen das nicht, sie kommen über den Zweig `daten`. Die Historie von `main` nicht umschreiben (kein Force-Push), sonst gerät die Verbindung durcheinander.

### Eine eigene Kopie

1. Repository forken.
2. Unter *Actions* die Abläufe erlauben und „Daten erneuern“ einmal von Hand starten. Er legt den Zweig `daten` an.
3. In [`src/config.ts`](src/config.ts) die Adressen von Repository, Datenzweig und Website eintragen.
4. Für Lovable: Ein vorhandenes Repository lässt sich nicht direkt verbinden. Den Ordner als ZIP hochladen (`git archive --format=zip -o fehlst-du.zip HEAD`) und das Projekt danach mit GitHub verbinden. Lovable legt dabei ein neues Repository an, das man umbenennen darf.

Die Seite läuft auch bei jedem anderen Anbieter, der TanStack Start unterstützt.

| In `src/config.ts` | Oder als Umgebungsvariable | Beispiel | Wirkung |
|---|---|---|---|
| `datenUrl` | `VITE_DATEN_URL` | `https://raw.githubusercontent.com/nosdeu/fehlst-du/daten` | Täglich erneuerte Daten. Leer = mitgelieferte Kopie |
| `seite` | `VITE_SEITE_URL` | `https://fehlst-du.lovable.app` | Vorschaubild geteilter Links |

## Aufbau

```
scripts/          Daten holen, prüfen, aufbereiten (nur Node, keine Pakete)
public/daten/     Mitgelieferte Kopie der aufbereiteten Daten
daten-zustand/    Beobachtung über die Zeit, Startwert für den Zweig „daten“
src/lib/          Suche, ähnliche Kurse, Statistik, Anmeldeformular (ohne Oberfläche, getestet)
src/i18n/         Texte in drei Sprachen
src/routes/       Seiten. Unter api/: Kursdaten und das leere Anmeldeformular weiterreichen
src/config.ts     Alles, was man für eine eigene Kopie anpassen muss
```

**Für eine andere Stadt:** Wenn deren Volkshochschule Mindestzahl, Höchstzahl und freie Plätze veröffentlicht, genügt es, `baueKurse` in `scripts/aufbereiten.mjs` und die Liste in `src/lib/bezirke.ts` anzupassen.

## Einsatz von KI

Claude (Anthropic) hat bei Recherche, Programmierung, Texten und Übersetzung geholfen. Verantwortlich für Inhalt und Zahlen ist nosDeu.

## Lizenzen

- Code: [MIT](LICENSE)
- Texte, Grafiken und aufbereitete Daten: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de), „Fehlst du? / nosDeu“. Für die Ausgangsdaten gelten die Lizenzen oben.
- Schriften: Unbounded und Apfel Grotezk, [SIL Open Font License 1.1](https://openfontlicense.org)
- Bibliotheken im Browser: React, TanStack Start, [pdf-lib](https://pdf-lib.js.org) und qrcode-generator, alle MIT
- Symbole: [Phosphor Icons](https://phosphoricons.com), MIT
- Gesichter: selbst gezeichnet, sie zeigen keine echten Teilnehmenden
- **Nicht unter diesen Lizenzen:** das Logo von nosDeu (`src/components/logo.ts`). Wer eine eigene Kopie veröffentlicht, ersetzt es bitte.
- Das Anmeldeformular gehört den Berliner Volkshochschulen. Es liegt nicht in diesem Repository, die Seite lädt es von berlin.de.

Gebaut von [nosDeu](https://nosdeu.com).
