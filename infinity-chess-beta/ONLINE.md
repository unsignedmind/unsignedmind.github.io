# Online spielen

Vertrag zwischen Datenbank, App und den Agents, die daran bauen. Pfade, Felder und Fristen gelten, bis sie hier geändert werden.
Die Typen stehen in `src/state/online.ts`, die Schnittstellen in `src/online/vertrag.ts`, alles, was App und Regeln gleich
rechnen müssen, in `src/online/protokoll.ts`.

**Stand:** Gerüst mit Platzhaltern. Ohne Konfiguration in `src/online/konfig.ts` ist Online aus. Mit (A) Markiertes ist eine
Annahme, die der Nutzer noch nicht bestätigt hat.

## Grundsätze

- Firebase Auth (E-Mail mit Passwort, Google) und Realtime Database im Spark-Tarif. Kein eigener Server, keine Push-Nachrichten.
  Wer nicht hinschaut, erfährt erst beim Öffnen der App, dass er dran ist.
- Nur `src/online/firebase/` kennt Firebase und wird nur mit `import(…)` geladen (Test in `tests/projekt.test.js`). Der eigene Teil
  hat rund 65 kB gepackt und lädt erst, wenn jemand angemeldet ist oder Online öffnet. Der Service Worker legt ihn trotzdem mit
  ab: Nach einem Release gibt es die alte Datei auf GitHub Pages nicht mehr.
- Zum Spielen braucht man Konto und Benutzernamen. Eine Einladung ansehen geht ohne.
- **Die eigene Seite ist in der App immer 0 und steht unten.** In der Datenbank ist 0 der Ersteller. Der Gast spiegelt alles
  beim Lesen und Schreiben (`src/online/spiegel.ts`). Beide sehen sich deshalb als Hell, Texte sagen „Du“ und den Namen, nicht
  Hell oder Dunkel. Statt „Du spielst Dunkel“ zeigt die Einladung, wer zuerst zieht.
- Eine Online-Partie hat in `Einstellung` `sp: 3` und `online: {pid, gegner}`. Sie liegt in `onlineLager`, nie in `partieLager`:
  Dort bleibt die laufende Bot-Partie. Statistik, Bot-Elo und Erfolge zählen nur `sp: 1`.
- Zeiten sind Serverzeit in ms, geschrieben mit `serverTimestamp()` und in den Regeln mit `=== now` geprüft.

## Datenmodell

```
namen/$klein                 uid                       Index, klein geschrieben, macht Namen eindeutig
profil/$uid                  {name, seit}
wertung/$uid/$brett          Netzwertung               $brett wie klassisch-5, fehlt vor der ersten Partie (800)
wertung/$uid/serie           Siegesserie               über alle Bretter
spieler/$uid/laufend/$pid    {seite, am}
spieler/$uid/fertig/$pid     FertigeOnlinepartie       indexOn am und gegner
spieler/$uid/angebote/$pid   {von, am}                 Revanche, schreibt der Gegner
einladungen/$code            {pid, von, bis}
partien/$pid                 Netzpartie                $pid von push()
  kopf  gast  bereit/$seite  stand  zuege/$n  remis  behauptung  ergebnis  revanche
verdeckt/$pid/$seite         Verdeckt                  Armee oder Blind-Aufstellung

konto/$uid                   Kontostand                Kronen, Waren, Auswahl, Statistik und Bot-Elo
buchungen/$uid/$id           {kronen, am, nr}          jede genau einmal
botpartien/$uid/$id          {am, d}                   $id ist <gerät>-<archiv-id>, indexOn am
fortschritt/$uid             Fortschritt               Erfolge, Reise, Rätsel, Lektionen, Bestwerte
```

E-Mail-Adressen stehen nirgends. Leere Listen und `null` kennt die Datenbank nicht, fehlende Felder sind der Normalfall.
`zuege` kann als Liste oder Objekt ankommen.

### Wer was lesen und schreiben darf

