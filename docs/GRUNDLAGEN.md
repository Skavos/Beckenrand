# Warum Beckenrand so gebaut ist

Zu jeder Entscheidung steht hier der Grund, mit Quelle und mit dem, was die Quelle nicht zeigt. Die kurze Fassung steht im Spiel unter Einstellungen, Studien zum Spiel (`src/ui/studies.ts`). Ein Test hält beide Listen gleich.

## Schwierigkeit
- **Du wählst Locker, Normal oder Fordernd, den Rest macht das Spiel.** In einem Mathespiel mit über 10.000 Teilnehmern motivierte es am meisten, wenn zugeteilte Aufgaben leicht waren. Selbst gewählt durften sie mittelschwer sein. Knappe Spiele kamen gut an. ([Lomas u. a. 2017](https://repository.tudelft.nl/record/uuid:c8957097-737e-4587-9ec8-c42984c48957))
- **Ziel sind 75, 62 oder 48 % Siege**, nach Niederlagen kurz mehr. Die bekannte „85-%-Regel“ ist ein Rechenmodell für einfache Ja-Nein-Aufgaben, keine Messung an Spielern. ([Wilson u. a. 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6831579))
- **Anpassung allein macht keinen Spaß.** In einem Versuch mit 311 Leuten änderte die Schwierigkeit den Spaß nicht. Die Autoren vermuten, dass es mehr auf spürbaren Fortschritt oder Neugier ankommt. Gemessen haben sie das nicht. ([Cutting u. a. 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC9890114)) Darum gibt es **Abzeichen, die sich nie anpassen**, und den Schatten.
- Flow kam in einer kleinen Studie (9 Leute) dann, wenn jemand besser war als seine eigene Lernkurve. ([Cowley u. a. 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6530424))
- **Eng ist spannender als klar gewonnen.** In einem Versuch mit 72 Leuten machten enge Spiele mehr Spaß als hohe Siege, obwohl man sich beim hohen Sieg besser fühlte. Der Grund war die Spannung. ([Abuhamdeh u. a. 2015](https://scholar.usuhs.edu/en/publications/enjoying-the-possibility-of-defeat-outcome-uncertainty-suspense-a/)) Nur die Zusammenfassung gelesen.
- **Einfach anfangen, dann mehr.** Vier Tiere am Anfang, vier Karten auf der Hand: Etwa so viele Dinge behält man gleichzeitig im Kopf, gemessen an Merkaufgaben. ([Cowan 2001](https://pubmed.ncbi.nlm.nih.gov/11515286/)) Neue Tiere kommen einzeln, frühestens nach zwei Duellen. Eine Studie, die „nach und nach“ gegen „alles auf einmal“ in Spielen direkt vergleicht, habe ich nicht gefunden.

## Lernen
- **Geübt wird, wo gerade am meisten zu holen ist.** Menschen suchen sich von selbst Aufgaben, bei denen sie Fortschritt machen. ([Ten u. a. 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8514490)) Das Modell in `skills.ts` schätzt je Tier, wie oft du es aufhältst, `director.ts` wählt danach.
- **Gemischt statt am Stück.** Wechselndes Üben überträgt sich besser, im Labor deutlich (0,75), im Alltag schwach (0,34, nicht gesichert). ([Czyż u. a. 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11349744))
- **Kurz und regelmäßig reicht.** Bei 7.174 Spielern eines Zieltrainings brachten 30 Minuten am Tag schon 90 % des Lerngewinns, nach etwa einer Stunde kam nichts mehr dazu. Beobachtet, kein Versuch. ([Listman u. a. 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8720934))
- Übertragung auf anderes, etwa Intelligenz, ist nicht zu erwarten. Besser wirst du in diesem Spiel. ([Sala & Gobet 2017](https://doi.org/10.1177/0963721417712760))

## Rückmeldung
- **Erklären statt loben.** Über 435 Studien half Rückmeldung umso mehr, je mehr Information sie enthielt: Lob oder Strafe 0,24, richtig oder falsch 0,46, mit Erklärung 0,99. Schule, nicht Spiele. ([Wisniewski u. a. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC6987456)) Darum „stark gegen Hai“ beim Setzen und eine Schlüsselszene nach dem Duell.
- **Über die Sache, nicht über die Person.** In mehr als einem Drittel der Fälle verschlechterte Rückmeldung die Leistung, eher wenn sie auf die Person zielte. ([Kluger & DeNisi 1996](https://scholars.huji.ac.il/node/1802))
- **Sofort.** Wer merkt, dass das Spiel auf ihn reagiert, hat mehr Freude daran (500 Leute). Der Fragebogen dafür wurde später kritisiert (Ballou u. a. 2021). ([Klimmt u. a. 2007](https://researchr.org/publication/KlimmtHF07/bibtex))
- **Wahr.** Kein Satz ist geraten: Wer wen aufhält, wird durchgespielt (`match.ts`), jeder Rat aus genau der Lage geprüft (`lesson.ts`). Tests halten das fest.
- **Kaum Anleitung.** Bei 45.000 Spielern halfen Anleitungen nur im schwierigsten von drei Spielen (bis zu 29 % längere Spielzeit), in den zwei einfacheren kaum. ([Andersen u. a. 2012](https://grail.cs.washington.edu/projects/game-abtesting/chi2012/)) Darum fünf kurze Sätze im ersten Duell, jeder in dem Moment, in dem er zählt, und danach keine mehr.
- **Maß halten.** Zu viele Effekte schadeten so wie gar keine. ([Kao 2020](https://www.x-mol.com/paper/1307980428882448384))

## Glück und Belohnung
- **Ungewisse Belohnungen spornen mehr an**, wenn die Sache selbst Freude macht. ([Shen, Fishbach & Hsee](https://www.chicagobooth.edu/review/uncertainty-can-improve-motivation)) Darum treibt manchmal etwas ins Becken, und manchmal liegt ein Muster am Rand. Unangekündigt, ohne Vorteil, nie käuflich.
- **Versprochene Belohnungen schwächen die eigene Lust.** ([Deci, Koestner & Ryan 1999](https://pubmed.ncbi.nlm.nih.gov/10589297)) Darum keine Münzen, keine Aufgabenlisten.
- Käufliche Zufallskisten hängen mit Glücksspielproblemen zusammen. ([Übersicht](https://pmc.ncbi.nlm.nih.gov/articles/PMC9295209))
- Abzeichen sind ohne Glück, sonst wäre das Abzeichen nichts wert.

## „Noch ein Duell“
- **Knapp verlieren** löst den stärksten Wunsch weiterzuspielen aus, ärgert aber auch am meisten (60 Leute). ([Larche u. a. 2016](https://link.springer.com/article/10.1007/s10899-016-9633-7)) Hier ist ein knappes Ergebnis immer echt, nie gestellt, und die Revanche liegt daneben.
- **Wollen statt müssen.** Viel Spielen ging nur bei denen mit schlechterem Befinden einher, die sich gedrängt fühlten. ([Przybylski u. a. 2009](https://repository.essex.ac.uk/1605/)) Tägliche Belohnungen erzeugen die Angst, etwas zu verpassen. ([Frommel & Mandryk 2022](https://research-portal.uu.nl/ws/files/140472596/3549489.pdf)) Darum: keine Serien, keine Tagesziele, keine Mitteilungen, nichts verfällt, jedes Duell hat ein klares Ende.

## Aussehen
- **SEEV** sagt voraus, wohin jemand schaut: was auffällt, wie weit der Blick wandern muss, was man dort erwartet, wie viel es wert ist. Bei Piloten in einem nachgebauten 747-Cockpit traf das die Verteilung der Blicke gut (Korrelation 0,85). Nur die Zusammenfassung gelesen, und es sind Piloten, keine Spieler. ([Wickens u. a. 2009](https://corescholar.libraries.wright.edu/isap_2009/47))
- **CRAP** (Kontrast, Wiederholung, Ausrichtung, Nähe) kommt aus dem Lehrbuch von Robin Williams. Das ist Handwerk: Eine Studie, die es prüft, ließ sich nicht finden. ([Erklärung](https://odp.library.tamu.edu/professionalwriting/chapter/document-design/))
- **Häufiges groß und nah, Seltenes weiter weg.** Mit dem Daumen reichten Ziele von 9,2 mm. ([Parhi u. a. 2006](https://www.microsoft.com/en-us/research/?p=155150)) Auf dem Handy des Nutzers sind das etwa 54 Bildpunkte: So groß ist alles, was man in jedem Duell braucht. Seltenes hat mindestens 44.
- **Feste Plätze.** Menüs mit festen Plätzen waren schneller als solche, die sich nach Häufigkeit umsortierten. ([Findlater & McGrenere 2004](https://www.cs.ubc.ca/labs/edapt/papers/findlater2004.pdf)) Darum ist die Reihenfolge einmal festgelegt und ändert sich nie von selbst.
- **Bewegung nur mit Aussage.** Bewegte Übergänge halfen, Veränderungen in Diagrammen zu verfolgen. ([Heer & Robertson 2007](https://idl.uw.edu/papers/animated-transitions)) Zum Erklären brachte Bewegung in einer Übersicht kaum etwas. ([Tversky u. a. 2002](https://hci.stanford.edu/courses/cs448b/papers/Tversky_AnimationFacilitate_IJHCS02.pdf)) Darum zeigt jede Bewegung etwas, das sich geändert hat, und keine hält auf. Liste in `GESTALTUNG.md`.
- Was daraus im Spiel folgt, steht in [`GESTALTUNG.md`](GESTALTUNG.md).
- Musik aus dem Kioskradio: auf dem Start normal, im Duell leiser und dumpfer, damit die Geräusche durchkommen.

## Über Wochen durchgespielt
Sechs erfundene Leute, je 120 Duelle (`tools/people.ts`): Neuling, Taktiker, Schneller, Selten da, Lernt kaum, Mit Pause. Das sind Annahmen und keine Menschen. Sie zeigen, ob die Regeln halten, nicht ob es Spaß macht.

| Frage | Ergebnis |
|---|---|
| Siege | Normal 64 bis 76 %, Fordernd 56 bis 60 %, Locker 71 bis 87 % |
| Niederlagen am Stück | höchstens vier, das ist selten |
| Führung wechselt noch nach Sekunde 60 | in etwa jedem dritten Duell |
| Tiere | nach 5 Duellen sechs, nach 20 acht bis neun, nach 40 alle zwölf |
| Seepferdchen | nach 13 bis 23 Duellen |
| Seeräuber | nach 43 bis 75 Duellen, „Lernt kaum“ später |
| Nach 35 Tagen Pause | 60 bis 64 % Siege in den nächsten zwölf Duellen |

Dabei gefunden und behoben:
- „Ist jetzt machbar“ kam zu früh. Der Schwimmlehrer hat immer dieselben guten Tiere und war dadurch stärker als angenommen. Jetzt ist jedes Abzeichen mit genau seinem Team gemessen.
- Zwischen Seepferdchen und Bronze lagen etwa 90 Duelle ohne Ziel. Dazwischen gibt es jetzt den Seeräuber.

Knapp auf einen Punkt geht nur etwa jedes siebte Duell aus. Das bleibt so: Ein enges Ergebnis ließe sich nur erzwingen, und gestellt wird hier nichts.

## Geprüft und verworfen
- Rhythmusspiel: Android gibt Ton zu spät aus.
- NCS-Musik: braucht in Spielen eine Lizenz.
- Feste Listen „gut gegen, schlecht gegen“: stimmten zum Teil nicht, werden jetzt ausgerechnet.
- „Krake, stark hinter anderen“: über 900 Paarungen kein Vorteil, der Satz ist raus.
