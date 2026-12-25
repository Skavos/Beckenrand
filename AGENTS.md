# AGENTS.md – Beckenrand

Persönliches Taktikspiel (Android-PWA, GitHub Pages) für **einen** Nutzer. Oberfläche deutsch, Code und Kommentare englisch.

## Leitidee
**Immer knapp genug, um dranzubleiben, und spürbar besser werden.** Der Gegner passt sich an, die Abzeichen nie. Es soll Lust auf „noch eine Runde“ machen, aber nie das Gefühl, spielen zu müssen.

## Zusammenarbeit (in allen Apps gleich)
- **Vor jeder Änderung: lohnt sie sich?** Gilt auch, wenn der Nutzer sie selbst vorschlägt, und für eigene Vorschläge. „Never change a running system“: Was läuft, bleibt, wenn der Nutzen nicht klar größer ist.
  1. **Zweck:** Hilft sie dem, wofür die App da ist, oder schadet sie ihm?
  2. **Risiko:** Was könnte dabei kaputtgehen (Daten, Bedienung, Offline, Updates)?
  3. **Aufwand:** Lohnt sie sich, obwohl die App dadurch komplexer wird? Geht es einfacher oder ganz ohne?

  Spricht etwas dagegen: erst kurz und ehrlich sagen und eine Empfehlung geben, dann den Nutzer entscheiden lassen. Spricht nichts dagegen: einfach machen, ohne Rückfrage.
- **Eigenes Urteil:** Nicht sofort zustimmen. Bei einem Einwand neu prüfen und begründen, auch wenn das Ergebnis „bleibt so“ heißt. „Entscheide du“ heißt: entscheiden und kurz begründen.
- **Fertig ist eine App**, wenn man sie gern öffnet, alles gleich findet, ihr vertraut und nicht mehr über sie nachdenkt. Das dann auch sagen und nicht von selbst den nächsten Umbau vorschlagen.
- **Belege vor Gefühl:** Studien und Messungen entscheiden, mit Quelle und ehrlicher Grenze. Vorher in `docs/ENTSCHEIDUNGEN.md` nachsehen: Verworfenes nicht wieder vorschlagen.
- **Nichts ungefragt entfernen:** Funktionen und gewohnte Abläufe erst nach Rückfrage streichen. Geht es um Logik oder Bedienung, bleibt das Aussehen.
- **Verlass geht vor:** Daten gehen nie verloren, alte Sicherungen bleiben lesbar, alles läuft offline. Speicherformate nur erweitern.
- **Firefox für Android:** Dort laufen die Apps, als Symbol auf dem Startbildschirm. Nichts darf nur in Chrome gehen. Wurde nur mit Chromium geprüft, das dazusagen.
- **Diktierte Nachrichten:** Namen und Fachwörter kommen oft falsch an. Sinngemäß verstehen, die Deutung kurz nennen, nur bei echter Unklarheit fragen.
- **Antworten an den Nutzer:** deutsch, kurz, einfache Wörter. Immer sagen, was geprüft ist und was nicht (das echte Handy meist nicht).
- **Sichtbare Änderungen** erst als Bild zeigen (hell, dunkel, kleines Handy), wenn sie mehr als eine Kleinigkeit sind. Geht es um Geschmack oder Logik: ein paar Entwürfe mit Empfehlung und wenige Fragen zum Antippen.
- **Git:** Oft arbeiten mehrere Chats gleichzeitig. Vor dem Anfangen und vor jedem Push `git fetch` und `origin/main` zusammenführen, nie überschreiben, nie force-push. Ein Push auf `main` geht sofort aufs Handy: nur, wenn der Nutzer es in diesem Chat erlaubt hat. Danach den Lauf in GitHub Actions abwarten und Bescheid sagen, wenn es online ist. Commits deutsch: was sich ändert und warum.
- **Öffentliches Repo:** nie echte Daten, Namen, Adressen (auch nicht von Nextcloud oder Worker), Schlüssel oder Persönliches aus Chats in Code, Tests, Bildern oder Doku.
- **Doku mitziehen:** Ändert sich eine Regel, hier den alten Satz ersetzen, keinen zweiten anhängen. Gründe und Verworfenes gehören nach `docs/ENTSCHEIDUNGEN.md`. Diese Datei bleibt unter 200 Zeilen.