| Pfad                                              | Lesen                                       | Schreiben                                                                                                                             |
| ------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `namen/$klein`                                    | jeder, nur einzeln                          | Besitzer, zusammen mit `profil`, nur wenn frei. `$klein === name.toLowerCase()`                                                       |
| `profil/$uid`                                     | jeder, nur einzeln                          | Besitzer, einmal anlegen und ganz löschen. Umbenennen gibt es nicht                                                                   |
| `wertung/$uid`                                    | Angemeldete                                 | nur im selben Schreibvorgang wie `ergebnis` einer Partie mit `$uid`, siehe Wertung. Der Besitzer darf beim Löschen des Kontos löschen |
| `spieler/$uid`                                    | Besitzer                                    | Besitzer. `angebote/$pid` legt der Ersteller einer Partie mit `kopf.fuer === $uid` an                                                 |
| `einladungen/$code`                               | jeder, nur einzeln, nie als Liste           | Ersteller, wenn der Code frei oder abgelaufen ist, passend zu `kopf`. Löschen: Ersteller oder der Gast beim Beitritt                  |
| `partien/$pid/kopf`                               | jeder, der `$pid` kennt                     | Ersteller, einmal. Ganz löschen, solange `gast` fehlt                                                                                 |
| `partien/$pid`                                    | beide Spieler                               | je Feld, siehe Ablauf. Nach `ergebnis` nur noch `revanche`                                                                            |
| `verdeckt/$pid/$seite`                            | eigene Seite; fremde, sobald beide `bereit` | eigene Seite, einmal, zusammen mit `bereit/$seite`                                                                                    |
| `konto`, `buchungen`, `botpartien`, `fortschritt` | Besitzer                                    | Besitzer, siehe Abgleich                                                                                                              |

Leserechte vererben sich nach unten. Deshalb liegt `verdeckt` nicht unter `partien`.

## Partie

1. **Erstellen** (ein Schreibvorgang): `partien/$pid/kopf`, `einladungen/$code`, `spieler/$uid/laufend/$pid`. Höchstens 20 laufende
   Partien, das prüft nur die App. Der Ersteller legt auch fest, was Zufall ist: `start` bei „Zufall“, `b` im Modus zufall, `felder`
   in sonder. Ist der Code vergeben, würfelt er neu.
2. **Beitreten**: Code lesen, `kopf` lesen, Einladung zeigen. Dann in einem Vorgang `gast`, eigenes `laufend`, Code löschen und
   außer bei armee und blind `stand` aus `anfangsstand`. Nur wenn `gast` fehlt, `bis` nicht vorbei ist, es nicht die eigene Partie
   ist und `fuer` passt.
3. **Verdecktes** (armee, blind): Jeder schreibt `verdeckt/$pid/$seite` und `bereit/$seite`, der Ersteller auch schon vor dem
   Beitritt. Sind beide bereit, liest jeder das des Gegners, prüft es und schreibt `stand`; der Zweite wird abgelehnt, das ist
   in Ordnung. In blind stehen damit alle Figuren, `zuege` beginnt erst mit dem ersten richtigen Zug.
4. **Ziehen** (ein Vorgang): `zuege/$n` und `stand` aus `standNach`. Die Regeln rechnen `standNach` nach und erzwingen so auch beim
   Aufstellen die Reihenfolge. Ob der Zug erlaubt ist, prüfen beide Apps mit der Engine. Ein Zug ist nie änderbar.
5. **Ende**, siehe unten. Danach bucht jede App die Kronen, schreibt `fertig`, legt die Partie ins lokale Archiv und löscht
   zuletzt `laufend`. Alles darf mehrfach laufen, ein Absturz dazwischen schadet nicht.
6. **Revanche**: neue Partie mit `fuer` und `vorige` statt Code, dazu einmalig `revanche` an der alten und `angebote` beim Gegner.
   Gibt es `revanche` schon, tritt man dort bei. Zuerst zieht, wer vorher nicht zuerst zog.

