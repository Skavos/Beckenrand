# Beckenrand

Ein Taktik-Duell am Handy: drei Bahnen, 16 Tiere, 90 Sekunden. Wer mehr davon an den anderen Beckenrand bringt, gewinnt. Der Gegner passt sich dir an, die Abzeichen nicht.

Spielen: [skavos.github.io/Beckenrand](https://skavos.github.io/Beckenrand/) (im Browser-Menü „Zum Startbildschirm hinzufügen“, läuft dann auch offline)

## So geht es
- Unten ein Tier antippen, dann eine Bahn. Oder das Tier auf die Bahn ziehen.
- Jedes Tier kostet Puste. Sie kommt von selbst nach, ab Sekunde 60 doppelt so schnell.
- Alles, was am anderen Beckenrand ankommt, bringt Punkte. Bei Gleichstand gewinnt der nächste Punkt.
- Größere Tiere kosten mehr und halten kleinere auf. Ein paar Kleine schaffen Große: Vier Enten sind zu viele für einen Hai, und am Schwertfisch platzt der Kugelfisch.
- Mit vier Tieren geht es los, zwölf weitere kommen nach und nach dazu.

## Was dahintersteckt
- **Der Gegner denkt wirklich:** Er probiert jeden Zug in einer Kopie des Beckens aus. Schwächere Gegner schauen seltener und ungenauer hin. Regeln und Puste sind dieselben wie bei dir. Er sieht nur, was du auch sehen würdest: das Becken, die Puste und die Tiere, die du schon geschickt hast. Hat er mehr oder weniger Puste, steht es dabei.
- **Drei kleine lernende Modelle,** alle auf dem Gerät: Deine Stärke, was du bei jedem Tier aufhältst, und dein Schatten, der sich deine Spielweise abschaut. Gegen den kannst du später antreten.
- **Ein Rückblick, der stimmt:** Nach dem Duell spielt das Handy jede deiner Entscheidungen noch einmal weiter, mit deinem Zug und mit anderen. Es nennt die Stelle, an der am meisten drin war, und eine, die gut war. Ab dort kannst du es selbst nochmal probieren.

## Daten
Der Spielstand liegt auf dem Gerät (`localStorage`, Schlüssel `beckenrand`). Unter Einstellungen lässt er sich kopieren und einfügen, auch aus einer Datei.

**Nextcloud:** Ist [Klarheit](https://github.com/Skavos/klarheit) im selben Browser mit der eigenen Nextcloud verbunden, landet der Spielstand dort von selbst, wie bei den anderen Apps. Das Spiel sendet nichts selbst, das macht Klarheits eingebettete Seite (`src/ui/cloud.ts`). Es geht nur in eine Richtung. Zurück kommt ein Stand nur von Hand: Datei aus Nextcloud holen, dann Einstellungen, Einfügen, Datei wählen.

## Entwickeln
```bash
npm install
npm run dev
npm test           # Regeln, Aussagen, Gegner, Fortschritt, Kontrast (etwa eine Minute)
npm run build      # dist/ für GitHub Pages
npm run build:single   # alles in einer Datei
```
Messwerkzeuge in `tools/`, alle mit `node tools/<name>.ts`:

| Werkzeug | Frage |
|---|---|
| `match` | Wer hält wen auf? Ergebnis gehört in `units.ts`. |
| `balance` | Ist ein Tier zu stark? |
| `ladder`, `calibrate` | Schlägt jede Stufe die darunter, und wie deutlich? |
| `styles` | Wie stark ist jede Figur im Vergleich? Ergebnis gehört in `director.ts`. |
| `career` | Trifft die Gegnerwahl die Zielquote? |
| `exams` | Wie stark ist der Schwimmlehrer bei jedem Abzeichen? Ergebnis gehört in `director.ts`. |
| `people` | Sechs erfundene Leute spielen über Wochen: Wird es zu schwer, zu leicht, zu eintönig? |
| `look.mjs` | Wörter, Größen und Abstände je Seite, und was im Duell ins Auge fällt |
| `shadow` | Spielt der Schatten so gut wie sein Vorbild? |
| `entry` | Wie schnell findet jemand Neues passende Gegner? |
| `edge` | Was sind Tiere im Becken und Puste in Punkten wert? Ergebnis gehört in `edge.ts`. |
| `skills` | Stimmt „7 von 10“ auf der Seite Fortschritt? |
| `habits` | Kommt man mit sturen Tricks durch, und welche Fähigkeit bringt am meisten? |

## Dokumentation

| Datei | Inhalt |
|---|---|
| [AGENTS.md](AGENTS.md) | Regeln und Wünsche, verbindlich für jede Änderung. `CLAUDE.md` bindet sie nur ein. |
| [docs/GESTALTUNG.md](docs/GESTALTUNG.md) | Bedeutung von Aussehen, Farben, Wörtern und Bewegung |
| [docs/GRUNDLAGEN.md](docs/GRUNDLAGEN.md) | Studien, was sie nicht zeigen, und Messungen zur Spiellogik |
| [docs/ENTSCHEIDUNGEN.md](docs/ENTSCHEIDUNGEN.md) | was entschieden und verworfen wurde, frühere Fehler |

## Fremdes
Musik, alle CC0 (gemeinfrei): „Favorite“ und „Chronos“ von Alexander Nakarada, „3 am West End“ von statusq (FreePD). Schriften: Sofia Sans und Sofia Sans Extra Condensed (OFL), die großen Linienbuchstaben sind eigene. Alles andere ist in diesem Repo gezeichnet und erzeugt.
