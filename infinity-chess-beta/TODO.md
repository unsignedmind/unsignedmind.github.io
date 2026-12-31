# Was als Nächstes kommt

Jeder Abschnitt ist ein eigenes Feature für einen eigenen Chat. Erst die README lesen, dort stehen Aufbau, Beta und Release.

**So geht es:** Ein Feature aussuchen, hier den Stand auf „in Arbeit“ mit dem Branch setzen, bauen, im Browser auf
Handygröße ansehen (Deutsch und Englisch), dann als Beta zeigen. Ist es veröffentlicht, den Abschnitt löschen. Immer nur
ein Feature auf einmal. Was unter „Offen“ steht, entscheidet der Besitzer, nicht der Chat.

| Nr. | Feature               | Stand                  | Aufwand |
| --- | --------------------- | ---------------------- | ------- |
| 1   | Interaktive Lektionen | Beta, Feedback offen   | groß    |
| 2   | Aufgeben              | frei                   | klein   |
| 3   | Elo-Kurve im Profil   | frei                   | klein   |
| 4   | Ton                   | frei                   | mittel  |
| 5   | Bots mit Charakter    | frei                   | mittel  |
| 6   | Erfolge               | frei, am besten nach 2 | groß    |

## 1. Interaktive Lektionen

**Warum:** Auch geübte Spieler übersehen, wo ein Springer oder Läufer über den Rand schlägt. Lesen hilft da wenig.

**Was:** Kurze Lektionen zum Mitmachen je Figur, dazu ein Blicktraining ohne Ende mit zufälligen Stellungen. Nach jeder
Antwort zoomt das Brett so weit heraus wie nötig.

**Entschieden:** Erklärt wird mit dem Doppelgänger. Dieselbe Figur steht noch einmal vor dem Brett, und von dort führt ein
Pfeil als gewöhnlicher Zug zum Ziel. Das hilft auch ohne Zoom in einer echten Partie.
Lektionen: Rand, Läufer, Dame, Springer, Bauer, Gefahr. Keine Lektion zum Gewinnen: Die Regel ist ein Satz und steht in den
Grundregeln. Jede Lektion hat fünf Schritte, im Vordergrund steht das Verstehen. Wie schwer sie sind, wird später nachgestellt. Fragen müssen eindeutig sagen, wer schlägt: „Welche Figur kannst du mit deinem Springer schlagen?“

**Stand:** Gebaut auf dem Branch `claude/upbeat-bell-beiy9r` und als Beta zu testen. Nicht parallel in einem anderen Chat
anfangen. Nach der Freigabe veröffentlichen (README, Schritt 3 und 4) und diesen Abschnitt löschen.

**Offen:** Wie schwer die Schritte sind und ob ein Fehler im Blicktraining die Serie beenden soll.

## 2. Aufgeben

**Warum:** Eine verlorene Partie beendet man heute nur über den Umweg „Neue Partie einrichten“.

**Was:** „Partie aufgeben“ im Dialog „Optionen“ während der Partie, mit Rückfrage. Danach kommt das normale Ende mit
Rückblick. Gegen den Bot zählt es als Niederlage, auch ungewertet. Zu zweit gibt auf, wer am Zug ist.

**Einbau:**

- `engine.ende(g)` leitet das Ende allein aus dem Brett ab und wird an vielen Stellen gefragt. Deshalb gehört die Aufgabe
  in die Stellung, etwa `g.auf = 0 | 1`, und `ende` liefert dann `{ sieger, grund: 'aufgabe' }`. `kopie` muss das Feld
  mitnehmen. Ein eigener Merker in `state.partie` müsste an jeder dieser Stellen zusätzlich geprüft werden.
- Laufenden Bot, Uhr und Coach mit `brichAb()` anhalten, dann `zaehle()`, `archiviere()`, `sichern()`, `zeichne()`.
- `archiviere` speichert nur Züge. Die Aufgabe braucht ein eigenes Feld, das `spieleNach` am Ende wieder setzt. Alte
  Einträge haben es nicht.
