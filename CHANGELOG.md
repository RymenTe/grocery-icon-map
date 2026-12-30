# Changelog

## v1.6.0

**Hinweis:** Bisher nur automatisch getestet (Integration in Home Assistant 2026.10.4, Karte mit simulierten Listen), noch nicht in einer echten Installation. Vor dem Update ein Backup anlegen.

- Neu: funktioniert mit jeder `todo`-Liste, egal aus welcher Integration. Die Karte fragt ab, was eine Liste kann, und blendet den Rest aus
- Fix: Notiz bei Mealie führte zu einem Fehler (Mealie-Listen haben kein Notizfeld) - der Notiz-Schalter erscheint jetzt nur, wo es geht
- Neu: Mengen werden erkannt ("200 g Mehl" -> Symbol für Mehl, Menge klein darunter), auch Brüche und Einheiten aus Mealie
- Neu: Änderungen erscheinen sofort, auch per Sprache, vom anderen Handy oder aus Mealie (vorher erst nach Neuladen)
- Neu: "Rückgängig" nach dem Abhaken, Fehlermeldungen in der Karte statt stillem Scheitern
- Neu: visueller Editor, `entities:` als kurze Schreibweise. `lists:` mit eigenen Namen gilt weiter
- Neu: der Sensor der Integration wird selbst gefunden, `icon_sensor` ist nur noch bei umbenanntem Sensor nötig
- Besseres Matching: Mehrzahl mit Umlaut ("Äpfel"), keine Treffer mitten im Wort mehr ("Seife" war ein Ei, "Speisestärke" ein Eis), deutlich mehr Lebensmittel, eingebaute Tabelle mit Kategorien
- Zuordnungen werden nicht mehr in der Verlaufsdatenbank gespeichert

## v1.5.2

- Fix: v1.5.1 löste das Cache-Problem nur teilweise - die Versionsnummer steckte lediglich im Query-String (`?v=...`), der registrierte Pfad selbst blieb über alle Releases identisch. Ein Proxy/CDN, der beim Cachen die Query-String ignoriert (beobachtet über HA Cloud / Nabu-Casa-Remote-Zugriff), konnte dadurch weiterhin eine unter diesem Pfad zwischengespeicherte alte Karten-Version ausliefern - auch bei frisch eingerichteten Instanzen ohne eigenes Zutun. Die Versionsnummer steckt jetzt direkt im Dateipfad selbst (`grocery-icon-card-<version>.js`), wodurch jedes Release eine vollständig neue, eindeutige URL bekommt.

## v1.2.0

- Alle ~55 bisher fest im Karten-Code hinterlegten Einzel-Artikel-Icons (Apfel, Milch, Brot, ...) sind jetzt Teil der GUI-verwalteten Zuordnungen - über "Zuordnung hinzufügen" bearbeitbar, erweiterbar, entfernbar
- Neues Kategorie-Feld pro Zuordnung (für die Gruppen-Ansicht der Karte), mit Dropdown bestehender Kategorien + Freitext für neue
- Bestehende Installationen: alte Zuordnungen bleiben unverändert erhalten, nur frisch eingerichtete Instanzen erhalten den neuen erweiterten Standard-Satz

## v1.1.0

- Icon-Stil-Auswahl (Emoji Standard, MDI optional), jederzeit umstellbar
- Sensor liefert zusätzlich `icon_style`

## v1.0.2

- Fix: ungültige mdi-Icon-Namen ersetzt

## v1.0.1

- Fix: Options-Flow AttributeError auf neueren HA-Core-Versionen

## v1.0.0

- Erste Veröffentlichung

## v1.2.1 (nachträglich, HACS-Validierung)

- manifest.json: fehlenden Pflichtschlüssel `issue_tracker` ergänzt
- Brand-Icon unter `custom_components/grocery_icon_map/brand/icon.png` ergänzt (lokale Brand-Assets erfüllen die HACS-Prüfung, keine PR beim offiziellen brands-Repo nötig)
- Hinweis: Repository-Beschreibung und Topics müssen zusätzlich in den GitHub-Repo-Einstellungen gesetzt werden (kein Datei-Fix möglich)

## v1.2.2 (nachträglich, hassfest-Validierung)

- manifest.json: `dependencies: ["http", "frontend"]` ergänzt - `hass.http` und `frontend.add_extra_js_url` werden im Code verwendet, hassfest verlangt das explizit im Manifest

## v1.2.3 (nachträglich, hassfest-Validierung)

- manifest.json: Schlüsselreihenfolge korrigiert (domain, name, dann alphabetisch) - hassfest verlangt das strikt

## v1.3.0

- Neu: Services `grocery_icon_map.set_mapping` und `grocery_icon_map.remove_mapping` - erlauben Zuordnungen programmatisch zu ändern (genutzt von der Karte, aber auch für eigene Automationen nutzbar)
- Neu (Karte): langes Klicken/Halten (~500ms) auf einen Artikel öffnet ein Formular (Label/Icon/Kategorie), identisch zu "Zuordnung hinzufügen" - Speichern/Entfernen direkt aus dem Dashboard, ohne in die Integrations-Einstellungen zu wechseln. Setzt icon_sensor in der Karten-Config voraus.
- Fix: Options-Änderungen lösten einen Reload aus, der Services beim nächsten Mal nicht neu registriert hätte - Registrierung ist jetzt laufzeit-stabil

## v1.3.1

- Enthält den gefixten Karten-Stand (siehe grocery-icon-card v1.3.2): Icon-Änderungen über das Bearbeiten-Formular werden jetzt zuverlässig übernommen

## v1.3.2

- Enthält den gefixten Karten-Stand (siehe grocery-icon-card v1.3.3): kein Absturz mehr bei versehentlicher Doppelinstallation

## v1.4.0

- Enthält den verbesserten Karten-Stand (siehe grocery-icon-card v1.4.0): spezifischeres Matching statt "erster Treffer gewinnt"

## v1.4.1

- Enthält den aktualisierten Karten-Stand (siehe grocery-icon-card v1.4.1): Kategorie-Dropdown im Bearbeiten-Dialog

## v1.4.2

- Reine Versionsanhebung, keine Code-Änderung

## v1.4.3

- Enthält den gefixten Karten-Stand (siehe grocery-icon-card v1.4.2): Ansichts-Persistenz, korrektes Umbenennen/Entfernen im Bearbeiten-Dialog

## v1.5.0

- Enthält den erweiterten Karten-Stand (siehe grocery-icon-card v1.5.0): Notiz-Anzeige und optionales Notiz-Feld beim Hinzufügen

## v1.5.1

- Fix: Karte blieb nach Updates teils veraltet, besonders spürbar über Nabu-Casa-Remote-Zugriff / Companion-App-WebView (eigener, hartnäckigerer Cache als der normale Browser). Die Karten-URL enthält jetzt automatisch die Versionsnummer als Cache-Busting-Parameter - jedes Release erzwingt dadurch selbstständig ein Neuladen, ohne dass Nutzer manuell den App-Cache leeren müssen.
