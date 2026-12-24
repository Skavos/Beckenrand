# Gestaltung: „Bahnen und Ringe“

Alles entsteht aus zwei Dingen: drei parallelen Linien wie Schwimmleinen und Ringen wie im Wasser. Daraus sind die Schrift, die Tiere, die Abzeichen und die Bewegungen gemacht. Flache Formen aus Kreisen und Bögen, keine Umrisse, keine Schatten, keine Verläufe. Vorbilder: der Vorspann von „Catch Me If You Can“ (flache Figuren, Linien bis zum Bildrand) und die Plakate der Olympischen Spiele von Mexiko 1968 (Linien, die weiterlaufen) und München 1972 (klare Zeichen).

Neues zuerst hier einordnen. `tests/look.test.ts` und `tests/words.test.ts` prüfen die beiden Tabellen.

## Jedes Aussehen hat eine Bedeutung

| Aussehen | Bedeutung | Im Code |
|---|---|---|
| Gelbe Schwimmbahn mit Innenlinien | die eine Hauptaktion der Seite | `.go` |
| Weißer Umriss | andere Möglichkeit | `.plate` |
| Zeichen über Wort, kein Rahmen | Weg zu einer anderen Seite | `.way` |
| Unterstrichener Text | Ausweg, selten gebraucht | `.link` |
| Weißer Streifen mit dunkler Schrift, eckig | Neuigkeit, nichts zum Tippen | `.note`, `.new` |
| Blaue Kachel mit Preis oben links | ein Tier zum Auswählen, sie füllt sich mit Puste | `.card` |
| Überschrift mit drei Linien bis zum Rand | ein neuer Abschnitt beginnt | `.lanes` |
| Scheibe | Punkte, Puste, Preis: etwas, das man zählt | |
| Drei Ringe | Abzeichen. Um ein Tier im Wasser: dieses meine ich | |
| Gelbe Linie | gewählt | |

| Farbe | Bedeutung |
|---|---|
| Gelb mit Orange | meins: meine Tiere, meine Punkte, meine Wahl, mein nächster Schritt |
| Indigo mit Koralle | der Gegner |
| Blasses Türkis | Puste |
| Weiß als Fläche | Neuigkeit |

Meine Tiere sind heller als das Wasser, die vom Gegner dunkler. So lassen sie sich auch ohne Farbensehen auseinanderhalten. Untereinander unterscheiden sich Tiere im Umriss, nicht in der Farbe.

## Stärke muss man sehen können
- **Größe ist der Preis.** Je teurer ein Tier, desto größer liegt es im Wasser (`SCALE`, Test).
- **Das größere Tier gewinnt.** Ausnahmen gibt es nur, wo man sie erwartet, und jede steht beim Tier: Ein Schwertfisch lässt den Kugelfisch platzen, vier Enten sind zu viele für einen Hai (`PREY`, Test). Ein neues Tier darf keine Paarung mitbringen, die man auswendig lernen müsste.
- Wer eine Karte wählt, sieht Ringe um die Gegner, die sie aufhält. Nach drei Mal kennt man das Paar, dann bleiben sie weg.

## Eine Sache, ein Wort

| Wort | Meint | Nicht |
|---|---|---|
| Duell | einmal 90 Sekunden | Runde, Spiel, Match |
| Gegner | die Person am anderen Rand | ihre Tiere |
| Tier | alles, was man ins Wasser setzt | Badetier, Figur |
| Team | die sechs, die mitkommen | |
| Nicht im Team | die übrigen | Liege, Bank |
| Bahn | eine der drei Bahnen, immer „auf“ | „in“ der Bahn |
| Puste | womit man Tiere bezahlt | Luft, Energie |
| Stark gegen | hält dieses Tier allein auf | kontert, hält dagegen |
| Aufhalten | es kommt nichts durch | abwehren |
| Bremsen | wird langsamer, kommt aber durch | aufhalten |
| Stärke | die Zahl für das Können | Level, Rating |
| Abzeichen | die festen Aufgaben beim Schwimmlehrer | Prüfung |
| Schatten | das eigene Ich von früher | |
| Rückblick | was im Duell den Ausschlag gab | Analyse, Lektion |
| Vorteil | Punkte, dazu was Tiere im Becken und Puste noch wert sind | Führung, Bilanz |
| Diesmal, Im Duell | der neue Versuch ab der Stelle und das, was vorher war | jetzt, damals |
| Muster | Aussehen eines Tiers | Skin |
| Spielstand | alles Gespeicherte | Sicherung |