**Rest zufällig** merkt sich die App in `geraet.rest`: Sie setzt dann bei jedem eigenen Zug eine zufällige Figur. Es sind gewöhnliche
Setzzüge, der Gegner setzt dazwischen weiter. Coach und Rückgängig gibt es nicht.

**Ohne Netz**: Ein eigener Zug steht vor dem Senden in `geraet.zuege[pid]` mit Platz `n`, eine Aufstellung in `geraet.aufbau[pid]`. Nach dem Verbinden, auch nach einem
Neustart, geht er noch einmal raus. Steht an Platz `n` schon derselbe Zug, war er angekommen; steht dort ein anderer, kam er von
einem zweiten Gerät und der eigene verfällt. Wegen des festen Platzes kann keiner doppelt zählen. Remis, Aufgeben und Anspruch
brauchen Netz.

**Fehler**: Ist ein Zug, eine Armee, eine Aufstellung oder der Kopf laut Engine unmöglich, zeigt die App `regelwidrig` und bietet
an, die Partie ohne Wertung zu beenden (`strittig`). Passt `kopf.v` nicht, geht nur Ansehen, mit Hinweis auf das Update.
`PROTOKOLL` steigt mit jeder Änderung am Ablauf und an den Spielregeln der Engine.

### Ende und Wertung

| Grund             | Wer schreibt `ergebnis`                                                 | Gilt                                                 |
| ----------------- | ----------------------------------------------------------------------- | ---------------------------------------------------- |
| `aufgabe`         | wer aufgibt                                                             | sofort                                               |
| `einigung`        | wer das Angebot des anderen annimmt, solange `stand.n - remis.bei <= 1` | sofort                                               |
| `figuren`, `ruhe` | nach `behauptung`: der andere, wenn seine Engine dasselbe sagt          | sofort, sonst darf es der Behauptende ab `gueltigAb` |
| `zeit`            | der Wartende ab `anspruchAb`                                            | sofort                                               |
| `abbruch`         | jeder, solange nicht beide einmal gezogen haben (`!zaehlt(stand)`)      | sofort, ohne Wertung                                 |
| `strittig`        | wer eine fremde `behauptung` oder einen fremden Zug ablehnt             | sofort, ohne Wertung                                 |

`behauptung` steht im selben Vorgang wie der letzte Zug und hält die Partie an. Wer verloren hat, darf das Ergebnis gleich selbst
eintragen. Remis bietet man einmal je Stellung an, `nein` setzt der andere.

Wer `ergebnis` schreibt, schreibt im selben Vorgang die Wertung, also genau einmal für beide:
`ergebnis.wertung = {v0, v1, d}`, `wertung/$uid/$brett` und `wertung/$uid/serie` beider Spieler aus `wertungNach` und `serieNach`.
War ein Wert veraltet, lehnen die Regeln ab, dann neu lesen und wiederholen. `wertung/$uid/$brett` wird Feld für Feld geschrieben
(`…/elo`, `…/verlauf/p8`, das alte `…/verlauf/p<n - 50>: null`), nie als ganzes Objekt: Regeln bemerken fehlende Kinder nicht, der
Gegner könnte sonst den Verlauf kürzen.

- **Je Modus und Brettgröße ein eigener Wert**, getrennt von der Elo gegen Bots, auch der Verlauf. Die Regeln lassen nur
  `$brett === kopf.art + '-' + kopf.n` zu. `alsEloeintrag` bringt ihn in die Form der Bot-Werte, sodass Profil und Kurve mit
  einem Umschalter auskommen und `eloStand(brett, werte)` beide liest.
- Start bei 800 je Brett (A), unabhängig von der Bot-Elo. Alle Online-Partien sind gewertet (A).
- Formel wie gegen Bots, aber mit festem Faktor 24. Dort zählen die ersten zehn Partien doppelt; hier wäre die Änderung sonst
  nicht gegengleich und Elo entstünde aus dem Nichts.
