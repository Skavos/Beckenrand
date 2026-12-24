# CLAUDE.md – Beckenrand

Persönliches Taktikspiel (Android-PWA, GitHub Pages) für **einen** Nutzer. Oberfläche deutsch, Code und Kommentare englisch, Commits deutsch. Bedienung und Befehle: `README.md`, Gründe und Studien: `docs/GRUNDLAGEN.md` (kurz im Spiel: `src/ui/studies.ts`, ein Test hält beide gleich).

## Leitidee
**Immer knapp genug, um dranzubleiben, und spürbar besser werden.** Der Gegner passt sich an, die Abzeichen nie. Es soll Lust auf „noch eine Runde“ machen, aber nie das Gefühl, spielen zu müssen.

## Vor jeder Änderung: lohnt sie sich?
Gilt für jede Änderung an der App, auch wenn der Nutzer sie selbst vorschlägt, und für eigene Vorschläge. „Never change a running system“: Was läuft, bleibt, wenn der Nutzen nicht klar größer ist. Vor dem Bauen prüfen:
1. **Zweck:** Hilft sie dem, wofür die App da ist, oder schadet sie ihm?
2. **Risiko:** Was könnte dabei kaputtgehen (Daten, Bedienung, Offline, Updates)?
3. **Aufwand:** Lohnt sie sich, obwohl die App dadurch komplexer wird? Geht es einfacher oder ganz ohne?

Spricht etwas dagegen: erst kurz und ehrlich sagen und eine Empfehlung geben, dann den Nutzer entscheiden lassen. Spricht nichts dagegen: einfach machen, ohne Rückfrage. Im Zweifel gelten Studien und Messungen, nicht das Gefühl.

## Verbote (Konflikt melden, nicht still umsetzen)
1. Keine Serien, Tagesziele, Münzen, Mitteilungen, nichts verfällt, nichts zu kaufen.
2. **Keine Aussage, die nicht geprüft ist.** Wer wen aufhält, kommt aus `match.ts`. Der Rückblick nach dem Duell spielt jede Entscheidung aus genau der Lage weiter und prüft die Zahl mit frischem Zufall nach (`review.ts`). Wie ein Gegner spielt, zählt `tests/personas.test.ts` nach. Neue Sätze bekommen einen Test.
3. Kein heimlicher Vorteil: Hat der Gegner mehr oder weniger Puste, steht es auf dem Start. Der Gegner weiß nur, was man wirklich wissen kann (`known`): das Becken, die Puste, schon geschickte Tiere. Nie die Karten. Knappe Ergebnisse werden nie gestellt.
4. Abzeichen passen sich nie an und haben kein Glück. Ihre Stufen nie ändern, sonst sind sie nicht mehr vergleichbar.
5. Fundstücke ändern nur das Aussehen und werden nie angekündigt.
6. Keine fremden Server, kein Tracking. Die CSP in `vite.config.ts` nicht lockern. Einzige Ausnahme, vom Nutzer gewünscht: der Spielstand in der eigenen Nextcloud. Den sendet nicht das Spiel, sondern Klarheits eingebettete Seite (`cloud.ts`), nur in eine Richtung.