## CRAP
- **Kontrast:** Fünf Schriftgrößen, jede deutlich größer als die davor. Große Worte in den eigenen Linienbuchstaben (`lettering.ts`). Text mindestens 7:1.
- **Wiederholung:** die Tabellen oben.
- **Ausrichtung:** eine linke Kante je Seite.
- **Nähe:** 40 Punkte zwischen Abschnitten, innerhalb höchstens halb so viel.

`node tools/look.mjs` misst Kanten, Abstände, Tippziele und Wörter je Seite im Browser.

## SEEV
Der Blick geht dorthin, wo etwas auffällt, wo der Weg kurz ist, wo man etwas erwartet und wo es sich lohnt. Für das Duell heißt das:

| Bereich | Wert | Wie oft Neues | Darum |
|---|---|---|---|
| Tiere vom Gegner vor meinem Rand | hoch | oft | dunkel mit Koralle auf Blau, mein Rand blinkt |
| Meine Karten und die Puste | hoch | oft | groß, direkt unter den Bahnen |
| Punkte und Zeit | mittel | selten | oben, groß genug für einen Seitenblick. Die letzten zehn Sekunden stehen groß und blass im Wasser |
| Puste vom Gegner | mittel | oft | kleine Scheiben unter den Punkten |
| Pause, Gesicht | gering | nie | klein, in der Ecke |
| Ringe im Wasser, Leinen | keiner | immer | fast so hell wie das Wasser |

`node tools/look.mjs` rechnet aus, wie stark jeder Bereich hervorsticht, und vergleicht die Reihenfolge mit dieser Tabelle. Das ist eine Rechnung, kein Versuch mit Augen.

## Was wo liegt
Häufiges unten und groß, Seltenes oben und kleiner. Der Platz ändert sich nie von selbst. Wie oft etwas gebraucht wird, ist geschätzt.

| Was | Je 100 Duelle etwa | Wo |
|---|---|---|
| Karten und Bahnen | 1.800 | unten und Mitte, Karten 124 hoch |
| Duell starten, Nächster Gegner, Revanche | 100 | im unteren Viertel, mindestens 54 hoch |
| Team, Abzeichen, Fortschritt | 5 bis 10 | unterste Reihe |
| Locker, Normal, Fordernd | 2 | oben, direkt am Gegner, denn den ändern sie |
| Einstellungen, Pause | 1 | oben rechts in der Ecke |
| Musik, Spielstand, Studien | selten | in den Einstellungen, das Seltenste zuletzt |

Links steht überall der Gegner, rechts stehst du: über dem Becken und beim Ergebnis. Im Becken ist er oben und du unten.

## Bewegung
Jede Bewegung sagt etwas. Keine dauert länger als eine Sekunde, und jeder Knopf geht sofort. Mit „Bewegung reduzieren“ im Handy fallen alle weg.

| Bewegung | Sagt |
|---|---|
| Drei Bögen hinter einem Tier | es schwimmt, und wohin |
| Ein Tier wird von vorn her blass | so viel hält es noch aus |
| Punkte fliegen nach oben zur Scheibe, sie nickt | gerade hat jemand gepunktet |
| Ein Ring in der Farbe des Siegers läuft über alles | das Duell ist vorbei, und wer gewonnen hat |
| Seite kommt von rechts, zurück von links | wo man gerade ist |
| Ringe um ein Tier auf dem Start | das ist das neue |
| Stärke zählt hoch oder runter | so viel hat sich geändert |
| Abzeichen wird aufgedrückt | geschafft |
| Tier treibt herein | gefunden |
| Balken wächst vom alten zum neuen Stand | so viel besser oder schlechter |
| Linie zeichnet sich | so lief die Zeit ab |

Die Lichtringe im Wasser bewegen sich kaum merklich. Das ist die einzige Bewegung ohne Aussage.

## Wie viel Text
Eine Seite sagt beim ersten Blick höchstens so viel, wie man in etwa zehn Sekunden liest. Mehr liegt zugeklappt oder kommt beim Antippen. Im Duell höchstens ein Satz auf einmal.
