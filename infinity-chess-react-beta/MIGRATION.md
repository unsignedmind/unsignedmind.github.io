# Von der App ohne Framework zu React

Was sich gegenüber `../infinity-chess/` geändert hat und warum. Wie man damit arbeitet, steht in der [README](README.md).

## Ziele

- Aussehen, Texte, Bedienung und Spielstärke bleiben gleich. Was abweicht, steht unten, alles andere ist ein Fehler.
- Spielstände behalten Schlüssel und Format, in beide Richtungen.
- Klare Besitzer für jeden Zustand, damit Abläufe sich nicht gegenseitig stören und ohne Browser testbar sind.
- Offline, Installation und Update auf Knopfdruck funktionieren wie bisher, ohne eigene CI für das Ausliefern.

## Entscheidungen

| Entscheidung                                                                        | Grund                                                                                  |
| ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Engine, Daten und Stylesheets unverändert übernommen, Typen in `.d.ts` daneben      | Bot, Coach und Elo-Messung bleiben dieselben                                           |
| Kleine eigene Lager statt eines globalen Objekts                                    | Partie, Rätsel und Rückblick teilten sich Auswahl und Bewegung, daher kamen B1 und B2  |
| Unveränderliche Stellungen, `nachZug` statt `engine.mach`                           | React erkennt Änderungen, Verlauf und späte Antworten bleiben heil                     |
| Aktionen ohne React in `.ts`                                                        | `node --test` lädt sie direkt, ohne nachgebauten Browser                               |
| Ein Abbruchhelfer (`lib/lauf.ts`) für alles, was wartet                             | ersetzt fünf verschiedene Verfahren                                                    |
| Bewegung als Ereignis mit Nummer, nicht als Flag, das beim Zeichnen verbraucht wird | Zeichnen hat keine Nebenwirkung                                                        |
| Gespeichertes wird geprüft und vor jeder Änderung frisch gelesen                    | B4 und B5                                                                              |
| Der Rechner meldet Fehler, wiederholt einmal auf der Seite und lehnt dann ab        | B3                                                                                     |
| Eigener Router über den Hash mit einer typisierten Routentabelle                    | 24 Routen mit eigenen Zurück-Regeln, eine Bibliothek hülfe wenig                       |
| Vite, gehashte Dateinamen, Ausgabe mit eingecheckt                                  | GitHub Pages liefert `main` direkt aus. Import-Map und `?v=` entfallen                 |
| Service Worker selbst geschrieben, Cachename mit Prüfsumme des Inhalts              | eine Version lädt ganz oder gar nicht, zwei Releases in einer Minute stören sich nicht |
| Der Ordnername wählt Name und Vorsätze                                              | die Fassung wird ohne Codeänderung zur Haupt-App                                       |

Laufzeitpakete sind nur React und Embla (Wischen zwischen den Tabs).

## Behobene Fehler der alten App

- **B1** Ein Botzug im Hintergrund löschte die Auswahl im offenen Rätsel und lief als Animation auf dessen Brett.
- **B2** Nach einem gelösten Rätsel zeigte Browser-Zurück „Gelöst!“ über der beendeten Partie.
- **B3** Nach einem Fehler im Worker dachte der Bot für immer nach.
- **B4** Ein beschädigter Spielstand ergab eine leere Seite.
- **B5** Zwei offene Tabs überschrieben sich Kronen, Statistik, Elo, Archiv, Rätsel und Erfolge.
- **B6** Adressen wie `#constructor` ergaben eine leere Seite.
- **B7** Sekunden auf 999, dann Zeitlimit aus oder gewertet an: „Los geht’s“ tat nichts.

## Gewollte Abweichungen

- Name und Versionszeile.
- Menükarte und Tabs aktualisieren sich sofort, ein Sprachwechsel erfasst auch offene Formulare, Übungen und Lektionen.
- Fokus: Erscheinen Ergebnis oder „Gib das Gerät weiter“, liegt er auf deren Überschrift. Angetippte Knöpfe behalten ihn, wo er
  früher beim Neuaufbau verloren ging. Wird Plus oder Minus in der Armee gesperrt, geht er auf den Nachbarknopf.
- In „Vorsprung halten“ und „Remis retten“ bleibt das Brett stehen: Der Ausschnitt gleitet nach jedem Zug, statt zu springen, und
  der Fokus bleibt auf dem getippten Feld.
- Die Aktionsleiste steht nach dem Wechsel zu einem anderen Bildschirm und zurück wieder unten. Früher wirkte die letzte
  Sprechblase des Coachs nach, auch in Rätsel und Rückblick.
- Ein später Kommentar des Coachs bricht die laufende Zuganimation nicht mehr ab.
- Nach einer Folgefrage bleibt der Dialog offen. Von der Partie zum Rückblick wechselt das Bild ohne Zoom.
- Verstecktes Konfetti verschwindet aus der Seite.
- Geht beim Zeichnen etwas schief, erscheint ein Hinweis mit „Neu laden“ statt einer leeren Seite.
- React verbraucht beim Laden Zufallszahlen. Mit gleichem Startwert sagt der Bot dadurch einen anderen Spruch, Züge ändern sich
  nicht.

## Bewusst nicht gemacht

- Redux, Router- oder Übersetzungsbibliothek, CSS-Module, Workbox, Aufteilen des Bundles: mehr Teile ohne Nutzen bei dieser Größe.
- Engine in TypeScript und mehrere Worker: Das Ergebnis der Suche hängt an jeder Zeile und am Zeitlimit.
- Partie- und Rätselablauf zusammenlegen: Uhr, Blind, Wertung und Zuglimit unterscheiden sich zu sehr.
- Die laufende Partie zwischen Tabs abgleichen: Wer zuletzt schreibt, gewinnt, wie bisher.
- Spielstände aus der Haupt-App in die Beta übernehmen.
- Die Fehler B1 bis B7 in `../infinity-chess/` beheben.

## Offen

- **B8**, wie in der alten App: In „Remis retten“ zeigt der Tipp den stärksten Zug, nicht den, der das Remis rettet. In den
  Aufgaben 15, 19 und 20, je nach Rechenzeit auch 9 (gezählt ab 0), verliert, wer ihm folgt. Lösbar sind sie. Dazu gibt es einen
  `todo`-Test in `tests/lernen.test.ts`.
- Nicht auf echten Geräten geprüft: Safari auf dem iPhone (Kneifen, Ton, Worker aus dem Cache) und die Installation auf
  Android.