## Mit dem Nutzer abgestimmt
- Denken unter Zeitdruck, reines Spiel, kurze Duelle. Ein Fehler kostet etwas, das Duell geht weiter. Der Nutzer wählt Locker, Normal oder Fordernd, den Rest macht das Spiel.
- Ein bisschen Glück: ab dem dritten Duell treibt manchmal etwas ins Becken, das beide rechtzeitig sehen.
- Rückmeldung sofort, klar und wahr, **aber nicht aufdringlich**: Ringe um passende Gegner nur, bis man das Paar kennt, „Aufgehalten“ klein und kurz.
- **Rückblick langfristig** (auf Wunsch): Er sucht die Entscheidung, bei der es kippte, nicht den letzten Fehler, zählt auch Warten und Kommenlassen und nennt höchstens eine schlechte und eine gute Stelle.
- **Vorteil statt nur Punkte** (auf Wunsch, `edge.ts`): Punkte, dazu Tiere im Becken (Preis mal übriges Leben) und Puste. Was sie wert sind, ist gemessen (`tools/edge.ts`), nicht geschätzt, und sinkt in den letzten 25 Sekunden auf null. Nach „Ab hier nochmal“ steht beides nebeneinander, auch wenn der Vorteil später wieder verloren ging. Bei Unentschieden steht dabei, wer am Ende den Vorteil hatte. Wer gewinnt, entscheiden weiter nur Punkte.
- **Stärke und Preis muss man sehen** (auf Wunsch): Das größere Tier ist teurer und hält das kleinere auf. Ausnahmen nur, wo man sie erwartet, und sie stehen beim Tier: Schwertfisch lässt den Kugelfisch platzen (`PREY`, `SCALE`, `claims.test.ts`).
- **Ausgeglichen** (auf Wunsch): In `balance` gewinnt jedes Tier zwischen 43 und 57 %.
- Das Ende muss man kommen sehen (auf Wunsch): Uhr als Ring, die letzten zehn Sekunden groß, danach der Grund.
- Musik: echte freie Songs (CC0), im Duell leise und dumpf, einzeln abschaltbar. Kein 8-Bit.
- Ausgefallener Stil, der nicht nach KI aussieht: Tiere, flache Formen, dreifache Linien, eigene Buchstaben.

## Gestaltung: „Bahnen und Ringe“
Verbindlich ist `docs/GESTALTUNG.md`: was jedes Ding und jede Farbe bedeutet, und welches Wort für welche Sache steht. **Gleiches sieht gleich aus und heißt gleich, Verschiedenes nicht.** Neues zuerst dort eintragen, dann bauen.
- Nur Linien, Ringe und flache Flächen: keine Umrisse, Schatten, Verläufe oder Kästen um alles. Ein Aussehen für Tag und Nacht.
- Nachrichten im Duell stehen als weißer Streifen unter der Anzeige. Ausnahme: das erste Duell, da steht das Spiel solange still.
- Text ≥ 7:1 (Test), Tippziele ≥ 44 px, bedienbar bei 320 px Breite, `prefers-reduced-motion` beachten.
- **Platz** (auf Wunsch): Häufiges unten und groß, Seltenes weiter weg. **Bewegung** (auf Wunsch): nur, wenn sie etwas sagt, und nie zum Warten. Beide Tabellen stehen in `docs/GESTALTUNG.md`.
- **Texte:** kurz, alltäglich, kein Zuspruch. Keine Zeichen wie „→“, „…“, „·“ oder Gedankenstriche. Mehr als zehn Sekunden Lesen wird zugeklappt.

## Technik
- Vite, TypeScript strict, Canvas, kein Framework. `src/core` reine Logik ohne DOM (Tests Pflicht), `src/ui` Oberfläche.
- Die Simulation (`sim.ts`) hat keinen Zufall und keine eigene Uhr: Gleiche Züge ergeben immer dasselbe Duell. Das brauchen Vorausschau, Rat und Tests.
- Der Rückblick rechnet in einem Worker (`again.worker.ts`), damit die Ergebnisseite sofort da ist.
- Der Computergegner denkt in Scheiben je Einzelbild (`tick` mit `budget`), damit nie ein Bild zu spät kommt.
- **Werte der Tiere, Stufen und Figuren sind gemessen.** Wer an `units.ts` oder `sim.ts` dreht, lässt danach `match`, `balance`, `calibrate`, `styles`, `exams`, `entry` und `habits` laufen, trägt die Ergebnisse ein und schaut mit `people`, ob es über Wochen noch passt. Neue Tiere nur hinten an `ORDER`, daran hängen die Modelle im Spielstand.
- `KEY` und `FORMAT` nie ändern, Klarheit liest den Spielstand (`src/utils/apps.js` dort). `read` bleibt nachsichtig mit alten Ständen. Alle Apps unter `skavos.github.io` teilen sich Speicher und Cache: nur Eigenes anfassen.
- Updates werden nur auf der Startseite übernommen, nie im Duell.
- Vor jedem Commit: `npm test`, `npm run build`, Verbote geprüft.
