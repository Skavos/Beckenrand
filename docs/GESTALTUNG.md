# Gestaltung: „Freibad“

Alles ist ein Ding im Freibad, und jedes Ding hat genau eine Bedeutung. Neues zuerst hier einordnen. `tests/look.test.ts` und `tests/words.test.ts` prüfen die beiden Tabellen.

## Jedes Aussehen hat eine Bedeutung

| Ding | Aussehen | Bedeutung |
|---|---|---|
| Luftmatratze mit Querrippen | gelb, breit, runde Schrift | die eine Hauptaktion der Seite |
| Emaille-Schild | weiß, fester Rand | andere Möglichkeit |
| Blaues Schild | weißer Rahmen, Piktogramm | Weg zu einer anderen Seite |
| Unterstrichener Text | kein Rahmen | Ausweg, selten gebraucht |
| Stecktafel | dunkel, gerillt, schiefe Buchstaben | etwas zum Lesen |
| Zettel | weißes Papier ohne Rahmen, etwas schief | Neuigkeit, nichts zum Tippen |
| Handtuch | gestreift, Fransen, Preis oben links | ein Tier |
| Aufnäher | rund, gestickter Rand | Abzeichen |

| Farbe | Bedeutung |
|---|---|
| Gelb | meins: meine Tiere, meine Punkte, meine Wahl, mein nächster Schritt |
| Himbeer | der Gegner |
| Blasses Türkis | Puste |
| Schilderblau | Weg zu einer anderen Seite |

Gewählt heißt überall: gelb gefüllt. Tiere unterscheiden sich im Umriss, nicht in der Farbe.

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
| Muster | Aussehen eines Tiers | Skin |
| Spielstand | alles Gespeicherte | Sicherung |

## CRAP
- **Kontrast:** Fünf Schriftgrößen, jede deutlich größer als die davor. Text mindestens 7:1.
- **Wiederholung:** die Tabellen oben.
- **Ausrichtung:** eine linke Kante je Seite.
- **Nähe:** Innerhalb einer Gruppe höchstens halb so viel Abstand wie zwischen zwei Gruppen.

`node tools/look.mjs` misst Kanten, Abstände, Tippziele und Wörter je Seite im Browser.

## SEEV
Der Blick geht dorthin, wo etwas auffällt, wo der Weg kurz ist, wo man etwas erwartet und wo es sich lohnt. Für das Duell heißt das:

| Bereich | Wert | Wie oft Neues | Darum |
|---|---|---|---|
| Tiere vom Gegner vor meinem Rand | hoch | oft | himbeer auf blassem Wasser, der Startblock blinkt |
| Meine Karten und die Puste | hoch | oft | groß, direkt unter den Bahnen |
| Punkte und Zeit | mittel | selten | oben, groß genug für einen Seitenblick |
| Pause, Gesicht | gering | nie | klein, in der Ecke |
| Wasserlinien, Leinen | keiner | immer | so blass wie möglich |

`node tools/look.mjs` rechnet aus, wie stark jeder Bereich hervorsticht, und vergleicht die Reihenfolge mit dieser Tabelle. Das ist eine Rechnung, kein Versuch mit Augen.

## Was wo liegt
Häufiges unten und groß, Seltenes oben und kleiner. Der Platz ändert sich nie von selbst. Wie oft etwas gebraucht wird, ist geschätzt.

| Was | Je 100 Duelle etwa | Wo |
|---|---|---|
| Karten und Bahnen | 1.800 | unten und Mitte, Karten 122 hoch |
| Duell starten, Nächster Gegner, Revanche | 100 | im unteren Viertel, mindestens 58 hoch |
| Team, Abzeichen, Fortschritt | 5 bis 10 | unterste Reihe |
| Locker, Normal, Fordernd | 2 | oben, direkt am Gegner, denn den ändern sie |
| Einstellungen, Pause | 1 | oben rechts in der Ecke |
| Musik, Spielstand, Studien | selten | in den Einstellungen, das Seltenste zuletzt |

Links steht überall der Gegner, rechts stehst du: auf der Tafel im Duell und beim Ergebnis. Im Becken ist er oben und du unten.

## Bewegung
Jede Bewegung sagt etwas. Keine dauert länger als eine Sekunde, und jeder Knopf geht sofort. Mit „Bewegung reduzieren“ im Handy fallen alle weg.

| Bewegung | Sagt |
|---|---|
| Seite kommt von rechts, zurück von links | wo man gerade ist |
| Kreise um ein Tier auf dem Start | das ist das neue |
| Punktzahl hüpft | gerade hat jemand gepunktet |
| Buchstaben werden gesteckt | neues Ergebnis |
| Stärke zählt hoch oder runter | so viel hat sich geändert |
| Aufnäher wird aufgedrückt | geschafft |
| Tier treibt herein | gefunden |
| Balken wächst vom alten zum neuen Stand | so viel besser oder schlechter |
| Linie zeichnet sich | so lief die Zeit ab |

## Wie viel Text
Eine Seite sagt beim ersten Blick höchstens so viel, wie man in etwa zehn Sekunden liest. Mehr liegt zugeklappt oder kommt beim Antippen. Im Duell höchstens ein Satz auf einmal.