- Die Regeln prüfen Summe null, Vorzeichen, `|d| <= 24`, mindestens 100 und die Zähler. Potenzen kennen sie nicht, `d` prüfen sie
  deshalb gegen eine Tabelle nach Elo-Abstand mit kleiner Toleranz.
- Gibt es das Profil eines Spielers nicht mehr, entsteht das Ergebnis ohne Wertung.
- Im Archiv und für die Meldung steht nach `zeit` der Verlierer in `auf` und `online.zeit: true`.

### Fristen

|                                  | mit Zeitlimit        | ohne Zeitlimit |
| -------------------------------- | -------------------- | -------------- |
| eigener Zufallszug (`uhrEnde`)   | nach `zeit` Sekunden | nie            |
| Sieg beanspruchen (`anspruchAb`) | `zeit` + 60 s        | 1 Tag          |
| Behauptung gilt (`gueltigAb`)    | 5 Minuten            | 12 Stunden     |
| Einladung und Revanche           | 7 Tage               | 7 Tage         |

Die Uhr läuft auch bei geschlossener App. Der erste eigene Zug hat keine, sonst verlöre, wer nach dem Einladen die App schließt.
Nach dem Aufstellen gibt es 5 Sekunden dazu. In ms: `anspruchAb` ist `stand.seit` + 86.400.000 ohne Limit, sonst + `zeit` · 1000 +
60.000. `gueltigAb` ist `behauptung.am` + 43.200.000 ohne Limit, sonst + 300.000. Offline zu sein ist keine Niederlage, es zählt nur die Frist.

## Abgleich des Kontos

Ohne Anmeldung liegt alles wie bisher im localStorage, Firebase lädt nicht. Angemeldet gehören Kronen, Waren, Auswahl im Shop,
beendete Partien, Statistik, Bot-Elo, Erfolge, Rätsel und Lernen zum Konto. Auf dem Gerät bleiben Ton, Sprache, Vorlieben und die
laufende Bot-Partie.

**Zwei Räume auf dem Gerät**: Gast- und Kontostand stehen unter verschiedenen Schlüsseln, der des Kontos mit `@uid` am Ende. Die
Schlüssel der Gäste ändern sich nicht. `geraet.uid` sagt schon vor dem Laden von Firebase, welcher Raum gilt. So geht es auch
offline sofort weiter. Abmelden wechselt zurück zum leeren Gast-Stand (A). Was noch aussteht, bleibt im Raum des Kontos und geht
bei dessen nächster Anmeldung raus. Steht nichts aus, löscht das Abmelden diesen Raum, `vergissKonto(uid)` löscht ihn immer.

**Buchungen**: Kronen ändern sich nur über Buchungen mit fester Kennung. Ein Vorgang legt `buchungen/$uid/$id` an und schreibt
`konto/$uid` neu. Die Regeln verlangen: Die Buchung ist neu, `letzte === $id`, `nr` ist in Konto und Buchung die alte plus 1 (beim
ersten Mal 1), `stand` ist der alte plus `kronen` und nicht negativ. Ohne `nr` bliebe bei 0 Kronen unbemerkt, dass aus einem
veralteten Stand gerechnet wurde, und Statistik oder Elo eines anderen Geräts gingen verloren. Wiederholen ist so gefahrlos, und zwei Geräte überschreiben sich nicht. Offene Buchungen liegen in der Reihenfolge ihres Entstehens in
`infinity-buchungen@uid`. Angezeigt wird immer der letzte Serverstand mit den offenen Buchungen darauf, gerechnet mit derselben reinen
Funktion, die auch `buche` bekommt.