- `gibAuf()` in `statistik/daten.js` gibt es schon, für das Ersetzen einer gewerteten Partie. Nicht doppelt zählen.
- Texte in `partie/ende.js` und `endeText` in `partie/ansicht.js` kennen nur „ruhe“ und „eine Figur“.
- Beim Aufstellen gibt es nichts aufzugeben, bevor man selbst gesetzt hat (`selbstGezogen` in `partie/rueckfrage.js`).
  Eine Aufgabe während des Aufstellens kommt nicht ins Archiv, `ende` antwortet dort heute immer mit `null`.
- Nach dem Aufgeben darf „Rückgängig“ in ungewerteten Partien wieder in die Partie führen, gezählt bleibt sie.

**Fertig, wenn:** Tests für `ende`, `kopie` und das Nachspielen aus dem Archiv da sind und eine gewertete Partie genau
einmal Elo kostet.

## 3. Elo-Kurve im Profil

**Warum:** Der Verlauf wird schon gespeichert, zu sehen ist nur der letzte Wert.

**Was:** Ein Tipp auf eine Zeile unter „Elo“ öffnet eine Seite für diesen Modus und dieses Brett: Kurve, aktueller Wert,
Bestwert, Siege, Remis, Niederlagen.

**Einbau:**

- Daten: `eloStand({ art, n }).verlauf`, höchstens 50 Werte samt Anfang, ohne Datum. Die waagrechte Achse zählt also
  Partien, nicht Tage. Mehr als „letzte 50 Partien“ darf die Beschriftung nicht versprechen.
- Eigene Route unter `profil` in `ELTERN` (`router.js`), Zeichnung als SVG ohne Bibliothek, Farben nur aus Variablen.
  Alle App-Designs prüfen, besonders das helle „Papier“.
- Nach einer einzigen Partie gibt es zwei Punkte. Ab dann zeichnen, davor den Hinweis „Noch nicht gewertet“ lassen.
- Die senkrechte Achse nicht auf wenige Punkte strecken, sonst sieht +8 wie ein Sprung aus. Mindestens 100 Elo zeigen.
- Für Screenreader reicht ein Satz mit Anfang, Ende und Bestwert.

## 4. Ton

**Was:** Kurze Klänge für Setzen, Ziehen, Schlagen, Dame, Sieg, Niederlage, Remis und gelöstes Rätsel, dazu ein leises
Ticken, wenn die Zeit knapp wird. Schalter in den Optionen der App und während der Partie. **Keine Vibration**, das ist
entschieden.

**Einbau:**

- Klänge mit Web Audio erzeugen, dann gibt es keine Dateien, keine Lizenzen und nichts zusätzlich vorzuladen. Klingt das
  zu künstlich, kurze Dateien nehmen und in `tools/release.mjs` in die Vorladeliste aufnehmen.
- Ein Modul `ui/ton.js` mit `spiele('schlag')`. Aufrufen, wo der Zug ausgeführt wird (`ziehe` in `partie/ablauf.js`,
  `fuehreRaetselzugAus`, Lektionen), nie in `zeichne()`. Das läuft auch ohne neuen Zug.
- Browser erlauben Ton erst nach einer Berührung. `AudioContext` beim ersten Tipp anlegen und nach dem Zurückkommen in
  die App `resume()` versuchen, iOS hält ihn an.
- Musik aus anderen Apps soll weiterlaufen: `navigator.audioSession.type = 'ambient'`, wo es das gibt.
- Eigener Schlüssel in `state/speicher.js`. Das Aufdecken im Blind-Modus und „Rest zufällig“ dürfen nicht zehn Klänge
  auf einmal auslösen.

**Offen:** Ist Ton von Anfang an ein? Vorschlag: ja, aber leise.

## 5. Bots mit Charakter

**Warum:** „Ich habe Grimm besiegt“ erzählt sich besser als „Bot 1600“.

**Was:** Je Elo-Schritt eine Figur mit Namen, Gesicht und einem Satz dazu. **Die Elo bleibt die Grundlage**, das ist
entschieden: Der Charakter ist nur das Gesicht zur gemessenen Stärke aus `data/botelo.js` und ändert nichts am Spiel.
Eigene Spielstile würden die Elo verschieben und müssten je Bot über Stunden neu gemessen werden (`npm run elo`). Das
wäre später ein eigener Schritt.

