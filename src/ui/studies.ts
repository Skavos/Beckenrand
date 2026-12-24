/** What the game is built on, short enough to read. The long version is docs/GRUNDLAGEN.md, a test keeps both lists the same. */
export interface Study {
  /** What the game does because of it. */
  so: string;
  /** What was found. */
  found: string;
  /** What it does not show. */
  but?: string;
  by: string; url: string;
}
export const STUDIES: { topic: string; list: Study[] }[] = [
  { topic: 'Wie schwer', list: [
    { so: 'Du wählst, wie schwer es wird. Den Rest macht das Spiel.', found: 'In einem Lernspiel mit über 10.000 Leuten kamen leichte Aufgaben am besten an, wenn sie zugeteilt waren. Selbst gewählt durften sie mittelschwer sein.', but: 'Es ging um Rechenaufgaben.', by: 'Lomas u. a. 2017', url: 'https://repository.tudelft.nl/record/uuid:c8957097-737e-4587-9ec8-c42984c48957' },
    { so: 'Die Abzeichen passen sich nie an, damit du merkst, dass du besser wirst.', found: 'Ob ein Gegner leicht, ausgeglichen oder schwer war, änderte bei 311 Leuten nichts am Spaß. Die Forscher vermuten, dass es mehr auf spürbaren Fortschritt ankommt.', but: 'Vermutet, nicht gemessen.', by: 'Cutting u. a. 2023', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9890114' },
    { so: 'Es gibt keine feste beste Siegquote.', found: 'Die oft genannte 85-Prozent-Regel kommt aus einem Rechenmodell für Ja-Nein-Aufgaben.', but: 'Für Spiele ist sie nicht belegt.', by: 'Wilson u. a. 2019', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6831579' },
    { so: 'Du siehst deine Stärke als Verlauf.', found: 'Am tiefsten versunken waren Spieler, wenn es besser lief als nach ihrer eigenen Lernkurve erwartet.', but: 'Nur 9 Leute.', by: 'Cowley u. a. 2019', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6530424' },
    { so: 'Gegner sind ungefähr so stark wie du, damit es lange offen bleibt.', found: 'Enge Spiele machten 72 Leuten mehr Spaß als klare Siege, wegen der Spannung. 69 Prozent wollten lieber das knapp gewonnene Spiel noch einmal spielen.', by: 'Abuhamdeh u. a. 2015', url: 'https://bps.org.uk/research-digest/why-risk-losing-more-fun-easy-win' },
    { so: 'Ein 10 zu 0 sagt mehr über dich als ein 5 zu 4. So findet das Spiel nach wenigen Duellen passende Gegner.', found: 'Beim Tennis sagte eine Wertung, die auch zählt, wie deutlich jemand gewonnen hat, die nächsten Spiele besser voraus.', by: 'Angelini u. a. 2022', url: 'https://cris.unibo.it/bitstream/11585/821483/3/Weighted%20ELO%20rating%20predictions%20in%20tennis.pdf' },
    { so: 'Du fängst mit vier Tieren an und hast immer vier Karten. Neue Tiere kommen einzeln.', found: 'Im Kopf behält man etwa vier Dinge gleichzeitig.', but: 'Es ging um Merkaufgaben, nicht um Spiele.', by: 'Cowan 2001', url: 'https://pubmed.ncbi.nlm.nih.gov/11515286/' },
  ] },
  { topic: 'Besser werden', list: [
    { so: 'Der Gegner bringt oft Tiere mit, bei denen du gerade am meisten lernst.', found: 'Menschen suchen sich von selbst Aufgaben aus, bei denen sie vorankommen.', by: 'Ten u. a. 2021', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8514490' },
    { so: 'Schwieriges kommt gemischt, nicht am Stück.', found: 'Gemischtes Üben überträgt sich besser auf Neues, im Labor deutlich.', but: 'Im Alltag war der Vorteil klein und nicht gesichert. Es ging um Bewegungen.', by: 'Czyż u. a. 2024', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11349744' },
    { so: 'Kurz und regelmäßig reicht.', found: 'Bei 7.174 Spielern eines Zieltrainings brachten 30 Minuten am Tag schon 90 Prozent des Lerngewinns.', but: 'Beobachtet, kein Versuch. Es ging ums Zielen.', by: 'Listman u. a. 2021', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8720934' },
    { so: 'Wer wen schlägt, kannst du dir denken: Größere Tiere sind stärker und teurer, und ein Schwertfisch lässt den Kugelfisch platzen.', found: 'Sah in einem Spiel nichts mehr nach dem aus, was es ist, brauchten Menschen über 20 Minuten statt etwa zwei.', by: 'Dubey u. a. 2018', url: 'https://arxiv.org/abs/1802.10217' },
    { so: 'Das Spiel vergleicht dich nur mit dir selbst.', found: 'Gezieltes Üben erklärte bei Spielen wie Schach 26 Prozent der Unterschiede im Können. Der Rest hat andere Gründe.', by: 'Macnamara u. a. 2014', url: 'https://pubmed.ncbi.nlm.nih.gov/24986855/' },
    { so: 'Du wirst besser in diesem Spiel, nicht allgemein schlauer.', found: 'Training mit Denkspielen überträgt sich kaum auf anderes.', by: 'Sala und Gobet 2017', url: 'https://doi.org/10.1177/0963721417712760' },
  ] },
  { topic: 'Rückmeldung', list: [
    { so: 'Das Spiel erklärt, statt zu loben.', found: 'Über 435 Studien half Rückmeldung umso mehr, je mehr sie erklärte. Lob und Strafe allein halfen wenig.', but: 'Es ging um Schule und Lernen.', by: 'Wisniewski u. a. 2020', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6987456' },
    { so: 'Nach jedem Duell gibt es einen kurzen Rückblick.', found: 'Wer eine Aufgabe danach besprach, wurde im Schnitt etwa 25 Prozent besser als ohne.', but: 'Es ging um Arbeit und Ausbildung, nicht um Spiele.', by: 'Tannenbaum und Cerasoli 2013', url: 'https://pubmed.ncbi.nlm.nih.gov/23516804/' },
    { so: 'Der Rückblick zeigt einen Zug, der mehr gebracht hätte, und einen, der gut war.', found: 'Soldaten verbesserten sich mehr, wenn sie Fehler und Gelungenes besprachen, als wenn es nur um Fehler ging.', by: 'Ellis und Davidi 2005', url: 'https://pubmed.ncbi.nlm.nih.gov/16162059/' },
    { so: 'Steht da ein Fehler, steht da auch, was besser gewesen wäre.', found: 'Kritik nahm Leuten weniger Lust, wenn sie auch sagte, wie es besser geht. Das ergaben 79 Studien.', by: 'Fong, Übersicht', url: 'https://tdl-ir.tdl.org/handle/2152/24850' },
    { so: 'Es redet über das Duell, nicht über dich.', found: 'In mehr als einem Drittel der Fälle machte Rückmeldung schlechter, eher wenn sie auf die Person zielte.', by: 'Kluger und DeNisi 1996', url: 'https://scholars.huji.ac.il/node/1802' },
    { so: 'Jeder Zug hat sofort eine sichtbare Wirkung.', found: 'Reagierte ein Spiel schlechter auf die Eingaben, machte es 500 Leuten weniger Spaß.', but: 'Der Fragebogen dafür wurde später kritisiert.', by: 'Klimmt u. a. 2007', url: 'https://researchr.org/publication/KlimmtHF07/bibtex' },
    { so: 'Effekte bleiben klein.', found: 'Mittlere und starke Effekte kamen besser an als gar keine und als übertriebene.', by: 'Kao 2020', url: 'https://www.x-mol.com/paper/1307980428882448384' },
    { so: 'Erklärt wird im ersten Duell, ein Satz nach dem anderen. Danach lernst du beim Spielen.', found: 'Bei 45.000 Spielern halfen Anleitungen nur im schwierigsten von drei Spielen. In den einfacheren änderten sie wenig.', by: 'Andersen u. a. 2012', url: 'https://grail.cs.washington.edu/projects/game-abtesting/chi2012/' },
  ] },
  { topic: 'Glück und Belohnung', list: [
    { so: 'Manchmal treibt etwas ins Becken, manchmal liegt ein Muster am Rand. Vorher angekündigt wird es nie.', found: 'Ungewisse Belohnungen spornten mehr an als sichere, solange die Sache selbst Freude machte.', by: 'Shen, Fishbach und Hsee', url: 'https://www.chicagobooth.edu/review/uncertainty-can-improve-motivation' },
    { so: 'Es gibt keine Münzen und keine Aufgabenlisten.', found: 'Versprochene Belohnungen schwächten die eigene Lust an einer Sache.', by: 'Deci, Koestner und Ryan 1999', url: 'https://pubmed.ncbi.nlm.nih.gov/10589297' },
    { so: 'Nichts lässt sich kaufen.', found: 'Wer viel Geld für Zufallskisten ausgibt, hat öfter Probleme mit Glücksspiel.', but: 'Was davon die Ursache ist, bleibt offen.', by: 'Übersicht zu Zufallskisten', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9295209' },
  ] },
  { topic: 'Aussehen', list: [
    { so: 'Die Tiere fallen auf, das Wasser nicht. Nachrichten stehen immer an derselben Stelle.', found: 'Wohin Piloten im Cockpit schauen, ließ sich gut vorhersagen: danach, was auffällt, wie weit der Blick wandern muss, was man dort erwartet und wie wichtig es ist (SEEV).', but: 'Piloten, keine Spieler.', by: 'Wickens u. a. 2009', url: 'https://corescholar.libraries.wright.edu/isap_2009/47' },
    { so: 'Deine Tiere sind gelb, hell und schwimmen nach oben. Die vom Gegner sind dunkel und kommen herunter.', found: 'Gruppen fand man schneller, wenn sie sich in Farbe und Form unterschieden statt nur in einem davon.', by: 'Nothelfer u. a. 2017', url: 'https://visualthinking.psych.northwestern.edu/projects/redundantencoding.html' },
    { so: 'Alles ist aus Bögen und Kreisen, und es gibt nur wenige Farben.', found: 'Abgerundete Dinge gefielen Leuten auf den ersten Blick besser als spitze.', by: 'Bar und Neta 2006', url: 'https://pubmed.ncbi.nlm.nih.gov/16913943/' },
    { so: 'Auf jeder Seite steht nur, was man dort braucht.', found: 'Webseiten gefielen auf den ersten Blick besser, wenn sie nicht überladen und nur mäßig bunt waren.', by: 'Reinecke u. a. 2013', url: 'https://kgajos.seas.harvard.edu/papers/reinecke13aesthetics.pdf' },
    { so: 'Gleiches sieht gleich aus, Zusammengehöriges steht beieinander.', found: 'Kontrast, Wiederholung, Ausrichtung und Nähe (CRAP) sind Handwerksregeln aus einem Lehrbuch von Robin Williams.', but: 'Handwerk: Eine Studie, die sie prüft, ließ sich nicht finden.', by: 'Erklärung der vier Regeln', url: 'https://odp.library.tamu.edu/professionalwriting/chapter/document-design/' },
    { so: 'Was du ständig brauchst, ist groß und liegt unten. Seltenes ist weiter weg.', found: 'Mit dem Daumen traf man Knöpfe ab etwa 9 Millimetern sicher.', but: 'Das waren kleine Geräte von 2006.', by: 'Parhi u. a. 2006', url: 'https://www.microsoft.com/en-us/research/?p=155150' },
    { so: 'Knöpfe wechseln nie von selbst den Platz.', found: 'Menüs mit festen Plätzen waren schneller als Menüs, die sich nach Häufigkeit umsortierten.', by: 'Findlater und McGrenere 2004', url: 'https://www.cs.ubc.ca/labs/edapt/papers/findlater2004.pdf' },
    { so: 'Bewegung zeigt, was sich geändert hat, und hält dich nicht auf.', found: 'Bewegte Übergänge halfen, Veränderungen in Diagrammen zu verfolgen.', by: 'Heer und Robertson 2007', url: 'https://idl.uw.edu/papers/animated-transitions' },
    { so: 'Darum bewegt sich sonst wenig.', found: 'Eine Übersicht fand kaum Belege, dass bewegte Bilder besser erklären als stehende.', by: 'Tversky u. a. 2002', url: 'https://hci.stanford.edu/courses/cs448b/papers/Tversky_AnimationFacilitate_IJHCS02.pdf' },
  ] },
  { topic: 'Noch ein Duell', list: [
    { so: 'Nach einer Niederlage liegt die Revanche bereit. Knapp ist es nur, wenn es wirklich knapp war.', found: 'Knapp verlieren machte am meisten Lust weiterzuspielen, ärgerte aber auch am meisten.', but: 'Nur 60 Leute.', by: 'Larche u. a. 2016', url: 'https://link.springer.com/article/10.1007/s10899-016-9633-7' },
    { so: 'Dein Team, deine Züge, und Können entscheidet.', found: 'Wer sich in einem Spiel fähig und frei in seinen Entscheidungen fühlte, hatte mehr Freude und wollte eher weiterspielen.', by: 'Ryan, Rigby und Przybylski 2006', url: 'https://www.rochester.edu/news/printable.php?id=2719' },
    { so: 'Du sollst spielen wollen, nicht müssen.', found: 'Viel Spielen ging nur bei denen mit schlechterem Befinden einher, die sich dazu gedrängt fühlten.', by: 'Przybylski u. a. 2009', url: 'https://repository.essex.ac.uk/1605/' },
    { so: 'Keine Serien, keine Tagesziele, keine Mitteilungen.', found: 'Tägliche Belohnungen können Angst machen, etwas zu verpassen.', by: 'Frommel und Mandryk 2022', url: 'https://research-portal.uu.nl/ws/files/140472596/3549489.pdf' },
  ] },
];