| Kennung                 | Wofür                            | Regel                                                                                        |
| ----------------------- | -------------------------------- | -------------------------------------------------------------------------------------------- |
| `p-<gerät>-<Zeitpunkt>` | Partie gegen den Bot             | Kronen, Statistik, Bot-Elo                                                                   |
| `o-<pid>`               | Online-Partie                    | nur mit `ergebnis.wertung` und als Spieler, gleich welches Gerät zuerst bucht                |
| `r-<Schlüssel>`         | Tagesrätsel, etwa `r-20832-lang` | Schlüssel wie in `stand/raetsel.ts`, auf zwei Geräten also einmal                            |
| `w-<Ware>`              | Kauf                             | negativ, trägt zugleich `waren/<Ware>` ein. Zwei Geräte kaufen dasselbe: bezahlt wird einmal |
| `g-<Gast-Kennung>`      | Übernahme des Gast-Stands        | einmal, trägt die Kronen, die nicht als `r-` rausgehen                                       |

- **Kauf ohne Deckung**: Reicht der Stand beim Nachreichen nicht, weil ein anderes Gerät schneller war, verfällt der Kauf. Die Ware
  verschwindet, war sie eingestellt, gilt wieder das Mitgelieferte, und ein Hinweis erklärt es. Gutschriften gehen vor Käufen raus.
- **Betrag**: Er steht mit der Buchung fest, auch wenn zwei Geräte offline beide den „ersten Sieg heute“ hatten. `tag`, `siege` und
  `raetsel` im Konto gelten für alle Geräte und begrenzen, was danach kommt.
- **Auswahl im Shop**: Das zuletzt Gewählte gilt.
- **Statistik und Bot-Elo** rechnet jede `p`-Buchung auf den Serverstand. Die Reihenfolge ist die des Eintreffens. Nach dem
  Zusammenführen kann die Elo um wenige Punkte von der angezeigten abweichen, es gilt der Server. Sie hängen nicht an den
  gespeicherten Partien.
- **Gespeicherte Partien**: alle aus Bot und zu zweit, ohne Obergrenze und ohne Buchung. Der feste Schlüssel `$id` macht das
  Hochladen wiederholbar, auch für die des Gasts, und nach „Rückgängig“ ersetzt der neue Ausgang den alten. Je Partie höchstens 20.000
  Zeichen JSON in der Form aus `stand/archivpartie.ts`, üblich ist unter 1 kB. Auf dem Gerät bleiben die letzten 60, mit und ohne
  Konto. Online-Partien kommen nicht nach `botpartien`, sie stehen in `partien` und `fertig` und brauchen etwa 1,5 kB.
- **Listen** laden `SEITE` Partien (20), neueste zuerst, und mehr erst auf Wunsch, nie das ganze Archiv. `botpartien` und `fertig` sind
  beide nach `am` sortiert und werden danach gemischt, `vor` ist das `am` der letzten geladenen. Noch nicht Gesendetes kommt vom Gerät.

**Fortschritt** lässt sich beliebig oft und in jeder Reihenfolge zusammenführen und braucht keine Buchungen. Die Regeln lassen nur
Zuwachs zu, löschen geht nur mit dem ganzen Konto:

| Stand             | Zusammenführen                                                                                                          |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Erfolge           | je Erfolg die höhere Stufe samt ihrer Partie, bei gleicher der frühere Zeitpunkt                                        |
| Weltreise         | Vereinigung der Bretter, danach die Stufe neu bestimmen                                                                 |
| Gelöste Rätsel    | Vereinigung, bei beiden die Lösung mit dem früheren Tag, dann mit weniger Hilfe                                         |
| Rätselserie       | wird nie gespeichert, sie ergibt sich aus den Tagen. Zwei Geräte können sie nur verlängern, danach „Dranbleiber“ prüfen |
| Lektionen         | Vereinigung                                                                                                             |
| Trainingsserien   | je Art der höchste Wert                                                                                                 |
| Brett beim Lernen | bleibt auf dem Gerät                                                                                                    |

**Erfolge online**: Gewertete Online-Partien zählen für Erfolge. Alles entscheidet `beschreibePartie` in `stand/erfolge.ts`.

- **Welche Elo**: die Online-Elo des Gegners auf diesem Modus und Brett aus `ergebnis.wertung`, also der Wert, mit dem die Partie
  gewertet wurde, ungerundet. Ebenso die eigene für „Riesentöter“. Beide stehen für immer in der Partie, jedes Gerät rechnet gleich. Die
  Elo beim Erstellen steht nirgends und kann sich durch andere Partien inzwischen geändert haben.