Vorschlag für die zehn Schritte:

| Elo  | Name     | Wer       | Satz                                   |
| ---- | -------- | --------- | -------------------------------------- |
| 400  | Piep     | Küken     | Zieht, was gerade lustig aussieht.     |
| 600  | Quentin  | Frosch    | Hüpft gern und übersieht viel.         |
| 800  | Hoppel   | Hase      | Schnell dabei, manchmal zu schnell.    |
| 1000 | Minka    | Katze     | Wartet, bis du etwas stehen lässt.     |
| 1200 | Ferdi    | Fuchs     | Vergisst selten eine gedeckte Figur.   |
| 1400 | Olga     | Eule      | Schaut einen Zug weiter als du denkst. |
| 1600 | Grimm    | Wolf      | Verzeiht keine Fehler.                 |
| 1800 | Okto     | Krake     | Hat jeden Rand im Griff.               |
| 2000 | Smilla   | Drachin   | Rechnet, während du noch schaust.      |
| 2200 | Infinity | Sternbild | Kennt kein Ende.                       |

**Einbau:**

- `data/bots.js` mit `{ elo, name, satz, bild }`, Test: zu jedem Schritt aus `BOT_ELO` gibt es genau einen Bot. Wie weit es
  geht, hängt von Modus und Brett ab (`botMax`), 2200 gibt es nur in Zufallsstart 7 × 7.
- Bilder als SVG im Stil der Figuren (`data/figuren.js`: 48 × 48, dicker Strich), lesbar bei 44 px.
- Beim Einrichten bleibt der Regler, darüber stehen Bild, Name und Satz. Die Elo bleibt immer sichtbar.
- In der Partie Bild und Name in der Leiste oben. `wer()` in `ui/beschriftung.js` liefert heute „Bot“. Die vielen Sätze mit
  „Der Bot …“ einzeln durchgehen, ein Name braucht keinen Artikel.
- Alte Partien ohne `elo` (`level`, siehe `botStaerke`) behalten „Bot“.

**Offen:** Namen und Tiere absegnen lassen, bevor zehn Bilder gezeichnet werden. Am besten erst zwei zeigen.

## 6. Erfolge

**Stand:** Regeln, Liste, Mindest-Elo und Stufen sind mit dem Besitzer abgestimmt, ein anderer Chat kann das übernehmen.
Offen ist nur, was unten unter „Offen“ steht. Für „Scharfer Blick“ zuerst Feature 1 abwarten, die Serien stehen in
`features/lernen/stand.js`.

**Warum:** Ziele auf lange Sicht. Sie sollen etwas über Spielweise erzählen, nicht nur Partien zählen.

**Nachgerechnet:** Ein Computer mit mittlerer Stärke hat Seite „Du“ gespielt, 60 Partien je Wert in den
ersten drei Zeilen, sonst 40. Die Zahlen zeigen die Größenordnung, nicht mehr. Siege in Prozent aller Partien gegen Bots mit 400 / 800 /
1200 Elo:

| Ziel (gemessen in)                                    | 5 × 5        | 6 × 6         | 7 × 7         |
| ----------------------------------------------------- | ------------ | ------------- | ------------- |
| Armee nur aus Bauern, Damen erlaubt (Armee)           | 92 / 62 / 5  | 100 / 78 / 35 | 100 / 97 / 63 |
| Nur Bauern ziehen und die Damen daraus (Klassisch)    | 43 / 28 / 7  | 77 / 55 / 30  | 65 / 50 / –   |
| Nur Bauern ziehen, nie eine Dame (Klassisch)          | 5 / 0 / 0    | 2 / 0 / 0     | 0 / 0 / –     |
| Keine Figur verloren (Klassisch)                      | 3 / 0 / 0    | 0 / 0 / 0     | 0 / 0 / –     |
| Mit nur zwei Figuren gewonnen (Klassisch)             | 13 / 23 / 33 | 0 / 8 / 8     | 0 / 3 / –     |
| Zwei Figuren Rückstand aufgeholt (Klassisch)          | 0 / 3 / 3    | 0 / 0 / 3     | 0 / 8 / –     |
| Mit dem Springer über den Rand geschlagen (Klassisch) | 40 / 33 / 38 | 30 / 30 / 38  | 48 / 43 / –   |
| Über zwei Ränder zugleich geschlagen (Klassisch)      | 20 / 20 / 18 | 35 / 33 / 18  | 35 / 38 / –   |
| Drei Schläge über den Rand (Klassisch)                | 25 / 15 / 23 | 48 / 45 / 45  | 70 / 68 / –   |
| Zwei Damen aus Bauern (Klassisch)                     | 3 / 0 / 3    | 5 / 13 / 20   | 3 / 13 / –    |
| Höchstens 6 eigene Züge (Klassisch)                   | 98 / 58 / 30 | 18 / 0 / 0    | 0 / 0 / –     |

Daraus folgt: **Nur mit Bauern geht**, sofern sie zur Dame werden dürfen. Ohne Umwandlung ist es praktisch unmöglich.
Ohne Verlust gelingt es fast nur gegen den schwächsten Bot auf 5 × 5. Der Strich heißt: nicht gemessen.

**Mindest-Elo:** Entschieden ist, dass Erfolge eine Elo-Bedingung haben können, sonst holt man sich alle beim schwächsten
Bot. Vorschlag für die Regeln dazu:

- Es gibt nur eine Untergrenze. Ein Sieg gegen einen stärkeren Bot zählt immer, eine Obergrenze würde Können bestrafen.
  Was gegen starke Bots kaum geht („Unberührt“), bekommt stattdessen keine Untergrenze.
- Die Grenze hängt am Brett, wo sich die Werte stark unterscheiden.
- Was etwas beibringen soll (erster Schlag über den Rand), hat keine Grenze.
- Gelingt es gegen einen zu schwachen Bot, sagt die App das: „Geschafft gegen 600, zählt ab 800“.

Beim Festlegen beachten: Der Computer oben gewinnt auf 5 × 5 auch gegen 1200 noch drei von vier Partien, ist also stärker
als viele Spieler. Er spielt aber nur auf Sieg und nie auf den Erfolg. Wer gegen einen schwachen Bot absichtlich Figuren
hergibt, schafft „Comeback“ viel leichter, als die Zahlen vermuten lassen. Auch deshalb die Grenze.

**Vorschlag:**

| Erfolg           | Bedingung                                                      | Zählt ab Bot-Elo       | Schwer      |
| ---------------- | -------------------------------------------------------------- | ---------------------- | ----------- |
| Grenzgänger      | Schlage zum ersten Mal über den Rand                           | egal                   | leicht      |
| Um die Ecke      | Schlage über zwei Ränder zugleich                              | egal                   | leicht      |
| Hintertür        | Schlage mit dem Springer über den Rand                         | egal                   | leicht      |
| Durchs Portal    | Schlage durch ein Portal                                       | egal                   | leicht      |
| Grenzenlos       | Drei Schläge über den Rand in einer gewonnenen Partie          | 800                    | mittel      |
| Blitzsieg        | Gewinne auf 5 × 5 in höchstens 6 Zügen                         | 1000                   | mittel      |
| Bauernarmee      | Gewinne im Armee-Modus nur mit gekauften Bauern                | 5 × 5: 800, sonst 1200 | mittel      |
| Letzte Reserve   | Gewinne mit nur noch zwei Figuren                              | 1000                   | mittel      |
| Bauernaufstand   | Gewinne in Klassisch und ziehe nur Bauern und die Damen daraus | 5 × 5: 800, sonst 1200 | schwer      |
| Comeback         | Gewinne, obwohl du zwei Figuren hinten lagst                   | 1000                   | schwer      |
| Doppelte Krönung | Zwei Bauern werden in einer gewonnenen Partie zur Dame         | 1000                   | schwer      |
| Unberührt        | Gewinne, ohne eine Figur zu verlieren                          | egal                   | sehr schwer |
| Weltreise        | Gewinne in jedem Modus auf jedem Brett (15 Siege)              | 800                    | lang        |
| Riesentöter      | Besiege gewertet einen Bot, der 400 Elo über dir steht         | eigene Elo + 400       | schwer      |
| Gipfel           | Besiege den stärksten Bot eines Modus                          | der stärkste           | sehr schwer |
| Dranbleiber      | 7, 30 und 100 Tage in Folge ein Tagesrätsel                    | –                      | lang        |
| Scharfer Blick   | 20 richtige Antworten in Folge im Blicktraining                | –                      | mittel      |