## Aussehen und Texte (in allen Apps gleich)
- **Kein KI-Look, der wichtigste Wunsch:** keine Floskeln, keine Erklärtexte zur Oberfläche, keine Verläufe, Schatten, Pillen, Kästen um alles oder farbigen Balken links, keine Allerweltsschrift, kein Creme mit Terrakotta, kein Lila. Das Aussehen kommt aus der Sache der App: eigen, aber schlicht und ruhig.
- **Gleiches gleich, Verschiedenes verschieden**, im Aussehen und in den Wörtern. Jede Funktion hat genau einen Platz und einen Namen.
- **SEEV** (Salience, Effort, Expectancy, Value): Häufiges und Wichtiges auffällig und nah am Daumen, Seltenes weiter weg oder zugeklappt, alles dort, wo man es erwartet. **CRAP** (Contrast, Repetition, Alignment, Proximity) für die Anordnung.
- **Nicht überladen:** eine gefüllte Hauptaktion je Seite, höchstens ein Hinweis, nichts zweimal sagen, kein Scrollen wegen ein paar Punkten. Aber nie etwas verstecken, das der Nutzer geplant oder eingetragen hat.
- **Nichts ändert sich still:** Ein Knopf tut nur, was darauf steht. Ändert sich noch etwas mit, steht es am Knopf oder in der Rückmeldung. „Rückgängig“ statt Rückfrage. Nichts taucht plötzlich auf oder verschwindet, ohne dass man sieht, warum.
- **Keine Verwaltung:** Die App schlägt vor, der Nutzer wählt. Wenige Begriffe, keine Frage, die die App selbst beantworten kann, kein Druck durch etwas, das gerade nicht geht.
- **Belohnen statt bestrafen:** keine Tages-Serien, keine Münzen, kein Schuldgefühl, nie Rot für Versäumtes. Nichts beschönigen und nichts behaupten, was nicht stimmt.
- **Texte:** kurz, alltägliches Deutsch, keine halben Übersetzungen, kein Zuspruch. Wörter statt Zeichen: keine „→“, „…“, „·“, „✓“ und keine Gedankenstriche in der Oberfläche.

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
- Ausgefallener Stil: Tiere, flache Formen, dreifache Linien, eigene Buchstaben.

## Gestaltung: „Bahnen und Ringe“
Verbindlich ist `docs/GESTALTUNG.md`: was jedes Ding und jede Farbe bedeutet, und welches Wort für welche Sache steht. Neues zuerst dort eintragen, dann bauen.
- Nur Linien, Ringe und flache Flächen: keine Umrisse, Schatten, Verläufe oder Kästen um alles. Ein Aussehen für Tag und Nacht.
- Nachrichten im Duell stehen als weißer Streifen unter der Anzeige. Ausnahme: das erste Duell, da steht das Spiel solange still.
- Text ≥ 7:1 (Test), Tippziele ≥ 44 px, bedienbar bei 320 px Breite, `prefers-reduced-motion` beachten.
- **Platz** (auf Wunsch): Häufiges unten und groß, Seltenes weiter weg. **Bewegung** (auf Wunsch): nur, wenn sie etwas sagt, und nie zum Warten. Beide Tabellen stehen in `docs/GESTALTUNG.md`.
- **Texte:** Im Duell höchstens ein Satz auf einmal. Mehr als zehn Sekunden Lesen wird zugeklappt.

## Technik
- Vite, TypeScript strict, Canvas, kein Framework. `src/core` reine Logik ohne DOM (Tests Pflicht), `src/ui` Oberfläche.
- Die Simulation (`sim.ts`) hat keinen Zufall und keine eigene Uhr: Gleiche Züge ergeben immer dasselbe Duell. Das brauchen Vorausschau, Rat und Tests.
- Der Rückblick rechnet in einem Worker (`again.worker.ts`), damit die Ergebnisseite sofort da ist.
- Der Computergegner denkt in Scheiben je Einzelbild (`tick` mit `budget`), damit nie ein Bild zu spät kommt.
- **Werte der Tiere, Stufen und Figuren sind gemessen.** Wer an `units.ts` oder `sim.ts` dreht, lässt danach `match`, `balance`, `calibrate`, `styles`, `exams`, `entry` und `habits` laufen, trägt die Ergebnisse ein und schaut mit `people`, ob es über Wochen noch passt. Neue Tiere nur hinten an `ORDER`, daran hängen die Modelle im Spielstand.
- `KEY` und `FORMAT` nie ändern, Klarheit liest den Spielstand (`src/utils/apps.js` dort). `read` bleibt nachsichtig mit alten Ständen. Alle Apps unter `skavos.github.io` teilen sich Speicher und Cache: nur Eigenes anfassen.
- Updates werden nur auf der Startseite übernommen, nie im Duell.
- Die Studien stehen kurz auch im Spiel (`src/ui/studies.ts`), ein Test hält sie mit `docs/GRUNDLAGEN.md` gleich. Das Repo heißt mit großem B, die Adresse auch.

## Prüfen
- Vor jedem Commit: `npm test` (etwa eine Minute), `npm run build`, Verbote geprüft.
- Nach Änderungen an der Oberfläche `node tools/look.mjs`.

## Wo steht was
- `README.md`: Spielregeln, Befehle, Messwerkzeuge
- `docs/GESTALTUNG.md`: Bedeutung von Aussehen, Farben, Wörtern, Bewegung (verbindlich)
- `docs/GRUNDLAGEN.md`: Studien und was sie nicht zeigen, Messungen zur Spiellogik (ein Test liest die Links)
- `docs/ENTSCHEIDUNGEN.md`: Entscheidungen, Verworfenes, frühere Fehler. **Vor einer Änderung lesen.**