- **Genau einmal**: Ein Erfolg hat keine Zähler. Stufe und Weltreise werden als Maximum und Vereinigung zusammengeführt, und `am` ist
  `ergebnis.am`, nicht die Zeit am Gerät. Zwei Geräte schreiben deshalb dasselbe, eine zweite Auswertung ändert nichts.
- **Was zählt**: nur mit `ergebnis.wertung`, also nie nach `abbruch` oder `strittig`. Siege durch Aufgabe oder Zeit zählen, außer bei
  Blitzsieg, Unberührt, Bauernarmee und Bauernaufstand (`vorzeitig`), sonst genügte eine Aufgabe im ersten Zug. Gipfel verlangt weiter
  den stärksten Bot.
- **Aufruf**: PARTIE ruft `pruefePartie(partie, ergebnis.am)` auf. Darin sind `o.online.elo` und `wertung` aus `ergebnis.wertung`,
  `o.gewertet` ist gesetzt. Ohne `wertung` zählt die Partie nicht.
- **Anzeige**: Ein online verdienter Erfolg trägt `online: true`, sonst stünde dort der Name eines Bots.

Statistik, Elo und Siegesserie bleiben zwischen Online und Bots getrennt.

**Erste Anmeldung**: Hat der Gast etwas, zieht es sofort auf dem Gerät in den Raum des Kontos um: Fortschritt und alle Buchungen, in
einem Schreibvorgang. Danach wird der Gast-Stand geleert und bekommt eine neue Kennung, gesendet wird aus dem Raum des Kontos. So kann
ein Gast nach dem Abmelden nichts ausgeben, was schon gebucht wird. `geraet.gastVon = uid` gilt nur während des Umzugs und bindet ihn
an dieses Konto. Bricht der Umzug ab, läuft er noch einmal, jede Kennung zählt einmal. Gebucht werden:

- je Rätsel, das dem Gast Kronen brachte, eine `r`-Buchung, zusammen höchstens sein Kronenstand. So zählt jedes Rätsel von selbst
  einmal. Dafür steht in `infinity-raetsel` je belohnter Lösung zusätzlich `kronen`. Für ältere ist das nicht mehr festzustellen, sie
  können einmalig doppelt zählen;
- die `g`-Buchung mit den übrigen Kronen.

Die `g`-Buchung

- vereinigt die Waren; was beide hatten, wird nicht erstattet;
- addiert die Zähler der Statistik, bei Serien gilt die höchste;
- übernimmt die Bot-Elo nur für Bretter, auf denen das Konto noch keine hat. Sonst bleiben Elo und Verlauf des Kontos, Zähler
  addieren sich, `best` ist der höhere Wert.

Die Nachträge beim Start (`holeErfolgeNach`, Startguthaben) gelten nur für Gäste.

## Konto

- Ablauf nach Registrieren oder Google: Gibt es kein Profil, folgt die Wahl des Benutzernamens (`ohnename`), erst danach ist man
  `angemeldet`. Die Bestätigungs-Mail ist keine Bedingung.
- Benutzername: 3 bis 16 Zeichen aus Buchstaben samt Umlauten, Ziffern, `_` und `-`.
- **Löschen** (A): erneut mit Passwort oder Google anmelden, dann `verlasseAlle` (offene Einladungen zurückziehen, Partien
  abbrechen oder aufgeben), dann in einem Vorgang alles unter der eigenen uid, zuletzt das Konto bei Firebase Auth. Scheitert das
  Letzte, geht es von vorn. Gemeinsame Partien bleiben beim Gegner, sie enthalten nur die uid. Fehlt das Profil, steht dort
  „Gelöschter Spieler“.

## Was ohne Server offen bleibt