**Stufen:** Entschieden ist, dass nur manche Erfolge Stufen haben. Sinnvoll sind sie, wo dieselbe Leistung gegen stärkere
Bots oder über längere Zeit klar schwerer wird. „Weltreise“, die ersten Male, „Riesentöter“, „Gipfel“ und „Unberührt“ haben
keine. „Weltreise“ zeigt stattdessen den Fortschritt („9 von 15“).

| Erfolg                          | Bronze      | Silber      | Gold        |
| ------------------------------- | ----------- | ----------- | ----------- |
| Bauernarmee, 5 × 5              | 800         | 1000        | 1200        |
| Bauernarmee, 6 × 6              | 1000        | 1200        | 1400        |
| Bauernarmee, 7 × 7              | 1200        | 1400        | 1600        |
| Bauernaufstand, 5 × 5           | 800         | 1000        | 1200        |
| Bauernaufstand, 6 × 6 und 7 × 7 | 800         | 1200        | 1600        |
| Dranbleiber                     | 7 Tage      | 30 Tage     | 100 Tage    |
| Scharfer Blick                  | 10 in Folge | 20 in Folge | 40 in Folge |

Bei diesen Erfolgen gelten die Stufen statt der Grenze in der Tabelle oben. Es zählt die beste Stufe auf irgendeinem Brett.
Nachgemessen (Siege, in Klammern Partien): Bauernarmee 5 × 5 gegen 1000 30 % (1439), gegen 1600 auf 5 × 5 0 % (21), 6 × 6
0 % (84), 7 × 7 10 % (58). Bauernaufstand 5 × 5 gegen 1000 19 % (490), 6 × 6 gegen 1600 8 % (72), 7 × 7 gegen 1200 21 %
(29) und gegen 1600 10 % (20). Bauernarmee gegen 1400 ist geschätzt und noch zu messen.

**Einbau:**

- Regeln als reine Funktionen über die fertige Partie (`hist` und Endstellung), nicht als Zähler, verstreut über den
  Ablauf. Ob ein Zug über den Rand geht, sagt `engine.weglauf`, `null` heißt Portal.
- Dieselben Regeln laufen dann beim ersten Start über die bis zu 60 gespeicherten Partien und schreiben Verdientes gut.
  Partien, die nicht (mehr) genug verraten, zählen nicht.
- Nur gegen den Bot, ohne Coach und ohne „Rückgängig“, sonst probiert man so lange, bis es klappt. Dafür fehlt bisher ein
  Merker in der Partie, das Archiv braucht ihn auch.
- Fortschritt zeigen, wo es einen gibt („9 von 15“), und die Bedingung immer im Klartext. Anzeige im Profil, neue Erfolge
  am Ende der Partie. Das Fenster dort ist schon voll, lieber eine Zeile wie bei den Kronen.
- Test je Erfolg mit einer Partie, die ihn verdient, und einer, die knapp daneben liegt.

**Offen:**

- Gibt es Kronen für Erfolge oder nur das Abzeichen?

## Ideen ohne Entscheidung

- **Spielstand sichern und übertragen:** Alles liegt nur im Browser. Neues Handy heißt heute: alles weg.
- **Teilen:** Ergebnis der Tagesrätsel oder eine Stellung als Link.
- **Rätsel ohne Ende** aus den vorhandenen Aufgaben.

## Entschieden: nicht bauen

- Vibration.
- Etwas, wofür man Kronen ausgibt, wenn alles gekauft ist. Erst wenn das jemand erreicht.
