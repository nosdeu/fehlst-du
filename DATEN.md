# Aufbau der Daten

Drei JSON-Dateien, UTF-8, frei nutzbar unter CC BY 4.0. Nennung: „Servicezentrum der Berliner Volkshochschulen, aufbereitet von Fehlst du? / nosDeu“.

## kurse.json

```
{ version, stand, felder, orte, tags, kurse }
```

`stand` ist der Zeitpunkt, zu dem die Volkshochschulen ihre Datei zuletzt geändert haben. `kurse` ist eine Liste von Zeilen. Die Spalten stehen in `felder`:

| Nr. | Feld | Bedeutung |
|---|---|---|
| 0 | `id` | Kennung bei den Volkshochschulen |
| 1 | `nr` | Kursnummer |
| 2, 3 | `name`, `unter` | Titel und Untertitel, ohne Namen von Lehrenden |
| 4 | `bezirk` | Position in `src/lib/bezirke.ts`, ab 0 alphabetisch |
| 5 | `kat` | Programmbereich des Deutschen Volkshochschul-Verbands |
| 6 | `art` | Veranstaltungsart |
| 7 | `online` | 1 = online (aus Titel, Schlagwort und Ort abgeleitet) |
| 8 | `barrierefrei` | 1 = alle Orte laut Volkshochschule barrierefrei |
| 9 | `bildungszeit` | 1 = als Bildungszeit anerkannt oder gekennzeichnet |
| 10, 11 | `min`, `max` | Mindest- und Höchstzahl |
| 12 | `frei` | Freie Plätze (Original: `aktuelle_teilnehmerzahl`). Negativ = überbucht |
| 13, 14 | `beginn`, `ende` | Datum, `JJJJ-MM-TT` |
| 15 | `termine` | Anzahl der Termine |
| 16 | `tage` | Summe aus Mo 1, Di 2, Mi 4, Do 8, Fr 16, Sa 32, So 64 |
| 17, 18 | `von`, `bis` | Häufigste Uhrzeit in Minuten seit Mitternacht, −1 = unbekannt |
| 19 | `minuten` | Kursdauer insgesamt |
| 20 | `ort` | Position in `orte`, −1 = keiner |
| 21 | `tags` | Positionen in `tags` |
| 22, 23 | `preis`, `ermaessigt` | Euro. `ermaessigt` kann `null` sein |

`orte`: `[Name, Straße, PLZ, Breite, Länge]`

**Rechenweg:** angemeldet = `max − frei`. Es fehlen = `min − angemeldet`, mindestens 0.

**Nicht enthalten:** vergangene Kurse, Einzelangebote (`max` ≤ 1) und Einträge ohne lesbare Zahlen, Datum oder Bezirk. Wie viele das waren, steht in `status.json`.

## verlauf.json

| Feld | Bedeutung |
|---|---|
| `seit` | Tag der ersten Beobachtung |
| `staende` | Je Datenstand: Kurse insgesamt, Kurse in den nächsten 45 Tagen, davon unter der Mindestzahl, davon mit genau einer fehlenden Person |
| `gruppen` | Nach anfangs fehlenden Personen: beobachtet (`n`), Mindestzahl erreicht (`erreicht`), nicht mehr in den Daten (`weg`) |
| `schwerpunkt` | Bezirk mit den meisten beobachteten Kursen und sein Anteil |
| `erreicht` | Kurse, die ihre Mindestzahl erreicht haben (höchstens 40) |

In `gruppen` zählt ein Kurs erst nach vier Wochen Beobachtung, nach seinem Beginn oder wenn er aus den Daten verschwindet. `weg` heißt nicht abgesagt: Den Grund nennen die Daten nicht.

## status.json

Datenstand, Zeitpunkt des Abrufs, Quelle und Zählung der aussortierten Einträge.