- **Falsche Behauptung**: Ein verändertes Programm kann einen Sieg behaupten. Die echte App des Gegners lehnt ab, dann gibt es keine
  Wertung. Öffnet der Gegner die App bis zur Frist nicht, gilt der Betrug.
- **Entkommen**: Ebenso kann ein verändertes Programm eine verlorene Partie bestreiten oder einen unmöglichen Zug spielen. Dann
  bekommt niemand Punkte, auch der ehrliche Sieger nicht. Die Regeln kennen die Stellung nicht.
- **Absprachen**: Zwei eigene Konten können sich Elo zuschieben, ein neues Konto beginnt wieder bei 800. Mit Engine spielen lässt
  sich nicht erkennen.
- **Startstellung**: Der Ersteller könnte eine günstige wählen. Der Gast prüft, ob sie aus den Vorlagen stammt, nicht, wie oft
  gewürfelt wurde. Vor dem ersten eigenen Zug kann jeder ohne Wertung abbrechen, auch wegen der Armee des Gegners.
- **Kronen**, Statistik, Bot-Elo und Fortschritt meldet die App selbst. Die Regeln sichern nur, dass nichts doppelt zählt.
- **Codes**: Vier Zeichen sind 923.521 Möglichkeiten. Zum Merken reicht das, geheim ist es nicht: Wer viele durchprobiert, kann in
  eine fremde Einladung geraten. Die Regeln können das nicht bremsen. Mehr als eine unerwünschte Partie entsteht daraus nicht.
- **Grenzen des Tarifs**: 100 gleichzeitige Verbindungen, 1 GB Speicher, 10 GB Abruf im Monat. Die App trennt deshalb im Hintergrund.

## Später

Cloud Functions im Blaze-Tarif: Ergebnisse nachspielen und dort werten, Behauptungen und Fristen entscheiden, Kronen vergeben,
Push-Nachrichten, Codes bremsen. Die Pfade bleiben, nur `ergebnis`, `wertung` und `buchungen` schriebe dann der Server.

## Einrichten in der Firebase-Konsole

1. Projekt anlegen, Realtime Database in `europe-west1`, gesperrter Modus.
2. Authentication: E-Mail/Passwort und Google einschalten, `unsignedmind.github.io` unter autorisierte Domains eintragen.
3. Web-App anlegen und ihre Konfiguration in `src/online/konfig.ts` eintragen.
4. Dienstkonto für die Regeln als Secret `FIREBASE_SERVICE_ACCOUNT` in GitHub hinterlegen.

## Entwickeln

Alles entsteht in `infinity-chess-beta/`. `infinity-chess/` ist die veröffentlichte App und bleibt unverändert, siehe README.
Einladungslinks und die Links in den Mails zeigen auf den Ordner, in dem die App läuft. Haupt-App und Beta nutzen dieselbe Datenbank,
aber getrennte Anmeldungen.

```sh
npm run dev:online                # Entwicklungsserver gegen leere Emulatoren
npm run test:emulator             # tests/emulator/*.emulator.ts
npm run test:emulator -- regeln   # nur Dateien, die so beginnen
```

Braucht Java. `tools/emulator.mjs` nimmt freie Ports, mehrere Läufe stören sich nicht. **Die Regeln gelten im Emulator nur im Namensraum
`<Projekt>-default-rtdb`, jeder andere ist für alle offen.** Ein Test gegen `demo-infinity-chess` ohne den Zusatz prüft nichts. Mit
`@firebase/rules-unit-testing` deshalb `databaseURL` oder den Namensraum ausdrücklich setzen und den ersten Test in
`regeln.emulator.ts` behalten. Tests der App ohne Firebase setzen Attrappen mit `setzeDienste` ein.

## Zuteilung

Jeder ändert nur seine Dateien und darf in seinen Ordnern neue anlegen. Alles Übrige ist gemeinsam und fertig: Wer dort etwas
braucht, fragt FUNDAMENT. Gemeinsam sind vor allem `package.json`, `main.tsx`, `routen.tsx`, `state/` ohne `speicher.ts`,
`stand/geraet.ts`, `stand/pruefen.ts`, `online/` ohne die unten genannten Dateien, `ui/` und diese Datei. Alle Pfade gelten in `infinity-chess-beta/`. `npm run release` läuft erst am Ende.

