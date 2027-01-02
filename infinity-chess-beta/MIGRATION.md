# Von der App ohne Framework zu React

Was sich gegenüber der Fassung ohne Framework geändert hat und warum. Ihr letzter Stand ist Commit `d713e01`. Wie man mit
dieser arbeitet, steht in der [README](README.md).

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
| Der Ordnername wählt Name und Vorsätze                                              | App und Beta entstehen aus demselben Code                                              |

Laufzeitpakete sind nur React, Embla (Wischen zwischen den Tabs) und Firebase, das erst bei Bedarf lädt.

## Behobene Fehler der alten App

- **B1** Ein Botzug im Hintergrund löschte die Auswahl im offenen Rätsel und lief als Animation auf dessen Brett.
- **B2** Nach einem gelösten Rätsel zeigte Browser-Zurück „Gelöst!“ über der beendeten Partie.
- **B3** Nach einem Fehler im Worker dachte der Bot für immer nach.
- **B4** Ein beschädigter Spielstand ergab eine leere Seite.
- **B5** Zwei offene Tabs überschrieben sich Kronen, Statistik, Elo, Archiv, Rätsel und Erfolge.
- **B6** Adressen wie `#constructor` ergaben eine leere Seite.
- **B7** Sekunden auf 999, dann Zeitlimit aus oder gewertet an: „Los geht’s“ tat nichts.
- **B8** In „Remis retten“ zeigte der Tipp den stärksten Zug der Partie, in den Aufgaben 9, 15, 19 und 20 (ab 0 gezählt) war das
  Remis danach oft oder immer verloren. Jetzt rechnet `features/lernen/ausweg.ts` alle Antworten bis zum Ende der Übung durch,
  auch für „Vorsprung halten“. Nur in der Aufgabe 13 übersteht kein Zug jede Antwort. Dort nimmt der Tipp den mit den wenigsten
  Widerlegungen, und der Bot findet sie nicht. Engine und Aufgaben sind unverändert. Beim Remis braucht der
  Tipp rund 0,05 statt 0,4 Sekunden.

## Gewollte Abweichungen

- „Scharfer Blick“ zählt nur noch das Blicktraining, nicht mehr das Strategie-Training. Das gilt für den angezeigten Fortschritt
  und beim Nachtragen am Anfang. Gespeichert wird wie bisher, schon verdiente Stufen bleiben.
- Die Aktionsleiste bleibt beim Schließen der Sprechblase stehen, in Partie und Rätsel. Früher rückte sie bis unter das Brett
  hoch. Damit sie auf schmalen Handys auch keine dritte Zeile bekommt, sind Abstände und Ränder der Knöpfe enger, wenn „Zum
  Fehler“ und der Tipp nebeneinanderstehen (`styles/react.css`).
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

- Redux, Router- oder Übersetzungsbibliothek, CSS-Module, Workbox, Aufteilen des Bundles (außer Firebase): mehr Teile ohne Nutzen bei dieser Größe.
- Engine in TypeScript und mehrere Worker: Das Ergebnis der Suche hängt an jeder Zeile und am Zeitlimit.
- Partie- und Rätselablauf zusammenlegen: Uhr, Blind, Wertung und Zuglimit unterscheiden sich zu sehr.
- Die laufende Partie zwischen Tabs abgleichen: Wer zuletzt schreibt, gewinnt, wie bisher.
- Spielstände zwischen Haupt-App und Betas übernehmen.

## Umstieg und Rückweg

Installierte Apps bekommen diese Fassung als gewöhnliches Update über „Aktualisieren“. Vorsätze, Schlüssel und Formate sind
gleich, alle Spielstände bleiben. Wer noch eine zwischengespeicherte alte `index.html` bekommt, landet über `src/main.js` auf
der aktuellen Seite.

Zurück geht es genauso, auch die alte Fassung liest alle Stände:

1. Den Ordner im alten Stand zurückholen, aus dem Ordner darüber:

   ```sh
   git rm -rq infinity-chess
   git checkout d713e01 -- infinity-chess
   git commit -m "Infinity Chess: back to the version without a framework"
   ```

2. Nach `main` mergen. Nichts neu bauen, der alte Stand ist vollständig. In der CI läuft seine eigene Prüfung.
3. Installierte Apps melden eine neue Version und wechseln mit „Aktualisieren“ zurück.

## Offen

- Nicht auf echten Geräten geprüft: Safari auf dem iPhone (Kneifen, Ton, Worker aus dem Cache) und die Installation auf
  Android.
