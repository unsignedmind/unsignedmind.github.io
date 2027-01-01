# Was als Nächstes kommt

Jeder Abschnitt ist ein eigenes Feature für einen eigenen Chat. Erst die README lesen, dort stehen Aufbau, Beta und Release.

**So geht es:** Ein Feature aussuchen, hier den Stand auf „in Arbeit“ mit dem Branch setzen, bauen, im Browser auf
Handygröße ansehen (Deutsch und Englisch), dann als Beta zeigen. Ist es veröffentlicht, den Abschnitt löschen. Immer nur
ein Feature auf einmal. Was unter „Offen“ steht, entscheidet der Besitzer, nicht der Chat.

| Nr. | Feature | Stand                                       | Aufwand |
| --- | ------- | ------------------------------------------- | ------- |
| 4   | Ton     | in Arbeit (`claude/gracious-darwin-83rajo`) | mittel  |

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

**Entschieden:** Ton ist von Anfang an ein, Lautstärke mittel. Züge über den Rand haben einen eigenen Klang, die Niederlage
ist ein ruhiger Akkord. Die Bots bekommen keine Töne.
Steht das iPhone auf lautlos, bleibt das Spiel stumm, ein Hinweis in den Optionen sagt das.

**Stand:** Gebaut. Offen ist, welcher von drei Klängen es fürs Ziehen wird, eingebaut ist Holz. Dann die Beta auf dem iPhone
testen.

## Ideen ohne Entscheidung

- **Spielstand sichern und übertragen:** Alles liegt nur im Browser. Neues Handy heißt heute: alles weg.
- **Teilen:** Ergebnis der Tagesrätsel oder eine Stellung als Link.
- **Rätsel ohne Ende** aus den vorhandenen Aufgaben.

## Entschieden: nicht bauen

- Vibration.
- Töne oder Stimmen für die Bots. Erzeugte Tierlaute, verspielte Töne und menschliche Stimmen aus Sprachsynthese hat der
  Besitzer angehört und verworfen.
- Kronen für Erfolge. Es gibt nur das Abzeichen.
- Etwas, wofür man Kronen ausgibt, wenn alles gekauft ist. Erst wenn das jemand erreicht.