| Agent     | Dateien                                                                                                                                                                                                                             |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DATENBANK | `database.rules.json`, `tests/emulator/regeln*`, `.github/workflows/`                                                                                                                                                               |
| KONTO     | `src/online/firebase/konto.ts`, `src/features/anmeldung/`, `src/styles/anmeldung.css`, `tests/anmeldung*`, `tests/emulator/konto*`.                                                                                                 |
| PARTIE    | `src/online/firebase/partie.ts`, `src/features/onlinepartie/`, `src/features/einrichten/{ArmeeSchirm.tsx,armee.ts}`, `src/styles/onlinepartie.css`, `tests/onlinepartie*`, `tests/emulator/partie*`                                 |
| LOBBY     | `src/online/firebase/lobby.ts`, `src/features/lobby/`, `src/features/menue/`, `src/features/einrichten/{EinrichtenSchirm.tsx,einrichten.ts}`, `src/styles/{lobby,menue,einrichten}.css`, `tests/lobby*`, `tests/emulator/lobby*`    |
| ABGLEICH  | `src/stand/` ohne `geraet.ts` und `pruefen.ts`, `src/state/speicher.ts`, `src/online/abgleich.ts`, `src/online/firebase/abgleich.ts`, `src/features/shop/`, `tests/abgleich*`, `tests/speicher.test.ts`, `tests/emulator/abgleich*` |
| PROFIL    | `src/features/profil/`, `src/features/archiv/`, `src/styles/{profil,archiv}.css`, `tests/profil*`, `tests/archiv*`, `tests/kurve.test.js`                                                                                           |

Wo sie sich treffen:

- `mitKonto` in `features/anmeldung/ablauf.ts` (KONTO) ruft LOBBY vor Erstellen und Beitreten.
- `oeffneOnlinepartie`, `ladeVergangene` und `ladeArchivpartie` in `features/onlinepartie/ablauf.ts` (PARTIE) rufen LOBBY und Profil.
- `OnlineEnde` in `features/lobby/` (LOBBY) setzt PARTIE in `OnlineSchirm` ein. Die Lohnzeile und `partie.wertung` liefert PARTIE mit.
  `features/onlinepartie/*.ts` importiert nichts aus `features/lobby/`, sonst entsteht ein Zyklus.
- Listen in PROFIL mischen `ladeVergangene` (PARTIE) und `ladeVergangeneBotpartien` in `online/abgleich.ts` (ABGLEICH).
- `bucheOnlinepartie` in `stand/buchungen.ts` (ABGLEICH) ruft PARTIE, `reicheNach` in `online/abgleich.ts` ruft KONTO vor dem Abmelden.
- `onlineLager` schreibt nur PARTIE, `anmeldungLager` nur KONTO. Ausnahme: `offen` setzt `oeffneOnlinepartie`, das auch LOBBY ruft.
- In `geraet` schreibt KONTO `uid` und `name`, ABGLEICH `gast` und `gastVon`, PARTIE `zuege`, `aufbau` und `rest`.
- Wer Firebase-Daten schreibt, deren Regeln noch fehlen, testet bis dahin gegen
  eigene: Der Test lädt sie mit `PUT /.settings/rules.json?ns=<Projekt>-default-rtdb` und `Authorization: Bearer owner` in seinen
  Emulator. `database.rules.json` ändert nur DATENBANK.

Mockups: Main, Einrichten, Einladung, Beitreten und Ergebnis gehören zu LOBBY, Aufstellen, Partie, Warten und Offline zu PARTIE, Profil
samt Unterseiten zu PROFIL. Nicht übernommen werden „Du brauchst kein Konto“, „Als Gast online“ und „Du bekommst eine Nachricht“.
