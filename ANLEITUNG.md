# Paldea 3.0 – Chronistin der Schatten

Private Begleit-App für das Grundspiel Pokémon Purpur. Die sechs Reiter sind **Chronik**, **Pokédex**, **Sammelalben**, **Team**, **Questbuch** und **Was spiele ich heute?**. Die App speichert deine Daten im Browser. Es gibt keinen Server für Spielstände, keine Anmeldung und keine Übertragung an GitHub.

## Upload in das bestehende Repository

Die Veröffentlichung erfolgt über die bestehende GitHub-Pages-Konfiguration. Der Upload wurde für diese Lieferung nicht durchgeführt.

1. Öffne [die bisherige Paldea-App](https://mlesch1987.github.io/paldea/) im Browser, in dem deine Daten liegen. Wähle **Fortschritt exportieren** bzw. **Export** und bewahre die JSON-Datei lokal auf. Bei separater Nutzung auf mehreren Geräten exportiere auf jedem Gerät mit eigenem Fortschritt.
2. Öffne [das Repository mlesch1987/paldea](https://github.com/mlesch1987/paldea) und prüfe unter **Settings → Pages → Build and deployment** die aktive Quelle. Bei **Deploy from a branch** merke dir Branch und Verzeichnis. Bei **GitHub Actions** prüfe im bestehenden Workflow, welcher Ordner als Pages-Artefakt hochgeladen wird. Verwende den Ordner, in dem die bisherige veröffentlichte `index.html` liegt. Lass die Pages-Konfiguration bestehen. [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
3. Entpacke `Paldea-3.0-Chronistin-der-Schatten.zip`. Öffne im Repository den in Schritt 2 ermittelten Branch und Ordner. Wähle **Add file → Upload files**. Ziehe die folgenden Dateien **aus dem entpackten Ordner** gemeinsam in den Upload. Die neue `index.html` und `sw.js` müssen am selben Ort liegen wie die bisherigen Dateien. [GitHub-Dateiupload](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository)

   - `index.html`, `stil.css`, `app.js`, `logik.js`, `geschichte.js`
   - `daten.json`, `legacy.json`, `zonen.json`
   - `manifest.webmanifest`, `sw.js`, `icon-192.png`, `icon-512.png`
   - `ANLEITUNG.md`

4. Verwende für den Commit beispielsweise **Paldea 3.0 – Chronistin der Schatten**. Ein Commit auf den aktiven Veröffentlichungsbranch kann sofort einen Build auslösen. Wenn du erst prüfen möchtest, wähle im Upload-Dialog einen **neuen Branch** und öffne einen Pull Request. Die Freigabe zur Veröffentlichung erfolgt dann beim Merge. Der Ordner `entwicklung` enthält Tests und Datenwerkzeuge. Für den Betrieb der Website ist er optional.
5. Prüfe unter **Actions**, ob der Pages-Build erfolgreich abgeschlossen wurde. Öffne danach die [bestehende Seitenadresse](https://mlesch1987.github.io/paldea/) auf demselben Gerät und im selben Browserprofil, in dem du 2.0 benutzt hast. Wenn zunächst 2.0 erscheint, lade die Seite bei bestehender Internetverbindung erneut und öffne eine bereits installierte PWA anschließend neu.
6. Prüfe den alten Pokédex-Zähler in der Chronik, ein bekanntes Häkchen, dein Team und deine Notizen im Spielplaner. Ist der alte Stand in diesem Browser nicht verfügbar, wähle unten **Sicherung importieren** und lade die JSON-Datei aus Schritt 1. Lade keine Spielstanddatei ins Repository hoch.
7. Öffne die Seite einmal online und warte nach dem Laden einen Moment auf die Offline-Aktivierung. Danach kannst du die Seite auch im Flugmodus erneut öffnen. Die Installationsfunktion findet sich im Browser-Menü, sofern der Browser sie anbietet. Karten und Quellseiten benötigen Internet. Nur bereits geladene und zwischengespeicherte Pokémon-Bilder können offline erscheinen.

Falls ein Pages-Update zurückgenommen werden soll, setze den Upload-Commit im Repository mit einem Revert zurück. Der unabhängige 2.0-Speicher bleibt auf dem Gerät vorhanden. Neue Einträge aus 3.0 sind beim Öffnen von 2.0 nicht sichtbar. Sichere beide Stände vor einem Wechsel.

## Speicher und Migration

Geprüfte Ausgangsbasis ist die öffentlich abrufbare Aquana-Edition mit dem **Version-2-Spielplaner**, dem bisherigen Service Worker und dem alten Speicherschlüssel. Der im Chat erwähnte ZIP-Anhang war im aktuellen Chat-Dateizugriff nicht abrufbar. Die laufende Website lieferte die tatsächliche `index.html` und `sw.js`. [Version 2.0 am bestehenden Pages-Pfad](https://mlesch1987.github.io/paldea/)

| Struktur von 2.0 | Behandlung in 3.0 |
|---|---|
| `localStorage["paldea-chronistin-v1"]` | Unverändert vorhanden. Automatische Migration beim ersten Start am selben Browser-Ursprung. 3.0 verwendet `paldea-chronistin-v3`. |
| `checks` mit `c-*`, `p-*`, `s-*`, `m-*` | Alle gültigen Häkchen bleiben erhalten. Eindeutige `p-*`-Einträge werden zu individuellen Fängen. Story und Quests verwenden nach Möglichkeit dieselben IDs. Das alte Reisetagebuch kann in der Chronik aufgeklappt werden. |
| `dex` | Separater historischer Zähler. Die Eingabe enthielt keine Artenliste. Kapitelaufgaben mit frei formulierten Fängen werden nicht pauschal in Artenfänge umgedeutet. |
| `slots` | Sechs Freitextnamen. Eindeutige Namen und bekannte alte Schreibweisen werden auf Art-IDs abgebildet. Unbekannte Namen bleiben im Teamfeld sichtbar. |
| `mode`, `interests`, `planChapter`, `plan`, `tab`, `notes` | Spielzeit, Interessen, explizite Abschnittswahl, Aufgabenauswahl, zuordenbarer Reiter und Notizen werden übernommen. `chapter` und die unveränderte Quellstruktur liegen zusätzlich im exportierbaren Altstand. |

Import und Export verwenden JSON. Ein gültiger Import ersetzt den aktuellen Stand erst nach Bestätigung. Dabei bleibt der vorherige 3.0-Stand unter `paldea-chronistin-v3-vor-import` im Browser erhalten. Defekte automatische Eingangsdaten werden weder gelöscht noch überschrieben. Ein Export aus 3.0 lässt sich wieder in 3.0 importieren. Ein Altstand einer anderen Domain, eines anderen Profils oder einer früher per Doppelklick geöffneten HTML-Datei braucht den Dateiimport.

## Datenstand und Quellen

| Bereich | Grundlage |
|---|---|
| Regionalnummern, deutsche Namen, Typen, Basiswerte, Fähigkeiten, Formen, Generation-9-Lernsets und Entwicklungsparameter | [PokéAPI-CSV-Daten](https://github.com/PokeAPI/pokeapi/tree/5787c890a4d0650e4c624bf1d17e5e7286b4500c/data/v2/csv) mit Paldea-Pokédex-ID 31 und Versionsgruppe 25. Die regionalen Nummern, deutschen Namen und Typen wurden über alle 400 Datensätze gegen den [Bisafans-Paldea-Dex](https://www.bisafans.de/spiele/editionen/karmesin-purpur/paldea-dex.php) abgeglichen. |
| Editionsabhängigkeit und Raids | [Serebii-Editionsunterschiede](https://www.serebii.net/scarletviolet/exclusives.shtml), [Pokémon Database](https://pokemondb.net/scarlet-violet/exclusive), [5-Sterne-Raids](https://www.serebii.net/scarletviolet/teraraidbattles/5star.shtml). |
| Gebiete, Level und Bedingungen | 43 Seiten des [Bisafans-Routendex](https://www.bisafans.de/routendex/paldea/), zusätzlich Purpur-Zeilen einzelner [Serebii-Artenseiten](https://www.serebii.net/pokedex-sv/dondozo/) und [Fundort des zweiten Miraidon](https://www.serebii.net/scarletviolet/legendary.shtml). Direkte Quellenlinks stehen in den Pokémon-Details. |
| Hauptziele und Gegner | [Arenen](https://www.serebii.net/scarletviolet/gyms.shtml), [Herrscher](https://www.serebii.net/scarletviolet/pathoflegends.shtml), [Team Star](https://www.serebii.net/scarletviolet/starfallstreet.shtml), [Bisafans-Orientierungsroute](https://www.bisafans.de/spiele/editionen/karmesin-purpur/reihenfolge.php). |
| Einzelfälle | [Offizieller Pokédex zu Nigiragi](https://www.pokemon.com/de/pokedex/nigiragi), [Mimigma](https://www.serebii.net/pokedex-sv/mimikyu/), [Toxel in Südlicher Zone 4](https://www.bisafans.de/routendex/paldea/suedliche-zone-4.php), [Fluchrüstung in Pinchores](https://www.serebii.net/pokearth/paldea/zapapico.shtml). |
| Bilder und Karte | [PokéAPI-Sprites](https://github.com/PokeAPI/sprites), [Paldea-Karte](https://www.gamerguides.com/pokemon-scarlet-and-violet/maps/paldea-region-map). |

Die Daten umfassen 400 Arten und zwölf Alben mit 215 verschiedenen Arten. Die bestätigte Auswahl bleibt enthalten. Die vier Typenalben ergänzen passende Paldea-Arten und ihre Vorentwicklungen automatisch. „Die Geheimnisse von Purpur“ enthält die regulär editions-exklusiven Arten und das ausdrücklich bestätigte Knarbon. Knarbon ist in beiden Editionen verfügbar. Formvarianten werden zusätzlich erfasst und erhöhen den Nenner 400 nicht. Karmesin-exklusive Arten bleiben manuell erfassbar. Raids und Starterfamilien sind gesondert bezeichnet. Der alte Eintrag „Mimikma“ wird zu Mimigma aufgelöst. Felino wird in der Paldea-Form mit Gift/Boden geführt. Heerashai ist Wasser, Nigiragi Drache/Wasser. Der Kitakami- und der Blaubeer-Pokédex sind außerhalb des Umfangs. Paradox-Pokémon wie Eishauer gehören nicht zu den regionalen 400.

## Umfang und offene Daten

- **Begegnungen:** Für 338 Arten ist mindestens ein Purpur-Gebiet erfasst, für 171 Arten liegt mindestens ein numerischer Levelwert oder Bereich vor. Bei fehlenden Werten steht „Level nicht belegt“. Ein Bereich aus dem Routendex kann die allgemeine Spanne einer Art bezeichnen. Exakte Positionen, Bedingungen, Spawnraten und sämtliche alternative Erwerbswege sind nicht lückenlos belegt. Karten verlinken auf das Gebiet oder auf die Quellkarte. Sandwich-Hinweise nennen geeignete Begegnungskraft-Typen. Es gibt keine erfundenen Seltenheitswerte.
- **Freischaltung:** Die Reiseabschnitte und die gepflegte Nachbarschaftstabelle sind eine konservative Planungshilfe für eine offene Spielwelt. Zone Null und Meerzugang haben eigene Story-Freigaben. Der Caldero-See wird für die Planung erst mit der Schwimmfähigkeit berücksichtigt. Fangaufgaben mit fehlenden Leveldaten werden angezeigt, wenn „Spätere Ziele anzeigen“ aktiv ist, und vom automatischen Planer ausgeschlossen. Die Detailansicht zeigt belegte Gebiete ohne Level auch bei freigeschaltetem Gebiet.
- **Weiterführende Quests und Kampfberatung:** Die 18 ersten Hauptkämpfe haben Spoilerlisten. Die Finalschritte werden als Meilensteine geführt. Teamhinweise vergleichen Typen, eingetragene Attacken und Grundformen. Die App simuliert keine Fähigkeiten, Terakristallisierung, Status- oder Kampfabläufe. Ein Lernset kann spätere Attacken oder MT enthalten. Der Planer empfiehlt Levelentwicklungen mit prüfbarer Voraussetzung und einzelne Quests. Für Spezialentwicklungen oder Itemverbrauch dienen Pokédex und Questbuch als Nachschlagewerk.
- **Formen, Shinys und Offline-Bilder:** Der Hauptdex nutzt eine repräsentative Grundspielform. Freiwillige Formhäkchen sind von Artfang und Shiny-Status getrennt. Formenabdeckung sowie Shiny-Sperren mehrerer Sonderbegegnungen sind nicht für jede Begegnung verifiziert. Startergeschenke sind shiny-gesperrt. Die drei Starterarten können durch Zucht als Shiny registriert werden. App, Spieldaten und Fortschritt funktionieren offline nach erfolgreichem Erststart. Neu betrachtete Online-Sprites und Karten können offline fehlen.
- **Private Fortschrittsdaten:** Zur Prüfung wurden konstruierte Spielstände mit der verifizierten 2.0-Struktur eingesetzt. Dein tatsächlicher Browser-Spielstand wurde nicht gelesen.

## Tests und lokaler Start

**Prüfergebnis vom 8. Dezember 2026** · 400 von 400 Regionalnummern, Namen und Typzuordnungen stimmen mit der unabhängigen Liste überein. Alle 13 automatisierten Daten- und Logiktests sind grün. Der lokale Test in Brave/Chromium hat Migration, Team, Shiny-Häkchen, Sterne, zwölf Alben, Quest-Expedition, Spielplan, Export, Import mit vorheriger Sicherung und erneutes Öffnen ohne Netzwerk erfolgreich geprüft. Die produktive Pages-Seite wurde während dieses Tests unverändert gelassen.

Im entpackten Ordner startet `python3 -m http.server 8765` einen lokalen Webserver. Öffne [localhost:8765](http://localhost:8765/). Lokaler Teststand und GitHub-Pages-Spielstand liegen in getrennten Browserspeichern. Erst die importierte Datei bringt einen alten Stand in die lokale Prüfung.

- `node --test entwicklung/test.mjs` prüft Datensatz und Querverweise, Schlüssel-Migration, beschädigte Sicherungen, Export-/Import-Rundlauf, Alben, Story- und Zonenfreigaben, Gegnerlisten, Shiny-Sperre und Planungsbudget.
- `node entwicklung/browser-test.mjs /Pfad/zum/Chromium` startet einen unabhängigen Browser-Test mit temporärem Profil. Er prüft die App unter dem Pages-Unterpfad, Version-2-Migration, die Team- und Sammlungsansichten, den Spielplaner, Datei-Export/Import und Neuladen im simulierten Offline-Modus.
- `python3 entwicklung/abgleich.py /Pfad/zur/Bisafans-Paldea-Dex-HTML` reproduziert den vollständigen deutschsprachigen Abgleich. `entwicklung/daten.py` reproduziert den Datensatz aus dem referenzierten PokéAPI-Checkout und den mitgelieferten Fundortdateien.
