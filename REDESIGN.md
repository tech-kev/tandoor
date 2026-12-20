# Tandoor Redesign (Fork `tech-kev/tandoor`, Branch `ui-redesign`)

Neue Weboberfläche für Tandoor Recipes nach dem Redesign in [`docs/redesign/`](docs/redesign/): mobil zuerst, Desktop ab 1280 px, hell und dunkel.
Verbindliche Spezifikation: [`docs/redesign/IMPLEMENTATION_PLAN.md`](docs/redesign/IMPLEMENTATION_PLAN.md).

## Leitplanken (Kurzfassung)

- **Nur Frontend** (`vue3/`): keine Änderungen unter `cookbook/`, keine Migrationen, keine API-Änderungen.
- **Merge-freundlich**: neue Komponenten unter `vue3/src/components/redesign/` und `vue3/src/pages/redesign/`, Theme/Tokens unter `vue3/src/redesign/`. Bestehende Dateien werden nur umverdrahtet (Route, Import).
- **Keine Funktion geht verloren**: was das Design nicht zeigt, bleibt über „Mehr“-Menüs erreichbar.
- **Farben nur über Tokens** (`--bg`, `--ink`, `--accent` … aus `vue3/src/redesign/tokens.css` bzw. Vuetify-Theme `light`/`dark`).
- **i18n**: neue Texte als `rd_*`-Schlüssel in `vue3/src/locales/en.json` + `de.json` (Hilfsskript `docs/redesign/tools/i18n_add.py` hält die Dateien sortiert).
- **Darkmode**: `deviceSettings.theme_mode` = `system | light | dark` pro Gerät, Default `system`; Fallback auf `userSettings.theme`, solange auf dem Gerät nichts gewählt wurde. Kochmodus immer dunkel, Druckmodus immer hell.
- **Barrierefreiheit**: echte Buttons/Links, `aria-label` an Icon-Buttons, Touch-Ziele ≥ 44 px, Kontrast ≥ 4.5:1, `prefers-reduced-motion`.

## Fortschritt

| # | Schritt | Status |
|---|---|---|
| 1 | Setup: Font, Theme, Tokens, Vuetify-Defaults, Darkmode | ✅ |
| 2 | Shell: Bottom-Nav mobil, Header Desktop | ✅ |
| 3 | Rezeptansicht mobil + Desktop | ✅ |
| 4 | Kochmodus (neue Route) | ✅ |
| 5 | Start + Suche | ✅ |
| 6 | Einkaufsliste | ✅ |
| 7 | Wochenplan | ✅ |
| 8 | Rezept-Editor + Import | ✅ |
| 9 | Bücher, Vorrat, Einstellungen | ✅ |
| 10 | Login, Datenbank-Listen und Editoren | ✅ |
| 11 | Feinschliff (Zustände, a11y, Druck, Lighthouse) | ✅ (Lighthouse ersetzt, siehe unten) |

## Stand (20.12.2026)

Alle Schritte aus `IMPLEMENTATION_PLAN.md` sind umgesetzt, jeweils mobil (390 × 844) und Desktop (1440 × 900), hell und dunkel per Screenshot geprüft. `yarn build` läuft, `vue-tsc` hat 575 Fehler (Upstream-Basis 577, keine neuen).

Neu gestaltet: Shell (Header/Tab-Leiste/Avatar-Menü), Start, Suche, Rezeptansicht inkl. Druck und Share-Link, Kochmodus, Einkaufsliste, Wochenplan, Rezept-Editor, Import, Bücher, Buchansicht, Vorrat, Einstellungen (Rahmen), Login/Registrierung/Passwort-Reset/E-Mail-Bestätigung, Datenbank-Übersicht und -Listen, Modell-Editoren (Hülle).

Noch im alten Aussehen (laufen in der neuen Shell, Buttons/Farben über Theme und Tokens angeglichen): Inhalte der Einstellungs-Unterseiten, Willkommen/Space-/Haushalt-Einrichtung, Hilfe, Löschseite (`/delete/…`), Lagerbuchung, Zutaten-Editor, Eigenschaften-Editor, 404, Test-Seite sowie Dialoge alter Komponenten (Kochprotokoll, Teilen, Einkaufs-Dialog, Auto-Planer …).

Feinschliff:
- Fehler-/Leerzustände: Suche „Nichts gefunden“ mit Aktionen, Rezept nicht ladbar (404/403) mit Zurück/Anmelden, Lade-Skeletons in den neuen Seiten.
- Barrierefreiheit: eigener Kurzcheck statt Lighthouse (auf der VM nicht installiert): `docs/redesign/tools/shoot.mjs --steps=docs/redesign/tools/a11y.mjs` prüft Namen interaktiver Elemente, Touch-Ziele ≥ 44 px (mobil), `alt` an Bildern und Textkontrast ≥ 4.5:1 (3:1 bei großer Schrift). Alle neuen Seiten sind bis auf die unten genannten Reste sauber.
- Druck (`?print=true`): immer hell, eigenes Layout. Share-Link ohne Anmeldung geprüft.

### Screenshots

| Start (mobil, hell) | Einkaufsliste (mobil, dunkel) | Kochmodus (mobil) |
|---|---|---|
| ![Start mobil](docs/redesign/result/start-mobil-hell.png) | ![Einkaufsliste mobil dunkel](docs/redesign/result/einkauf-mobil-dunkel.png) | ![Kochmodus](docs/redesign/result/kochmodus-mobil.png) |

![Rezeptansicht Desktop](docs/redesign/result/rezept-desktop-hell.png)
![Wochenplan Desktop dunkel](docs/redesign/result/wochenplan-desktop-dunkel.png)
![Rezept-Editor Desktop](docs/redesign/result/editor-desktop-hell.png)

## Abweichungen vom Design / Plan

- `VBtn` bekommt global **kein** `height: 44` (Vorlage `tandoor-theme.ts`): sonst würden alle `size="small"`-Buttons in noch alten Seiten 44 px hoch. Die neuen Komponenten setzen Touch-Ziele selbst.
- Theme-Segment hat 44 px hohe Buttons statt 40 px (Touch-Ziel).
- Shell: Die Navigationsfarbe (`navBgColor` aus Benutzer- bzw. Space-Einstellungen) wird im neuen Header nicht mehr angewendet, der Header nutzt die Theme-Fläche. Die Einstellung bleibt erhalten und wirkt wieder, falls der alte Header zurückkommt. „Logo anzeigen“, Space-Logo und „Navigation fixieren“ funktionieren weiter.
- Shell: Navigationstexte nutzen eigene Schlüssel mit dem Wortlaut des Designs („Wochenplan“, „Bücher“, „Suche“) statt der Upstream-Texte („Speiseplan“, „Kochbücher“, „Suchen“). Andere Sprachen fallen dort auf Englisch zurück, bis Übersetzungen ergänzt sind.
- Shell mobil: Seiten, die noch nicht umgebaut sind, behalten eine schlanke Kopfzeile (Logo, Suche, +, Avatar). Umgebaute Seiten mit eigenem Kopf setzen `meta.rdOwnHeader`; Detailseiten ohne Tab-Leiste im Design (Rezept, Buch, Einstellungen, Editor, Import, Lebensmittel) `meta.rdHideTabBar`; der Kochmodus `meta.rdFullscreen`.
- Shell: Alles aus Drawer, Bottom-Sheet und altem Avatar-Menü (Import, Vorrat, Bücher, Datenbank, Einstellungen, Hilfe, Admin, Space-Wechsel, Plugins, Version, Abmelden) liegt im Avatar-Menü. Die Wochenplan-Werkzeuge (Auto-Planer, iCal, Geräte-Einstellungen) liegen im „Mehr“-Menü der Wochenplan-Seite und sind damit jetzt auch mobil erreichbar.
- Einkaufsliste:
  - Antippen der Zeile hakt ab (Design). Der bisherige Zeilen-Dialog (Kategorie, Listen, später einkaufen, ignorieren …) liegt am ⋮-Button der Zeile.
  - Linkshänder-Einstellung spiegelt die Zeile (⋮ links), statt nur den Abhak-Button zu versetzen.
  - Mobil keine Reiter mehr: Rezepte und Supermarkt-Editor über das ⋯-Menü, Desktop in der Seitenleiste.
  - Supermarkt-Chips: mobil 3, Desktop 4 (Märkte mit Kategorien zuerst), der Rest im Store-Menü (Open Data liefert 51 Märkte).
  - Menge wird immer angezeigt (auch „1 Laugenbrezel“), Mengen unter 1 bleiben erhalten (alte Eingabe machte aus 0,5 immer 1).
  - Behoben: Die klassische Eingabe ohne Autocomplete parst den Text jetzt (vorher `addIngredient()` ohne Argumente). Der Auto-Sync-Listener wird beim Verlassen der Seite entfernt.
- Rezeptansicht:
  - Kein Herz/Favorit (Tandoor hat keine Favoriten-API). Nährwert-Kacheln ohne Balken (kein Bezugswert).
  - Zusätzlich zum Design: ⋮-Menü pro Zutat (Skalieren, Einkauf, Lebensmittel/Einheit bearbeiten) und Umschalter „Zusammenfassung“ (alte Schrittübersicht). Tippen auf die Portionszahl öffnet den Skalierungsdialog (Durchmesser).
  - Hero-Buttons auf dem Foto sind in beiden Themes hell (`rgba(255,255,255,.9)`/`#1A1A17`, wie Design). Schlagwort-Chip-Farben nach Reihenfolge (1. Akzent, 2. Grün, Rest neutral).
  - Druck: eigene, immer helle Variante (`RdRecipePrint.vue`).
  - `RecipeContextMenu` hat einen optionalen `#activator`-Slot, `AddToShoppingDialog` eine optionale Prop `servings` bekommen.
- Kochmodus (`/recipe/:id/cook`): immer dunkel (Farben aus `design-tokens.json` → `cookMode`), Swipe/Pfeiltasten, Timer läuft beim Schrittwechsel weiter (Leiste oben), Ton + Vibration am Ende, Unterrezept-Schritte eingereiht, Abschluss mit Bewertung → Kochprotokoll.
- Start:
  - Weitere Einträge von heute als Zeilen unter der großen Plan-Karte; „Demnächst“ (nächste 3 Tage) nur auf Desktop. Mobile Seitenränder 24 px wie im Design.
  - Alle bisherigen Rezeptreihen (Neu, Schlagwort, Zufällig, Erstellt von, Bewertung) bleiben unter „Zuletzt angesehen“, Desktop im 6er-Raster.
  - Stöbern: „Favoriten“ = Sortierung nach Häufigkeit, „Meine Bücher“ = Bücherseite.
- Suche:
  - Mobil ohne Avatar (wie Design). Erweiterte Filter, Sortierung, gespeicherte Suchen, Pro-Seite im Bottom-Sheet (Desktop: Dialog); Ansicht Liste/Karten/Tabelle, Mehrfachauswahl über „Auswählen“.
  - „Vegetarisch“-Chip erscheint nur, wenn das Schlagwort existiert. „Lange nicht gekocht“ = zuletzt vor > 30 Tagen (nie gekochte schließt die API aus).
  - Die Ja/Nein-Auswahl der alten Filter ist übersetzt (in `SearchPage.vue` bleibt sie englisch).
- Wochenplan:
  - Desktop-Raster: Zeilen = echte Mahlzeittypen (Label-Spalte 120 px), Überschrift 44 px statt 40 px. Drag & Drop zwischen Tagen und Mahlzeittypen (Strg kopiert). Mobil: Bearbeiten-Stift statt Griff, kein Drag & Drop.
  - Die alte Kalender-Ansicht (Monat/Jahr, Drag & Drop, Geräte-Einstellungen) bleibt über das Segment „Woche | Kalender“ (Desktop) bzw. „Mehr → Kalender-Ansicht“ (mobil) erreichbar, Farben über Token-Overrides (`rd-calendar.css`).
  - „vorrätig“ fehlt in der Einkaufs-Seitenleiste (Einkaufs-Lebensmittel liefert das Feld nicht). „Zutaten der Woche“ fügt Rezepte einzeln über den bestehenden Dialog hinzu, keine Sammelfunktion.
  - Der farbige Rand nach Mahlzeittyp bleibt nur in der Kalender-Ansicht.
- Bücher:
  - Kacheln haben ein kleines ⋯-Menü (Bearbeiten/Löschen), das im Design fehlt. Kachelfarben = Foto-Platzhalter-Töne.
  - Die Buchansicht hat mobil keine Tab-Leiste (Detailseite), „Rezepte hinzufügen“ sitzt als feste Leiste unten.
  - Teilen teilt den Link zum Buch (System-Teilen/Zwischenablage); Freigaben steuert weiterhin „geteilt mit“ im Editor.
  - Die alte Blätteransicht mit Zutaten bleibt als Ansichtsmodus im ⋯-Menü.
- Vorrat: Kopfzahl und Hinweis-Karte „läuft bald ab“ beruhen auf den ersten 100 Einträgen (nach Ablauf sortiert). Viele Lagerorte scrollen im Segment waagerecht.
- Einstellungen:
  - Gruppen folgen den vorhandenen Unterseiten statt den Einzelschaltern im Design. „Standard-Portionen“, „Große Schrift“, „Display anlassen“ gibt es in Tandoor nicht und fehlen deshalb.
  - Mobil zeigt `/settings` die Übersicht, Desktop springt wie bisher aufs Profil (Liste links, Inhalt rechts).
  - Unterseiten sind inhaltlich unverändert. Mobil wird ihre eigene erste Überschrift per CSS ausgeblendet, weil der neue Kopf sie schon zeigt (außer Space-Einstellungen: dort ist es der Space-Name).
- Rezept-Editor (`/edit/recipe/:id?`, `pages/redesign/RecipeEditPage.vue`):
  - Eigene Route; Links auf den generischen Editor mit Modell `recipe` werden per `beforeEnter` umgeleitet, andere Modelle bleiben bei `ModelEditPage`. `ModelEditorBase` hat eine Prop `chromeless` (Verlassen-Dialog und Strg+S bleiben aktiv).
  - Alles auf einer Seite statt Reiter „Schritte →“; „Sonstiges“ jetzt auch bei neuen Rezepten.
  - Chip-Vorschau der Zutaten-Schnelleingabe kommt aus einem lokalen Parser, der Server-Parser (legt Lebensmittel/Einheiten an) läuft erst bei Enter.
  - Mobil: Speichern im Sticky-Kopf, Ansicht/„Speichern & ansehen“/Löschen als Knopfreihe unten (im Kopf hätten sie den Titel abgeschnitten).
  - Sichtbarkeit heißt „Privat/Geteilt“ statt „Mit Haushalt geteilt“ (privat gilt pro Space). Fett/Kursiv ohne Markierung fügt `****` ein. Gefüllte Auswahlfelder in der Desktop-Zutatentabelle ohne Label (kompakte Zeilen).
- Import (`pages/redesign/RecipeImportPage.vue`):
  - „Importieren und im Editor öffnen“ ersetzt die Checkbox „Danach bearbeiten“; „Zurücksetzen“ setzt nur den Zustand zurück statt die Seite neu zu laden.
  - „Aus Zwischenablage“ erscheint nur in sicherem Kontext (`navigator.clipboard.readText`).
  - `?url=`, `?text=`, `?bookmarklet_import=` funktionieren wie bisher.
- Login und Konto (`pages/redesign/account/`):
  - Neue Dateien mit kopierter Logik statt Umbau von `pages/account/*`: Upstream-Änderungen an der Login-Logik müssen dort von Hand nachgezogen werden.
  - „Angemeldet bleiben“ fehlt (allauth-Login kennt kein `remember`-Feld). Feld heißt „Benutzername“ statt „Benutzername oder E-Mail“, weil es als `username` geschickt wird.
  - Die alte App-Leiste für Unangemeldete entfällt auf Seiten mit `rdOwnHeader` (auch Share-Link-Ansicht).
- Datenbank (`DatabaseOverviewPage.vue`, `DatabaseListPage.vue`, `components/redesign/database/`):
  - Zähler in der Seitenleiste nur beim aktiven Modell (sonst ~30 zusätzliche API-Aufrufe).
  - „Als vorrätig markieren“/„Kategorie setzen“ stecken im bestehenden Dialog „Massenbearbeitung“.
  - Modell-Editoren bekommen eine neue Hülle (`RdModelEditorShell`) nur, wenn eine Redesign-Seite sie per `provide` anfordert; Rezept-Editor, Wochenplan-Editor und Einstellungen bleiben unberührt. Der Lebensmittel-Editor ist nur neu eingekleidet (Reiter statt Schalterkarte, „Verwendet in N Rezepten“ fehlt).
  - `/edit/:model/:id` bekommt per `router.beforeEach` eigenen Kopf und keine Tab-Leiste. Die Upstream-Eigenheit `location.reload()` nach dem Anlegen in `ModelEditPage` bleibt.
- Farben (Barrierefreiheit):
  - `--ink3` hell `#716A65` statt `#78716C` (vorher 4.47:1 auf `--bg`).
  - Dark-Theme: `info` `#2563EB` statt `#3B82F6`, `error`/`delete` `#DC2626` statt `#EF4444` (weiße Schrift auf der Fläche sonst < 4.5:1).
  - Dark: Vuetify-Farben als Textfarbe (`text-primary`, `text-create` …, Varianten text/plain/outlined/tonal) nutzen die hellen `*-ink`-Töne.
- Touch-Ziele: optisch kleinere Elemente (Schlagwort-Chips, Editor-Werkzeuge, Datenbank-Chips, Kachel-Menü) behalten ihre Größe aus dem Design, die Trefferfläche wird per `.rd-hit` (Pseudo-Element) auf 44 px erweitert. Einige Icon-Buttons sind dafür 44 statt 36/40 px groß.
- Feinschliff:
  - Vuetify-Buttons und -Tabs global ohne Versalien/Sperrung, damit alte Seiten zur neuen Typo passen.
  - Rezeptansicht zeigt bei 404/403 einen Fehlerzustand mit „Zurück“/„Zu den Rezepten“ (bzw. „Anmelden“ ohne Login) statt endlosem Skeleton.
- Die Auswahl „Tandoor / Tandoor Dark“ in den Darstellungs-Einstellungen ist durch das Segment System/Hell/Dunkel ersetzt. Das alte Benutzerfeld `theme` bleibt in der Datenbank und dient als Fallback.

## Offene Fragen

- Rezept: Testdaten von Rezept 1 haben Rezept-Nährwerte bekommen (Lebensmittelwerte waren leer). „N× gekocht“/„zuletzt gekocht“ werden aus den ersten 100 Kochprotokollen berechnet, weil `recipe.lastCooked` im Detail-Endpunkt leer ist. Der Einkaufs-Dialog lädt seine Daten (bestehendes Verhalten) schon beim Öffnen der Seite.
- Suche: „Unter 30 min“ und „★ 4,5+“ filtern teilweise im Browser, weil die API keinen Zeitfilter kennt und `rating_gte` nur ganze Zahlen annimmt (Zeitfilter lädt bis zu 1000 Rezepte). Serverseitig ginge es nur mit Backend-Änderung.
- Suche/Start: `last_cooked` ist in der Rezeptliste der API immer leer (Annotation heißt anders) und `rating` kommt nur bei Filter/Sortierung nach Bewertung – wirkt wie ein Upstream-Fehler. „gekocht vor …“, Sterne und „12× gekocht“ erscheinen deshalb nur, wenn die Daten da sind.
- Bücher mit gespeicherter Suche: Die Rezeptzahl in der Übersicht summiert manuelle Einträge und Suchtreffer; Rezepte in beiden zählen doppelt. Exakt ginge nur durch Laden aller Rezepte.
- Einkaufsliste: Ist der Store schon geladen (Badge der Tab-Leiste), holt die Seite beim Öffnen nur Änderungen (`autoSync`) statt alles neu. Einträge, die ein anderes Gerät gelöscht hat, verschwinden dann erst nach komplettem Neuladen. Die alte Seite lud immer alles neu – zurückstellen, falls das stört.

- Barrierefreiheit in alten Komponenten (nicht umgebaut, deshalb nicht angefasst): Sterne-Bewertung (`v-rating`, 20–28 px), Datumsfeld im Kochprotokoll (Kalender-Icon ohne Namen), alte Buttons mit 36 px Höhe in den Einstellungs-Unterseiten, `text-disabled`-Hinweistexte (2.4:1).
- Lighthouse wurde nicht ausgeführt (nicht auf der VM installiert); vor einem Release einmal mit Chrome DevTools mobil laufen lassen.

## Entwicklung

- Node 24, Paketmanager **yarn 1** (wie Upstream-CI): `cd vue3 && yarn install --frozen-lockfile && yarn build`. Das `package-lock.json` von Upstream ist nicht synchron, `npm ci` schlägt deshalb fehl.
- `npx vue-tsc --noEmit -p tsconfig.app.json`: Upstream hat bereits 577 Typfehler (Stand `846bcd6`), Maßstab ist „keine neuen“.
- Lokale Testinstanz ohne Docker: Python-venv im Repo-Root, SQLite, `DEBUG=1`, `python manage.py runserver`. Das gebaute Frontend liegt in `cookbook/static/vue3/` und wird von django-vite im Produktionsmodus geladen (nach jedem Build Server neu starten, das Manifest wird beim Start gelesen).
- Referenzbilder: `docs/redesign/screenshots/` (nicht im Git, zu groß), klickbare Prototypen: `docs/redesign/designs/index.html`.
- Screenshots/A11y-Check: `RD_PLAYWRIGHT=<pfad-zu-playwright> RD_USER=… RD_PASS=… node docs/redesign/tools/shoot.mjs <port> <pfad> <präfix> [--only=mob|desk] [--full] [--anon] [--steps=docs/redesign/tools/a11y.mjs]` erzeugt je 4 Bilder (mobil/Desktop × hell/dunkel) und meldet Konsolenfehler.
- Route-Meta der Shell: `rdOwnHeader` (Seite hat eigenen Kopf, mobile Kompaktleiste entfällt), `rdHideTabBar` (Detailseite ohne Tab-Leiste), `rdFullscreen` (Kochmodus, kein Rahmen).

### Docker-Build

Das `Dockerfile` baut das Frontend nicht selbst, die Upstream-CI legt `cookbook/static/vue3/` vorher hinein. Ablauf:

```bash
cd vue3 && yarn install --frozen-lockfile && yarn build && cd ..
docker build -t tandoor-redesign .
```

Getestet am 20.12.2026 (Stand `93be6cc`): Build erfolgreich (Image 1,7 GB). Der Container startet mit SQLite, liefert das neue Frontend aus, Ersteinrichtung → Anmeldung → Willkommen-Assistent funktioniert.

Achtung bei lokalem Build im Arbeitsordner: `.dockerignore` schließt `.venv/` und lokale Testdaten nicht aus, sie landen sonst im Image. Sauberer ist ein frischer Klon des Branches plus kopiertes `cookbook/static/vue3/`.

### Image und Deployment

- Jeder Push auf `ui-redesign` baut per `.github/workflows/redesign-image.yml` Frontend + Image und legt es öffentlich als `ghcr.io/tech-kev/tandoor:ui-redesign` (zusätzlich `sha-<kurz>`) ab.
- Produktiv seit 20.12.2026: Portainer-Stack `tandoor_recipes` nutzt dieses Image statt `vabene1111/recipes:2.7.10`, Datenbank und Volumes unverändert (Basis ist exakt 2.7.10, keine Migrationen).
- Update: nach dem Workflow-Lauf den Stack in Portainer mit „Re-pull image“ neu deployen.
- Rückweg: `image:` wieder auf `vabene1111/recipes:2.7.10` stellen. Das geht nur, solange kein Upstream-Stand mit neuen Migrationen gemergt wurde; danach nur mit DB-Backup.

### Upstream-Updates mergen

```bash
git fetch upstream
git checkout ui-redesign
git merge upstream/develop
```

Typische Konfliktstellen und Vorgehen:

| Datei | Warum | Lösung |
|---|---|---|
| `vue3/src/locales/*.json` | Weblate sortiert und ergänzt, wir fügen `rd_*` hinzu | `python3 docs/redesign/tools/merge_locales.py` (Vereinigung beider Seiten, sortiert, `git add`) |
| `vue3/src/apps/tandoor/main.ts` | Routen zeigen auf `pages/redesign/…` und tragen `rdOwnHeader`/`rdHideTabBar`/`rdFullscreen` | Neue Upstream-Routen übernehmen, bei umgebauten Seiten unsere Zeile behalten; neue Seiten ohne eigenen Kopf brauchen kein Meta |
| `vue3/src/apps/tandoor/Tandoor.vue` | alte App-Leiste/Drawer/Bottom-Nav durch `RdAppHeader`/`RdBottomNav` ersetzt | Upstream-Änderungen an Navigation in `components/redesign/shell/` nachziehen (Menüpunkte kommen weiter aus `getNavigationDrawer()`/`getUserNavigation()`) |
| `vue3/src/vuetify.ts` | Themes `light`/`dark` aus `redesign/theme.ts`, Defaults gemergt | Upstream-Defaults übernehmen, unsere Theme-Zeilen behalten |
| `vue3/src/stores/UserPreferenceStore.ts` | `themeMode`/`updateTheme()` | beide Änderungen behalten |
| `ModelEditorBase.vue`, `RecipeContextMenu.vue`, `GlobalSearchDialog.vue`, `AddToShoppingDialog.vue`, `RecipeBookEditor.vue`, `RecipeViewPage.vue`, `ShoppingListPage.vue` | kleine Erweiterungen (Slots, Props, `chromeless`, Fehlerzustand) | Upstream übernehmen, unsere markierten Stellen (`redesign:`-Kommentare) wieder einsetzen |

Danach: `yarn build`, `npx vue-tsc --noEmit -p tsconfig.app.json` (keine neuen Fehler), kurz durch die Seiten klicken.
Logik, die wir in neue Dateien kopiert haben (Upstream-Änderungen dort von Hand nachziehen): `pages/redesign/account/*` (aus `pages/account/*`), `pages/redesign/RdSearchPage.vue` (Filter aus `SearchPage.vue`), `pages/redesign/RecipeImportPage.vue` (aus `RecipeImportPage.vue`), `pages/redesign/Database*Page.vue` (aus `ModelListPage.vue`/`DatabasePage.vue`). Ein `git log upstream/develop -- <alte Datei>` seit dem letzten Merge zeigt, was nachzuziehen ist.

## Bestandsaufnahme (Funktionen der alten Seiten)

Stand `846bcd6`, Pfade relativ zu `vue3/src/`. Abgehakt wird, sobald die Funktion in der neuen Oberfläche erreichbar ist.

### 0. Shell (Rahmen, Navigation, Menüs)

**Obere Leiste (nur angemeldet, nicht im Druckmodus)**
- [ ] Logo führt zur Startseite. Statt des Tandoor-Logos kann ein eigenes Space-Logo erscheinen (`activeSpace.navLogo`). Ob es angezeigt wird, steuert `navShowLogo`.
- [ ] Die Farbe der Leiste kommt zuerst aus dem Space (`navBgColor`), sonst aus den Nutzereinstellungen.
- [ ] Die Leiste ist entweder fixiert (`navSticky`, mit Schatten beim Scrollen) oder scrollt mit.
- [ ] Button „Suche“ öffnet die globale Suche. Auf dem Desktop steht das Kürzel Strg+K dabei.
- [ ] Ein „+“-Menü bietet „Rezept erstellen“ (`/edit/recipe`) und „Rezept importieren“.
- [ ] Ein Avatar mit dem Anfangsbuchstaben öffnet das Benutzermenü:
  - Benutzerinfo: Name, aktiver Space und Haushalt. Klickt man auf „Kein Haushalt“, öffnet sich die UserSpace-Liste.
  - Einstellungen
  - Hilfe (`/help`)
  - Admin (Django-Admin, nur für Superuser)
  - Space-Wechsel: nur bei mehr als einem Space; der aktive Space ist markiert
  - Einträge aus Plugins
  - Abmelden

**Banner**
- [ ] Hinweis auf die gehostete Gratisversion (`maxRecipes == 10` und gehostet) mit Button „Jetzt upgraden“.
- [ ] Warnung, wenn das Space-Limit überschritten ist, mit Link zu den Space-Einstellungen.
- [ ] Space-Nachricht (`activeSpace.message`) als Info-Leiste.
- [ ] Nicht angemeldet: eine schlichte Leiste mit Tandoor-Logo, das auf tandoor.dev verlinkt.

**Seitenleiste (nur ab Breakpoint lg)**
- [ ] Benutzerinfo.
- [ ] Einträge: Start, Suche, Wochenplan, Einkauf, Import, Vorrat, Bücher, Datenbank, dazu Plugin-Einträge.
- [ ] Kontextabhängig auf der Wochenplan-Seite: Auto-Planer-Dialog, Kalender-Dialog (iCal) und die Geräte-Einstellungen des Wochenplans.
- [ ] Unten: Einstellungen und „Tandoor ‹Version›“ (öffnet den Hilfe-Dialog mit Themen-Seitenleiste).

**Mobile Navigation unten (unter lg)**
- [ ] Buttons: Start, Wochenplan, Einkauf, Menü.
- [ ] Das Menü ist ein Bottom-Sheet mit Benutzerinfo, Einstellungen, Import, Datenbank, Suche, Vorrat, Bücher und Plugin-Einträgen.
- [ ] **Lücke:** Auto-Planer und iCal-Kalender sind mobil nicht erreichbar, weil es sie nur in der Seitenleiste gibt.

**Globale Suche (Dialog)**
- [ ] Öffnen per Button oder Strg+K. Mobil läuft sie im Vollbild.
- [ ] Ohne Eingabe: „Alle Rezepte“ und die ersten 5 Rezepte.
- [ ] Mit Eingabe:
  - Treffer aus der lokal geladenen Rezept-Flatlist (bis zu 10)
  - Bei weniger als 3 Treffern zusätzlich Server-Treffer (verzögert per Debounce)
  - Zuletzt ein Eintrag „In erweiterter Suche suchen“
- [ ] Tastatur: Pfeil hoch/runter, Enter zum Öffnen, Esc zum Schließen. Treffer zeigen ein Bild oder einen Buchstaben-Avatar.
- [ ] Buttons „Erweitert“ (Suchseite) und „Schließen“.

**Sonstiges**
- [ ] Globale Snackbar-Meldungen über `VSnackbarQueued` und den MessageStore.
- [ ] Automatische Weiterleitungen: zur Willkommensseite, wenn das Space-Setup fehlt; zur Haushalt-Einrichtung, wenn der Haushalt fehlt; von der Login-Seite zum Start, wenn man schon angemeldet ist.
- [ ] Der Seitentitel kommt aus der Route.
- [ ] Die Vuetify-Sprache wird aus `<html lang>` übernommen.

**Schlüsseldateien / wiederverwendbare Logik:**
- `apps/tandoor/Tandoor.vue`: `logout()` ruft `AuthenticationCurrentSessionApi.allauthClientV1AuthSessionDelete` auf; `init()` ruft `useUserPreferenceStore().init()` auf.
- `composables/useNavigation.ts`: `getNavigationDrawer()`, `getBottomNavigation()`, `getUserNavigation()`. Plugins hängen sich über `TANDOOR_PLUGINS` ein.
- Space-Wechsel: `useUserPreferenceStore().switchSpace(space)`.
- Banner-Logik: `isSpaceAboveLimit()` in `utils/logic_utils`.
- Globale Suche: `ApiApi.apiRecipeFlatList()` und `apiRecipeList({query})`, verzögert über `useDebouncedSearch`.
- Hilfe: `dialogs/HelpDialog.vue` und `display/HelpView.vue`.
- Routen: `apps/tandoor/main.ts`.

---

### 1. Startseite

> ✅ Umgesetzt (`pages/redesign/RdStartPage.vue`, `RdSearchPage.vue`): alle Punkte erreichbar, siehe Abweichungen oben.

- [ ] Wochenplan-Vorschau für heute bis heute+3 (abschaltbar über `deviceSettings.start_showMealPlan`).
  - Die Spaltenzahl hängt vom Breakpoint ab; man blättert mit Pfeilen.
  - Klick auf einen Eintrag mit Rezept öffnet die Rezeptansicht mit `?servings=` aus dem Plan.
  - Bei Einträgen ohne Rezept öffnet ein Klick den Editor.
  - Jeder Eintrag hat ein Menü mit „Bearbeiten“.
  - Pro Tag gibt es einen „+“-Button für einen neuen Plan mit diesem Datum.
- [ ] Ohne Rezepte (Anzahl 0) erscheinen zwei Karten: „Erstes Rezept erstellen“ und „Erstes Rezept importieren“.
- [ ] Rezeptreihen, welche erscheinen, hängt von der Rezeptanzahl ab:

  | Reihe | Bedingung |
  |---|---|
  | Zuletzt angesehen | > 10 Rezepte |
  | Neu (14 Tage) | > 10 |
  | Zufälliges Schlagwort | > 10 |
  | Zufällig | > 0 |
  | Erstellt von (zufälliger Nutzer) | > 10 |
  | Bewertung ≥ 4 | > 10 |
  | zweites Schlagwort, zweites Zufällig | > 25 |

- [ ] Jede Reihe hat einen Titel „Mehr >“, der die Suchseite mit passenden Filtern öffnet.
- [ ] Reihen blättern horizontal (`v-window` mit Pfeilen); beim Laden erscheinen Skeletons.
- [ ] Jede Rezeptkarte zeigt:
  - Bild und Name (Link zum Rezept)
  - Kontextmenü (siehe Abschnitt 2)
  - Bis zu 3 Schlagwörter (klickbar, führen in die Suche)
  - Abzeichen „privat“ und „extern“
  - Gesamtzeit (Arbeits- plus Wartezeit)
- [ ] Großer Button „Rezepte ansehen“ führt zur Suche.

**Schlüsseldateien / wiederverwendbare Logik:**
- `pages/StartPage.vue`: Rezeptanzahl über `apiRecipeList({pageSize:1}).count`.
- `display/HorizontalMealPlanWindow.vue`: `useMealPlanStore().refreshFromAPI(now, now+7)`.
- `display/HorizontalRecipeWindow.vue`: `loadRecipes()` mit den Modi `numRecent`, `random`, `_new`, `rating`, `apiKeywordList({random})`, `apiUserList`; `openSearch()` öffnet die Suche mit Query-Parametern.
- Spaltenzahl: `homePageCols()` in `utils/breakpoint_utils`.
- `display/RecipeCard.vue`: Prop `servings` und `linkTarget`.
- `display/KeywordsBar.vue`: Chips verlinken auf `SearchPage?keywords=`.

---

### 2. Rezeptansicht

> ✅ Umgesetzt (`components/redesign/recipe/RecipeDetail.vue`, Kochmodus `pages/redesign/CookModePage.vue`): alle Punkte erreichbar, siehe Abweichungen oben. Share-Link ohne Anmeldung getestet (Ansicht, Portionen, Kochmodus).

**Kopfbereich (mobil und Desktop unterschiedlich aufgebaut)**
- [ ] Bild (fehlt es, erscheint ein Platzhalter) und Name. Mobil wird der Name gekürzt und klappt per Antippen aus.
- [ ] Kontextmenü (nur angemeldet), siehe unten.
- [ ] Schlagwort-Chips führen in die Suche.
- [ ] Abzeichen „privat“ mit der Liste der Nutzer, mit denen geteilt wurde.
- [ ] Sternebewertung, nur lesend (mobil in halben Sternen).
- [ ] Beschreibung. Auf dem Desktop zusätzlich „erstellt von X (Datum)“.
- [ ] Kennzahlen: Arbeitszeit, Wartezeit, Portionen (oder `servingsText`). Klick auf Portionen öffnet den Skalierungsdialog.

**Portionen skalieren (`RecipeScalingDialog`)**
- [ ] Zahlenfeld mit +/−, Buttons ÷2 und ×2.
- [ ] Hat das Rezept einen Durchmesser, gibt es ein Durchmesser-Feld (mit Einheitentext). Die Portionen ergeben sich dann aus Basisportionen × (d/d₀)², auf 2 Nachkommastellen gerundet.
- [ ] „Zurücksetzen“ stellt Basisportionen und Durchmesser wieder her, „Speichern“ übernimmt den Wert.
- [ ] Startwert für die Portionen: `?servings=` aus der URL, sonst `recipe.servings`, sonst 1.

**Dateirezepte (`recipe.filePath`, nicht im Druckmodus)**
- [ ] Aufklappbereich „Externes Rezept“: PDF im iframe oder Bild. Er ist automatisch offen, wenn das Rezept nicht intern ist oder keine Schritte hat.
- [ ] Karte „Mit KI umwandeln“ (nur bei nicht-internen Rezepten, KI im Space aktiv): KI-Anbieter wählen, starten. Danach werden Schritte, Schlagwörter, Portionen und Zeiten übernommen, und das Rezept wird gespeichert.

**Schrittübersicht** (nur wenn `showIngredientOverview` gesetzt ist, nicht im Druckmodus)
- [ ] Aufklappbereich mit Umschalter „Strukturiert / Zusammenfassung“ (pro Gerät gespeichert in `recipe_mergeStepOverview`).
- [ ] Strukturiert: Zutaten pro Schritt (mit Überschrift, wenn `showAsHeader` gesetzt ist), Unterrezepte als verlinkte Karte mit deren Zutaten.
- [ ] Zusammenfassung: Zutaten aller Schritte inklusive Unterrezepte, zusammengefasst nach Lebensmittel und Einheit, alphabetisch sortiert, ohne Checkbox.
- [ ] Menü pro Zutat:
  - „Skalieren“: Zielmenge eingeben, daraus ergibt sich der Faktor, daraus die Portionen.
  - „Einkauf“: setzt diese eine Zutat auf die Einkaufsliste.
  - Lebensmittel bearbeiten, Einheit bearbeiten.

**Schritte (`StepView`)**
- [ ] Titel ist der Schrittname oder „Schritt N“.
- [ ] Timer-Button zeigt die Minuten und startet den Timer.
- [ ] Button „Schritt erledigt“ klappt den Schritt-Inhalt ein bzw. wieder aus.
- [ ] Zutatentabelle (abhängig von `showIngredientsTable`):
  - Checkbox, Klick auf die Zeile hakt ab
  - Menge, auf Wunsch als Bruch (`useFractions`)
  - Einheit und Lebensmittel jeweils in Singular/Plural je nach Menge
  - Das Lebensmittel verlinkt auf sein Rezept (falls `food.recipe`) oder auf seine externe URL (falls `food.url`)
  - Notiz als Sprechblase mit Tooltip (im Druckmodus als Text)
  - Überschriften-Zeilen
- [ ] Anleitung als gerendertes Markdown. Zahlen und Vorlagen darin skalieren mit (`<scalable-number>`, `<plural-name>`).
- [ ] Unterrezept (`stepRecipe`): eingebettete Karte mit allen Schritten des Unterrezepts (rekursiv, gleicher Faktor) und einem Link, der es im neuen Tab öffnet.
- [ ] Schritt-Datei: Bildvorschau oder Download-Link.

**Timer (`Timer.vue`)**
- [ ] Fortschrittsbalken, Restzeit hh:mm:ss, „Fertig um HH:MM“ (+X Tage).
- [ ] Buttons −1 min, +1 min, Pause/Weiter, Stopp (setzt zurück und schließt).
- [ ] Ist die Zeit abgelaufen, wechselt die Farbe auf Warnung.
- [ ] **Lücke:** Es gibt keinen Ton und keine Benachrichtigung, wenn der Timer abläuft. Außerdem wird das `setInterval` nie aufgeräumt.

**Eigenschaften / Nährwerte (`PropertyView`)**
- [ ] Tabelle mit Spalten „pro Portion“ und „gesamt“ (skaliert mit dem Faktor).
- [ ] Umschalter Lebensmittel / Rezept (nur wenn das Rezept eigene Eigenschaften hat).
  - Standard ist „Lebensmittel“.
  - Auf „Rezept“ wird umgeschaltet, wenn keine Lebensmittelwerte vorhanden sind, oder wenn Werte fehlen und Rezeptwerte vorhanden sind.
- [ ] Info-/Warn-Icon pro Eigenschaft öffnet einen Dialog: Anteil jedes Lebensmittels in Prozent (Kreisanzeige, farbig nach Anteil).
  - Bei fehlender Umrechnung: Chip, der direkt den UnitConversion-Editor öffnet (vorbefüllt).
  - Bei fehlender Einheit: Chip, der zum Rezept-Editor führt.
  - Bei fehlenden Eigenschaften: Chip, der den Lebensmittel-Editor öffnet.
  - Danach wird das Rezept neu geladen.
  - Button „Eigenschaften-Editor“ führt zu `PropertyEditorPage?recipe=`.

**Metadaten-Karten**
- [ ] „Erstellt von“, „Erstellt am“ und „Aktualisiert am“ verlinken jeweils auf die Suche mit passendem Filter (nur angemeldet).
- [ ] „Importiert von“ mit Link zur Quell-URL.

**Aktivität / Kochprotokoll** (Einstellung `comments`)
- [ ] Formular: Kommentar, Bewertung (löschbar), Portionen (folgen den aktuellen Portionen), Datum, Button „Erstellen“.
- [ ] Liste aller Kochprotokolle: Avatar, Name, Kommentar, Portionen, Sterne, relative Zeit mit Tooltip.
- [ ] Eigene Einträge lassen sich bearbeiten und löschen (öffnet den CookLog-Editor).

**Kontextmenü (`RecipeContextMenu`, auch auf Karten und in der Suche)**
- [ ] Bearbeiten.
- [ ] Zum Wochenplan hinzufügen: MealPlan-Editor, vorbefüllt mit Rezept und Portionen.
- [ ] Zur Einkaufsliste hinzufügen: `AddToShoppingDialog`, siehe unten.
- [ ] Eigenschaften-Editor.
- [ ] Vorrat: legt ein Lebensmittel mit dem Rezeptnamen an (`apiFoodCreate`) und öffnet den Buchungsdialog.
- [ ] Teilen: erzeugt einen Freigabelink, Kopieren-Button, „Teilen“ über `navigator.share`.
- [ ] Duplizieren: kopiert Rezept, Schritte, Zutaten, Eigenschaften und Bild, danach öffnet sich die Kopie.
- [ ] Drucken: öffnet im neuen Tab `?print=true&servings=`.
- [ ] **Hinweis:** „Zu Buch hinzufügen“ fehlt hier. Das geht nur im Buch-Editor.

**Dialog „Zur Einkaufsliste hinzufügen“**
- [ ] Mehrfachauswahl von Einkaufslisten; Listen können neu angelegt werden. Bleibt die Auswahl leer, gilt die Standardliste.
- [ ] Aufklappbereich pro Rezept **plus alle verwandten Rezepte** (Unterrezepte).
- [ ] Jede Zutat mit Checkbox. Vorausgewählt ist alles, was nicht `ignoreShopping` oder `foodOnhand` ist.
- [ ] Portionen mit +/−; die Mengen in der Vorschau skalieren mit.
- [ ] Button „Zur Einkaufsliste hinzufügen“.

**Weitere Modi**
- [ ] Druckmodus `?print=true`:
  - Keine App-Leiste, keine Navigation
  - Karten flach, Zutaten und Anleitung zweispaltig, Notizen als Text
  - Druckdialog öffnet nach 500 ms automatisch
  - Immer helles Theme
- [ ] Freigabelink `?share=`: das Rezept ist ohne Anmeldung sichtbar. Darunter erscheint die Karte „In Tandoor importieren“ mit den Reitern tandoor.dev und Selbst gehostet (URL-Feld).
- [ ] Wake-Lock: der Bildschirm bleibt an, solange die Rezeptansicht offen ist.
- [ ] Beim Öffnen wird ein ViewLog angelegt (nur angemeldet).

**Schlüsseldateien / wiederverwendbare Logik:**
- `pages/RecipeViewPage.vue`: `refreshData()` ruft `apiRecipeRetrieve({id, share})` und `apiViewLogCreate` auf und startet `window.print()`.
- `display/RecipeView.vue`:
  - `ingredientFactor = servings / max(recipe.servings, 1)`
  - Wake-Lock über `useWakeLock().request('screen')` und `release()`
  - `aiConvertRecipe()` nutzt `useFileApi().doAiImport(providerId, null, '', recipeId)` und danach `apiRecipeUpdate`
- `display/StepView.vue`: stellt den Timer bereit (`<timer :seconds="step.time*60">`).
- `display/Timer.vue`, `display/StepsOverview.vue` (`mergedIngredients`), `display/IngredientsTable.vue`:
  - `addToShopping(i)` ruft `apiShoppingListEntryCreate` auf (Menge × Faktor)
  - Emit `scale`
- `display/Instructions.vue`: kompiliert HTML zur Laufzeit mit `ScalableNumber` und `PluralName`.
- Hilfsfunktionen: `calculateFoodAmount()` in `utils/number_utils.ts`; `ingredientToUnitString()`, `ingredientToFoodString()`, `pluralString()` in `utils/model_utils.ts`.
- `display/PropertyView.vue`: `propertyList`, `refreshRecipe()`, `colorScale()`.
- `display/RecipeActivity.vue`: `recLoadCookLog()` und `saveCookLog()` mit `apiCookLogCreate`.
- `dialogs/RecipeScalingDialog.vue`: `changeDiameter()`. `inputs/NumberScalerDialog.vue` ist die allgemeine Variante.
- **Rezept auf die Einkaufsliste:** `dialogs/AddToShoppingDialog.vue`:
  - `createShoppingListRecipe()` ruft `apiShoppingListRecipeCreate` auf, danach `apiShoppingListRecipeBulkCreateEntriesCreate({id, shoppingListEntryBulkCreate:{entries, shoppingListsIds}})`
  - Verwandte Rezepte über `apiRecipeRelatedList`
- `inputs/RecipeContextMenu.vue`: `duplicateRecipe()` und `addToPantry()`. Bild kopieren über `useFileApi().updateRecipeImage(id, null, url)`.
- Weitere: `dialogs/RecipeShareDialog.vue` (`apiShareLinkRetrieve`), `display/ExternalRecipeViewer.vue`, `dialogs/ImportTandoorDialog.vue`.
- Druckmodus: `useUserPreferenceStore().isPrintMode` (`useRouteQuery('print')`).

---

### 3. Suche (erweitert, `/advanced-search`)

> ✅ Umgesetzt (`pages/redesign/RdStartPage.vue`, `RdSearchPage.vue`): alle Punkte erreichbar, siehe Abweichungen oben.

- [ ] Suchfeld mit Debounce; Enter sucht sofort, Löschen setzt zurück. Der Suchbegriff steht in der URL (`?query=`).
- [ ] Ein Pfeil-Button klappt das Filter-Panel auf. Ein Badge zeigt an, ob Filter aktiv sind.
- [ ] Filter werden dynamisch per „Filter hinzufügen“ (Autocomplete) eingeblendet und lassen sich einzeln entfernen (X). Welche sichtbar sind, merkt sich das Gerät (`search_visibleFilters`). Filter mit Werten aus der URL werden automatisch eingeblendet.
- [ ] Verfügbare Filter:
  - Sortierung:
    - Zufall
    - Suchrang ↑↓
    - Name A–Z/Z–A
    - Zuletzt gekocht ↑↓
    - Bewertung ↑↓
    - Häufigkeit (Favorit) ↑↓
    - Erstelldatum ↑↓
    - Zuletzt angesehen ↑↓
  - Schlagwörter, Lebensmittel und Bücher jeweils in vier Varianten: beliebig, alle, ausschließen-beliebig, ausschließen-alle
  - Erstellt von
  - Einheiten (beliebig)
  - Externe ausblenden
  - Bewertung (genau, ≥, ≤)
  - Mal gekocht (genau, ≥, ≤)
  - Vorrätig (`makenow`)
  - Gekocht nach / vor
  - Angesehen nach / vor
  - Erstellt am, am/nach, am/vor
  - Aktualisiert am, am/nach, am/vor
  - Unterkategorien einbeziehen
- [ ] Gespeicherte Suchen (CustomFilter): auswählen und laden; speichern überschreibt die gewählte, ohne Auswahl öffnet sich ein Dialog für eine neue mit Namen. Filter im alten Tandoor-1-Format werden umgewandelt.
- [ ] Ansicht Tabelle oder Karten (Gerätespeicher), Einträge pro Seite 10/25/50/100.
- [ ] Buttons „Zurücksetzen“ und „Suchen“.
- [ ] Tabellenansicht:
  - Spalten: Bild (oder Zufalls-Icon), Name, Schlagwörter (ab md), Aktionen (Kontextmenü)
  - Klick auf eine Zeile öffnet das Rezept
  - Mehrfachauswahl mit Sammelmenü „Sammelbearbeitung“ und „Alle löschen“
- [ ] Kartenansicht: `RecipeCard` im Raster.
- [ ] Blättern über Seitenzahlen. Bei Zufallssortierung gibt es stattdessen den Button „Zufällige Rezepte“ (neu würfeln).
- [ ] Sammelbearbeitung:
  - Schlagwörter hinzufügen, entfernen, ersetzen oder alle entfernen
  - Privat ja/nein; geteilte Nutzer hinzufügen, entfernen, ersetzen oder alle entfernen
  - Arbeitszeit, Wartezeit, Portionen, Portionstext
  - Zutatenübersicht anzeigen
  - Beschreibung löschen
  - u. a.
- [ ] Nach jeder Suche scrollt die Seite nach oben.

**Schlüsseldateien / wiederverwendbare Logik:**
- `pages/SearchPage.vue`:
  - `searchRecipes()` ruft `apiRecipeList(params)` auf; Parameter-Namen = Filter-IDs
  - Die Filter-Definitionen liegen im Objekt `filters` (jeweils `useRouteQuery` als URL-State)
  - Weitere Funktionen: `isFilterDefaultValue()`, `saveCustomFilter()`, `createCustomFilter()`, `loadSelectedCustomFilter()`, `filtersToCustomFilterFormat()`, `transformTandoor1Filter()`
- Weitere Komponenten: `composables/useDebouncedSearch`, `dialogs/BatchEditRecipeDialog.vue`, `dialogs/BatchDeleteDialog.vue`, `inputs/RatingField.vue`.

---

### 4. Wochenplan

> ✅ Umgesetzt (`pages/redesign/RdMealPlanPage.vue`): alle Punkte erreichbar, siehe Abweichungen oben.

- [ ] Kalender (vue-simple-calendar) mit Zeitraum Woche/Monat/Jahr, 1–4 Zeiträumen, Wochenstart und Kalenderwochen. Alle diese Einstellungen gelten pro Gerät.
- [ ] Kopfzeile: angezeigter Zeitraum als Text (ab md), Datumsauswahl, Pfeile für vorigen/nächsten Zeitraum, Button „Heute“.
- [ ] Einträge:
  - Farbiger Rand nach Mahlzeittyp
  - Rezeptbild (auf großen Bildschirmen)
  - Titel oder Rezeptname
  - Einkaufswagen-Icon, wenn der Eintrag auf der Einkaufsliste steht
  - Klick öffnet den Editor
- [ ] Drag & Drop eines Eintrags auf einen anderen Tag verschiebt ihn. Dauer und Uhrzeit bleiben erhalten. **Mit Strg** wird kopiert statt verschoben (inklusive Einkauf).
- [ ] Klick auf einen leeren Tag öffnet den Editor für einen neuen Eintrag an diesem Datum.
- [ ] Daten werden für den sichtbaren Zeitraum nachgeladen.
- [ ] Nur in der Desktop-Seitenleiste:
  - Auto-Planer: Mahlzeittyp, Schlagwörter (UND/ODER), Portionen, Zeitraum, „Zur Einkaufsliste hinzufügen“
  - Kalender/iCal: URL mit einem automatisch erzeugten Token (Scope `mealplan`), Kopieren- und Download-Button
  - Geräte-Einstellungen

**MealPlan-Editor (Dialog oder Seite)**
- [ ] Reiter „Plan“:
  - Rezept wählen; die Rezeptkarte öffnet sich im neuen Tab mit den Portionen
  - Titel
  - Datumsbereich (mehrtägig) und Uhrzeit (Zeitauswahl im 24-h-Format)
  - Buttons: Dauer −1 Tag, Bereich verschieben ←/→, Dauer +1 Tag
  - Mahlzeittyp (kann neu angelegt werden; seine Standarduhrzeit wird übernommen)
  - Portionen (werden bei Rezeptwechsel aus dem Rezept übernommen)
  - Notiz
- [ ] Neuer Eintrag: Checkbox „Zur Einkaufsliste hinzufügen“ (Vorgabe aus `mealplanAutoaddShopping`).
- [ ] Bestehender Eintrag ohne Einkauf: Button „Hinzufügen“ öffnet den AddToShoppingDialog mit Bezug zu diesem Plan.
- [ ] Reiter „Einkaufsliste“ (nur bei bestehenden Einträgen): eingebettete Einkaufsliste nur für diesen Plan.
- [ ] Vorgaben für neue Einträge: heute 12:00, Standard-Mahlzeittyp des Nutzers.
- [ ] Speichern, Löschen, Hinweis auf ungespeicherte Änderungen, Strg+S (über ModelEditorBase).

**Schlüsseldateien / wiederverwendbare Logik:**
- `display/MealPlanView.vue`: `planItems`, `refreshVisiblePeriod()`, `dropCalendarItemOnDate()`.
- `stores/MealPlanStore.ts`: `refreshFromAPI(from,to)`, `createObject()`, `updateObject()`, `deleteObject()`, `refreshLastUpdatedPeriod()`, die Map `plans`, die Liste `planList`.
- Weitere Komponenten: `display/MealPlanCalendarItem.vue`, `display/MealPlanCalendarHeader.vue`.
- `model_editors/MealPlanEditor.vue`: `applyTimeToEditingDates()`, `updateDate()`, `initializeDateRange()`; Hilfsfunktionen `shiftDateRange()` und `adjustDateRangeLength()` in `utils/date_utils`.
- Auto-Planer: `dialogs/AutoPlanDialog.vue` (`apiAutoPlanCreate`).
- Kalender: `dialogs/MealPlanIcalDialog.vue` (`apiAccessTokenList`/`Create`, `/api/meal-plan/ical/`).
- Geräte-Einstellungen: `settings/MealPlanDeviceSettings.vue`.

---

### 5. Einkaufsliste

> ✅ Umgesetzt (`pages/redesign/ShoppingPage.vue`): alle Punkte erreichbar, siehe Abweichungen oben.

**Reiter**
- [ ] „Einkaufsliste“ (Anzahl Lebensmittel, Spinner während der Synchronisierung), „Rezepte“ (Anzahl), „‹gewählter Supermarkt›“ (nur wenn einer gewählt ist).

**Einstellungsmenü (Schieberegler-Icon)**
- [ ] Gruppieren nach Kategorie, Ersteller oder Rezept.
- [ ] Nur Kategorien des gewählten Supermarkts (nur bei Gruppierung nach Kategorie).
- [ ] Supermarkt wählen.
- [ ] Verschobene Einträge anzeigen; kürzlich erledigte anzeigen.
- [ ] Export.
- [ ] Info-Zeile: Rezept, Wochenplan und Ersteller jeweils ein- oder ausblenden.
- [ ] Eingabe „New Input“ (Autocomplete) ein/aus.
- [ ] Debug-Ansicht (nur im Server-Debug-Modus).

**Leiste über der Liste**
- [ ] Auswahlmodus ein; im Auswahlmodus „Alle“ bzw. „Keine“.
- [ ] Rückgängig (Undo-Stack).
- [ ] Supermarkt-Chip: „Keiner“, Liste der Supermärkte, „Anlegen“.
- [ ] Listen-Filter-Chip: Alle, Keine, einzelne Listen (farbig). Pro Liste gibt es Bearbeiten und Löschen, außerdem „Neue Liste“.

**Eingabe**
- [ ] Autocomplete-Modus (Standard): Lebensmittel suchen und auswählen, dann mit Menge 1 hinzufügen. Freitext wird über den Zutaten-Parser zerlegt.
- [ ] Klassisches Textfeld mit +-Button. **Vermutlich Bug:** `addIngredient()` wird ohne Argumente aufgerufen, dadurch wird der Text nicht geparst (Menge NaN, Lebensmittel null).
- [ ] Neue Einträge landen automatisch in den gerade gefilterten Listen.

**Liste**
- [ ] Gruppiert, mit Zwischenüberschriften (auch „Keine Kategorie“). Im Auswahlmodus lässt sich pro Kategorie alles aus- oder abwählen.
- [ ] Zeile pro Lebensmittel:
  - Farbstreifen der zugehörigen Listen
  - Mengen nach Einheit summiert und getrennt nach erledigt/verschoben (✓- bzw. Uhr-Icon)
  - Name in Singular/Plural
  - Info-Zeile
  - Abhak-Button: ✓, bzw. + zum Zurückholen. Die Seite (links/rechts) richtet sich nach der Einstellung `leftHanded`.
- [ ] Sammelaktionen im Auswahlmodus: Einkaufslisten zuweisen („Aktualisieren“), Kategorie setzen, löschen, alle abhaken.
- [ ] Warnung bei Hintergrund-Synchronisierungsfehlern, mit Anzahl der Einträge in der Warteschlange.
- [ ] Beim Laden erscheinen Skeletons. Auto-Sync läuft im eingestellten Intervall und pausiert, solange der Tab nicht sichtbar ist.

**Zeilen-Dialog (Klick auf eine Zeile)**
- [ ] Kategorie wählen (oder neu anlegen); gilt für das Lebensmittel.
- [ ] Einkaufslisten setzen. Mit der Einstellung `shoppingUpdateFoodLists` werden sie auch am Lebensmittel gespeichert.
- [ ] Großbuttons:
  - „Später einkaufen“ bzw. „Jetzt einkaufen“ (Verschieben)
  - „Beim Einkauf ignorieren“
  - Lebensmittel bearbeiten (neuer Tab)
  - Alle löschen
- [ ] Einträge-Liste:
  - Menge, Einheit, Lebensmittel
  - Erledigt am
  - Rezept × Portionen, Mahlzeittyp und Datum
  - Ersteller und Zeitpunkt
  - Verschoben bis
  - Zugehörige Listen
- [ ] Pro Eintrag ohne Zutatenbezug: ÷2, −1, +1, ×2, Bearbeiten (Editor).
- [ ] Bei Zutateneinträgen: Link zum Rezept. Für jeden Eintrag: Löschen.
- [ ] „+“ legt einen weiteren Eintrag für dieses Lebensmittel an.

**Reiter „Rezepte“**
- [ ] Rezept wählen, dann „+“ öffnet den AddToShoppingDialog.
- [ ] Liste der Einkaufsrezepte: Portionen-Button (NumberScaler zum Ändern der Portionen; bei Wochenplan-Bezug öffnet er stattdessen den MealPlan-Editor), Name bzw. „Mahlzeittyp – Datum #id“, Löschen mit Bestätigung.

**Reiter Supermarkt**
- [ ] Eingebetteter SupermarketEditor, um die Kategorie-Reihenfolge zu bearbeiten.

**Export-Dialog**
- [ ] Formate Markdown-Liste, Markdown-Tabelle, CSV.
- [ ] Felder für CSV-Trennzeichen und Präfix.
- [ ] Vorschau, Kopieren, Download.

**Schlüsseldateien / wiederverwendbare Logik:**
- `stores/ShoppingStore.ts`:
  - Laden und Sync: `refreshFromAPI()`, `autoSync()`, `itemCheckSyncQueue`, `runSyncQueue()`
  - Struktur: `updateEntriesStructure()` / `getEntriesStructure()`, `entriesByGroup` bzw. `entriesByGroupMealPlan`
  - Einträge: `createObject(entry, undo)`, `deleteObject()`
  - Zustände: `setEntriesCheckedState()`, `delayEntries` (= `setEntriesDelayedState`), `setFoodIgnoredState()`
  - Rückgängig: `undoChange()`
  - Zuordnung: `updateCategories()`, `updateEntryShoppingLists()`
  - Sonstiges: `getAssociatedRecipes()`, `loadShoppingLists()`, `hasFailedItems()`
- `display/ShoppingListView.vue` (Prop `mealPlanId`; Funktionen `autoSyncLoop()`, `updateRecipeServings()`, `deleteListRecipe()`, `batch*()`).
- `display/ShoppingLineItem.vue`: Mengen-Zusammenfassung `amounts` und `infoRow`.
- `dialogs/ShoppingLineItemDialog.vue`.
- `inputs/ShoppingListEntryInput.vue`: `apiIngredientParserPostCreate`, Lebensmittelsuche über `apiFoodList`.
- Weitere: `inputs/ShoppingListSelectChip.vue`, `inputs/CategorySelectChip.vue`, `dialogs/ShoppingExportDialog.vue`, `display/ShoppingListsBar.vue`.
- Sichtbarkeitslogik: `isDelayed()`, `isEntryVisible()` u. a. in `utils/logic_utils`.
- Gruppierungsoptionen: Enum `ShoppingGroupingOptions` in `types/Shopping.ts`.

---

### 6. Rezept-Editor (`/edit/recipe/:id?`)

> ✅ Umgesetzt (`pages/redesign/RecipeEditPage.vue`, `RecipeImportPage.vue`, `components/redesign/editor/`): alle Punkte erreichbar, siehe Abweichungen oben.

**Seitenrahmen (ModelEditPage)**
- [ ] Buttons „Zurück“ und „Ansehen“ (nur bei bestehendem Rezept).
- [ ] Mobil: schwebender Speichern-Button mit Speed-Dial für Speichern, Speichern+Ansehen und Löschen. Die normale Aktionsleiste ist beim Rezept mobil ausgeblendet.
- [ ] Nach dem Anlegen wird auf die URL mit ID umgeleitet. Nach dem Löschen geht es zur Startseite.

**Basis (ModelEditorBase)**
- [ ] Titel und Untertitel, „(ungespeichert)“ wenn es Änderungen gibt.
- [ ] Buttons Löschen (mit Bestätigung oder über die erweiterte Löschseite), Anlegen bzw. Speichern.
- [ ] Strg+S speichert.
- [ ] Beim Verlassen mit ungespeicherten Änderungen erscheint ein Bestätigungsdialog.

**Reiter „Rezept“**
- [ ] Name, Beschreibung (max. 512 Zeichen, mit Zähler).
- [ ] Bild hochladen per Drag & Drop. Ein vorhandenes Bild wird angezeigt und kann gelöscht werden.
- [ ] Schlagwörter (mehrere, können neu angelegt werden).
- [ ] Wartezeit, Arbeitszeit (in 5er-Schritten).
- [ ] Portionen mit Skalier-Button: rechnet **alle Zutatenmengen** auf die neue Portionszahl um.
- [ ] Portionstext.
- [ ] Button „Schritte →“.

**Reiter „Schritte“**
- [ ] Alle Schritte teilen (an Zeilenumbrüchen), alle zusammenführen, KI-Sortierung (Anbieter wählen).
- [ ] Zwischen den Schritten: Schritt einfügen, mit dem nächsten zusammenführen, Reihenfolge-Dialog (Drag & Drop).
- [ ] Pro Schritt (`StepEditor`) bietet das Menü:
  - Name, Zeit, Datei oder Unterrezept nachträglich einblenden
  - Schalter „Zutaten anzeigen“ und „Als Überschrift“
  - Verschieben, Löschen
- [ ] Felder: Name, Zeit (min), Unterrezept (Rezeptauswahl), Datei (UserFile).
- [ ] Zutaten auf dem Desktop: Zeilen mit Ziehgriff, Menge, Einheit (kann neu angelegt werden), Lebensmittel (kann neu angelegt werden), Notiz bzw. Überschrift.
  - Darüber steht der Originaltext aus dem Import.
  - Menü pro Zeile: Überschrift, „Menge deaktivieren“, Verschieben, Löschen.
  - Drag & Drop funktioniert auch zwischen Schritten.
  - Tab im letzten Notizfeld legt eine neue Zutat an.
- [ ] Zutaten mobil: Liste mit Ziehgriff; Antippen öffnet ein Bottom-Sheet (Originaltext, Menge, Einheit, Lebensmittel, Notiz, Überschrift, Menge deaktivieren, Verschieben, Löschen, Speichern).
- [ ] Neue Zutat (mit Fokus) oder „Zutaten einfügen“: Textblock wird über den Parser zerlegt, leere Zutaten werden entfernt.
- [ ] Verschieben-Dialog: Erste, Hoch, Runter, Letzte, oder in Schritt N verschieben.
- [ ] Anleitung (Markdown-Editor mavon):
  - Fett, kursiv, Überschrift, Zitat, Listen, Link, Rückgängig/Wiederholen, Split-Ansicht, Vorschau
  - Button „Skalierbare Zahl“ fügt `{{ scale(100) }}` ein
  - Menü mit Zutaten-Vorlagen fügt `{{ ingredients[i] }}{# Name #}` ein
  - Mobil öffnet der Editor im Vollbild-Dialog
- [ ] Vorgaben: Neue Rezepte haben einen Schritt mit einer leeren Zutat (Standard-Einheit). `showIngredientsTable` kommt aus der Nutzereinstellung.

**Reiter „Eigenschaften“** (nur bei bestehendem Rezept)
- [ ] Hinzufügen, „Alle hinzufügen“, KI-Vorschlag.
- [ ] Menge pro Portion und Eigenschaftstyp, Löschen. Mobil als Liste mit Editor-Dialog.

**Reiter „Sonstiges“** (nur bei bestehendem Rezept)
- [ ] Durchmesser und Durchmesser-Einheit (für die Skalierung).
- [ ] Zutatenübersicht anzeigen.
- [ ] Quell-URL.
- [ ] Privat, und wenn privat: teilen mit Nutzern.
- [ ] Externe Datei anzeigen und löschen (mit Bestätigung).

**Weitere Zustände**
- [ ] Ist das Space-Rezeptlimit erreicht, erscheint statt des Formulars eine Warnung mit Link zu den Space-Einstellungen.

**Schlüsseldateien / wiederverwendbare Logik:**
- `composables/useModelEditorFunctions.ts`: `setupState(item, id, {newItemFunction, existingItemFunction, onBeforeSave, onAfterSave, itemDefaults})`, `saveObject()`, `deleteObject()`, `isUpdate()`, `editingObjName()`, `applyItemDefaults()`, `editingObjChanged`.
- `model_editors/RecipeEditor.vue`: `addStep()`, `scaleRecipe()`, `aiStepSort()` (`apiAiStepSortCreate`), `saveRecipeImage()` / `deleteImage()` über `useFileApi().updateRecipeImage()`, `deleteExternalFile()` (`apiRecipeDeleteExternalPartialUpdate`).
- `utils/step_utils.ts`: `splitAllSteps()`, `mergeAllSteps()`, `mergeStep()`, `splitStep()`.
- `inputs/StepEditor.vue`: `parseAndInsertIngredients()` (`apiIngredientParserPostCreate({ingredients})`), `insertAndFocusIngredient()`, `sortIngredients()`.
- `inputs/StepMarkdownEditor.vue`: `insertTextAtPosition()`, `templates`.
- Weitere: `dialogs/StepIngredientSorterDialog.vue` (`moveIngredient()`), `inputs/PropertiesEditor.vue`, `buttons/AiActionButton.vue`, `model_editors/ModelEditorBase.vue`, `pages/ModelEditPage.vue`.

---

### 7. Import

> ✅ Umgesetzt (`pages/redesign/RecipeEditPage.vue`, `RecipeImportPage.vue`, `components/redesign/editor/`): alle Punkte erreichbar, siehe Abweichungen oben.

**Schritt 1: Typ wählen**
- [ ] URL, KI (nur wenn im Space aktiv), App, Bookmarklet, JSON/HTML, URL-Liste.

**URL / KI / JSON-HTML**
- [ ] URL-Feld (Enter lädt). KI: Anbieter wählen (mit Link zur Anbieter-Verwaltung), Modus Datei (PDF/Bild) oder Text. JSON/HTML: Textfeld.
- [ ] Fehlerbehandlung: Bei 403 erscheint ein Hinweis mit Button zum Bookmarklet, sonst die Fehlermeldung.
- [ ] Existiert das Rezept schon (`recipeId`), wird direkt zur Rezeptansicht weitergeleitet.
- [ ] Duplikate (falls vorhanden): Liste mit Links.
- [ ] Bild: gewähltes Bild links, verfügbare Bilder zum Anklicken rechts.
- [ ] Schlagwörter:
  - Liste zum Ein- und Ausschalten (`importKeyword`)
  - Weiteres Schlagwort hinzufügen (kann neu angelegt werden)
  - Werkzeuge: KI-Sortierung, alle teilen, alle zusammenführen
- [ ] Schritte:
  - Automatische Zutatenzuordnung (Lebensmittelname im Anleitungstext), teilen, zusammenführen
  - Pro Schritt: Löschen, Teilen
  - Zutaten per Drag & Drop, auch zwischen Schritten
  - Pro Zutat: Bearbeiten (Originaltext, Menge, Einheit als Text, Lebensmittel als Text, Notiz), Löschen, Verschieben
  - Anleitung als Textfeld
  - Schritt hinzufügen
- [ ] Bestätigen: Bildvorschau, Name, Portionen, Portionstext, Beschreibung, Checkbox „Danach bearbeiten“, Button „Importieren“.
- [ ] Danach geht es zur Ansicht oder zum Editor.

**App-Import**
- [ ] Integration wählen (Karten mit Hilfe-Link).
- [ ] Dateien hochladen (mehrere), Option „Duplikate importieren“.
- [ ] Nur bei Mealie: Wochenpläne, Einkaufslisten und Nährwerte pro Portion.
- [ ] Import-Log mit Live-Aktualisierung, danach „Rezepte ansehen“ (Suche nach dem Import-Schlagwort).

**Bookmarklet**
- [ ] Erklärung und ziehbarer Link „In Tandoor importieren“. Ein Token (Scope `bookmarklet`) wird automatisch erzeugt.

**URL-Liste**
- [ ] Eine URL pro Zeile. Fortschrittsbalken und Liste der importierten Rezepte (Links).
- [ ] Bei Fehlern kehren die restlichen URLs ins Eingabefeld zurück. Bei 429 erscheint eine Rate-Limit-Meldung.

**Weitere Funktionen**
- [ ] Button „Zurücksetzen“ (lädt die Seite neu).
- [ ] Einstieg von außen über `?url=` oder `?text=` (Share-Target der PWA) und `?bookmarklet_import=<id>`.

**Schlüsseldateien / wiederverwendbare Logik:**
- `pages/RecipeImportPage.vue`:
  - Laden: `loadRecipeFromUrl({url|data|bookmarklet})` ruft `apiRecipeFromSourceCreate` auf; `loadRecipeFromAiImport()`
  - Speichern: `createRecipeFromImport()` (`apiRecipeCreate`, danach `updateRecipeImage(id, null, imageUrl)`)
  - Bearbeiten: `autoSortIngredients()`, `aiStepSort()`
  - App- und Listen-Import: `appImport()` und `recLoadImportLog()`, `doListImport()` / `importFromUrlList()`
  - Bookmarklet: `loadOrCreateBookmarkletToken()`
- `composables/useFileApi.ts`: `doAiImport()`, `doAppImport()`, `updateRecipeImage()`.
- Weitere: `utils/integration_utils` (`INTEGRATIONS`), `display/ImportLogViewer.vue`, `assets/bookmarklet_v3`.

---

### 8. Bücher

> ✅ Umgesetzt (`pages/redesign/`): alle Punkte erreichbar, siehe Abweichungen oben.

**Übersicht (`BooksPage`)**
- [ ] „+“-Button öffnet den Buch-Editor für ein neues Buch. Das daneben stehende Textfeld hat **keine Funktion**.
- [ ] Karten mit Name, Ersteller, Beschreibung und den Buttons „Bearbeiten“ (Editor-Dialog, auch Löschen) und „Ansehen“.

**Buch-Editor (`RecipeBookEditor`)**
- [ ] Reiter „Buch“: Name, Beschreibung, geteilt mit Nutzern, gespeicherte Suche als dynamischer Inhalt, Reihenfolge.
- [ ] Reiter „Rezepte“: Rezepte per Mehrfachauswahl hinzufügen; Tabelle der Einträge mit Entfernen-Button.

**Buchansicht (`BookViewPage`)**
- [ ] Titel; „Bücher“-Button (ab md); geteilt mit (Chips); Beschreibung.
- [ ] Aufklappbares Inhaltsverzeichnis; ein Klick springt zum Rezept.
- [ ] Seitenzahlen und Blätter-Pfeile. Desktop zeigt 2 Rezepte nebeneinander, mobil 1. Seitennummern stehen unter den Karten.
- [ ] Inhalt: manuelle Einträge plus Rezepte aus der gespeicherten Suche, ohne Duplikate.
- [ ] Rezeptkarte im Buch: Name, Bild, Beschreibung, Schlagwörter, alle Zutaten (mit Schritt-Überschriften, ohne Checkbox), Button „Öffnen“.

**Schlüsseldateien / wiederverwendbare Logik:**
- `pages/BooksPage.vue` (`apiRecipeBookList`).
- `pages/BookViewPage.vue`: `recLoadEntries()` (`apiRecipeBookEntryList`), `recLoadFilter()` (`apiRecipeList({filter})`).
- `display/BookEntryCard.vue`: `getRecipeIngredients(recipe, t, {showStepHeaders})` in `utils/model_utils`.
- `model_editors/RecipeBookEditor.vue`: `addRecipesToBook()`, `removeRecipeFromBook()`.

---

### 9. Vorrat (Pantry) und Inventarbuchung

> ✅ Umgesetzt (`pages/redesign/`): alle Punkte erreichbar, siehe Abweichungen oben.

**Vorrat (`/pantry`)**
- [ ] Kopfkarte mit Hilfetext und „+“-Button (Buchungsdialog „Hinzufügen“).
- [ ] Filter nach Lebensmittel und Lagerort.
- [ ] Tabelle (serverseitig geblättert):
  - Code (Barcode-Chip)
  - Lebensmittel mit Menge und Einheit
  - Ablaufdatum (rot, wenn abgelaufen; sonst grün)
  - Lagerort (Schneeflocke bei Gefrierfach) und Unterort
- [ ] Aktionen pro Eintrag: Verlauf (Log-Dialog), Entnehmen, Umlagern.

**Buchungsdialog (`PantryBookingDialog`)**
- [ ] Hinzufügen: Lebensmittel (kann neu angelegt werden), Lagerort (kann neu angelegt werden), Menge, Einheit mit Schnellauswahl-Chips häufiger Einheiten, Ablaufdatum, Unterort, Code.
- [ ] Ablaufdatum über den Gefrier-Assistenten: Lebensmittelkategorie wählen, daraus ergibt sich „heute + X Monate“.
- [ ] Entnehmen: Eintrag wählen, Menge.
- [ ] Umlagern: Eintrag wählen, neuer Lagerort und Unterort.
- [ ] Bestätigung: Zusammenfassung mit großem Code und Ablaufdatum. Ausgewählte Felder lassen sich für die nächste Buchung übernehmen („Kopieren“). Schließen.

**Inventarbuchung (`/inventory/booking`, erreichbar über die Datenbank-Seite)**
- [ ] Formular mit Modus Hinzufügen / Entnehmen / Umlagern; die Felder entsprechen dem Buchungsdialog. Der gewählte Eintrag erscheint als Karte mit Verlauf-Button. Buttons Zurücksetzen und Speichern.
- [ ] Bestandstabelle daneben mit den Aktionen Verlauf, Entnehmen und Umlagern (befüllt das Formular).
- [ ] Buchungsprotokoll-Tabelle unten (aktualisiert sich nach jeder Buchung).
- [ ] Bestätigungsdialog nach dem Speichern: Code groß, Ablaufdatum, Schnellaktionen „Gleicher Lagerort“ / „Gleiches Lebensmittel“ (Formular teilweise zurücksetzen), „Neue Buchung“, „Vorrat“, „Schließen“.
- [ ] Button zur Vorratsseite.

**Schlüsseldateien / wiederverwendbare Logik:**
- `pages/PantryPage.vue`: `loadItems()` ruft `apiInventoryEntryList({foodId, inventoryLocationId, page, pageSize})` auf.
- `dialogs/PantryBookingDialog.vue`: Props `bookingMode`, `foodId`, `inventoryEntryId`.
- `pages/InventoryBookingPage.vue`: `save()`, `resetForm(keepLocation, keepFood)`, `inventoryEntrySelected()`.
- Weitere: `dialogs/FreezerExpiryDialog.vue`, `dialogs/InventoryEntryLogDialog.vue`, `tables/InventoryEntryLogTable.vue`.
- `display/InventoryEntryTable.vue` hat **kein Template** (toter Code).

---

### 10. Einstellungen (`/settings`, Untermenü links)

> ✅ Umgesetzt (`pages/redesign/`): alle Punkte erreichbar, siehe Abweichungen oben.

**Unterseiten**
- [ ] Profil:
  - Dankeshinweis
  - Vor- und Nachname, Speichern
  - Geräteeinstellung „Wochenplan auf Startseite“
  - Geräteeinstellungen zurücksetzen; Hilfehinweise zurücksetzen
  - Nachrichten-Dialog (Meldungsverlauf)
- [ ] Konto: Benutzername (gesperrt), E-Mails (primär/verifiziert, hinzufügen), Passwort ändern, Sitzungen verwalten, externe Anbieter.
- [ ] Darstellung: siehe unten.
- [ ] Einkaufsliste:
  - Auto-Sync-Intervall
  - Wochenplan automatisch hinzufügen; vorrätige ausschließen; verwandte einschließen
  - Vorrätige hinzufügen
  - Standard-Verschiebung
  - Auf Supermarkt filtern
  - Tage für „kürzlich“
  - CSV-Trennzeichen und Präfix
  - Lebensmittel-Listen aktualisieren
- [ ] Wochenplan: Standard-Mahlzeittyp (Haushalt), dazu die Geräte-Einstellungen (Zeitraum, Anzahl, Wochenstart, Kalenderwochen).
- [ ] Suche: Suchmethode, Unscharf (Fuzzy), Akzente ignorieren, Teilwort, Beginnt mit, Volltext, Trigramm-Schwelle, Vorgaben.
- [ ] Space-Einstellungen (`SpaceEditor`):
  - Name, Nachricht
  - Bild und Logos in mehreren Größen, eigenes CSS
  - Navigationsfarbe
  - KI: aktiv, Standardanbieter, Guthaben
  - Limits (Info)
- [ ] Open-Data-Import: Version bzw. Sprache, metrisch, Bestehendes aktualisieren, Datentypen auswählen, Ergebnis-Tabelle.
- [ ] Export: Typ, alle Rezepte, Auswahl oder gespeicherte Suche, Log, Download.
- [ ] Plugin-Einträge.
- [ ] API: Tokens verwalten, Links zu API-Browser und Doku.
- [ ] System: Django-Seite, öffnet im neuen Tab.

**Darstellung (`CosmeticSettings`)**
- [ ] Sprachauswahl (`LanguageSelect`).
- [ ] Navigationsfarbe (Farbwähler, Hex, 5 Vorlagen).
- [ ] Theme. Original: Auswahl „Tandoor“ / „Tandoor Dark“ (`userSettings.theme`). Lokal im Redesign schon ersetzt durch `ThemeModeSegment` (System/Hell/Dunkel pro Gerät, `deviceSettings.theme_mode`).
- [ ] Logo anzeigen; fixierte Navigation.
- [ ] Button „Speichern“.
- [ ] Bereich „Präferenzen“: Standard-Einheit (Text), Nachkommastellen (0–4), Brüche verwenden, Kommentare/Kochprotokoll anzeigen, Linkshänder, Schritt-Zutaten standardmäßig anzeigen.
- [ ] Ein zweiter Button „Speichern“. Gespeichert wird manuell über `useUserPreferenceStore().updateUserSettings()`, nicht automatisch.

**Schlüsseldateien / wiederverwendbare Logik:**
- `pages/SettingsPage.vue`, `components/settings/*.vue`.
- `stores/UserPreferenceStore.ts`:
  - Zustand: `userSettings` (Server-Daten, in localStorage gespiegelt), `deviceSettings` (nur localStorage)
  - Funktionen: `updateUserSettings()`, `resetDeviceSettings()`, `getDefaultDeviceSettings()`, `updateTheme()`, `switchSpace()`
  - Sonstiges: `defaultUnitObj`, `isPrintMode`

---

### 11. Login und Konto (`/account/*`)

> ✅ Umgesetzt (`pages/redesign/account/`, `pages/redesign/Database*Page.vue`, `components/redesign/database/`): alle Punkte erreichbar, siehe Abweichungen oben.

- [ ] Anmeldung:
  - Benutzername und Passwort (Enter meldet an), Fehlermeldungen pro Feld und allgemein
  - Social-Login-Buttons pro Anbieter (allauth-Redirect per POST-Formular mit CSRF)
  - Mit `socialaccountOnly` nur Social-Login
  - Registrieren-Button (wenn `enableSignup`)
  - „Passwort vergessen“
  - Links zu Datenschutz, AGB, Impressum (wenn konfiguriert)
- [ ] Registrierung: E-Mail, Benutzername (wird aus der E-Mail vorgeschlagen, solange er nicht manuell geändert wurde), Checkbox zur Datenschutz-/AGB-Zustimmung (falls konfiguriert). Danach der Hinweis „Bitte E-Mail bestätigen“. Es gibt kein Passwortfeld (`password: ''`), das Passwort wird über die E-Mail gesetzt.
- [ ] Passwort zurücksetzen: mit E-Mail einen Link anfordern; mit `key` neues Passwort zweimal eingeben.
- [ ] E-Mail bestätigen: läuft automatisch mit Wartespinner. Bei Fehler oder ungültigem Token: Erklärung plus Buttons „Passwort zurücksetzen“ und „Login“.
- [ ] Social-Signup-Fehlerseite mit Zurück zum Login.
- [ ] Nach dem Verlassen von `/account/*` wird die App neu initialisiert.

**Schlüsseldateien / wiederverwendbare Logik:**
- `pages/account/*.vue` mit dem Client `authapi` (allauth): `allauthClientV1AuthLoginPost`, `allauthClientV1AuthSignupPost`, `allauthClientV1ConfigGet`, Passwort-Reset und E-Mail-Verify.
- Konfiguration aus `useUserPreferenceStore().serverSettings`: `enableSignup`, `socialaccountOnly`, `privacyUrl`, `termsUrl`, `imprintUrl`.

---

### 12. Datenbank

> ✅ Umgesetzt (`pages/redesign/account/`, `pages/redesign/Database*Page.vue`, `components/redesign/database/`): alle Punkte erreichbar, siehe Abweichungen oben.

**Übersicht (`/database`)**
- [ ] Karten (verlinkt auf `/list/<Model>`), gruppiert:
  - Grundlagen: Lebensmittel, Einheit, Schlagwort, Eigenschaftstyp
  - Planung & Einkauf: Supermarkt, Einkaufsliste, Supermarktkategorie, Mahlzeittyp
  - Inventar: Vorrat, Inventarbuchung, Lagerort
  - Space: Space, UserSpace, Haushalt, Einladungslinks
  - KI (nur wenn aktiv): KI-Anbieter, KI-Log
  - Plugin-Bereiche
  - Sonstiges: Einheitenumrechnung, Automatisierung, Dateien, gespeicherte Suchen, Kochprotokoll, Ansichtsprotokoll, Zutaten-Editor
  - Extern: Sync, Sync-Log, Speicher, Rezept-Import, Connector-Konfiguration

**Listen (`ModelListPage`)**
- [ ] Zurück; Kopfkarte mit Icon, Titel und Beschreibung; „+“ für neuen Eintrag (Dialog, bleibt nach dem Anlegen offen).
- [ ] Sonderfälle je Modell:
  - Rezept-Import: „Alle importieren“
  - KI-Log: Guthaben-Anzeige mit Balken
  - UserSpace: Button „Einladungen“
  - KI-Anbieter: Chip global/Space
  - Space: „Aktiv“ bzw. „Auswählen“ (Space-Wechsel)
- [ ] Suche (Debounce, URL-State). Serverseitige Tabelle mit 10/25/50 Einträgen pro Seite und modellspezifischen Spalten.
- [ ] Mehrfachauswahl, Sammelmenü:
  - Sammelbearbeitung (nur Lebensmittel und UserSpace)
  - Zusammenführen (bei mergebaren Modellen)
  - Alle löschen
- [ ] Zeilenmenü:
  - Bearbeiten
  - Zusammenführen
  - Zutaten-Editor (nur Lebensmittel und Einheit)
  - Sync: Importieren
  - Rezept-Import: Importieren
  - Space verlassen (nur fremde Spaces)
- [ ] Erweiterte Löschseite (`/delete/:model/:id`) für Modelle mit `isAdvancedDelete`: zeigt blockierende und betroffene Objekte, mit Aktualisieren.

**Bearbeiten (`ModelEditPage`)**
- [ ] Zurück. Der Editor wird generisch aus der Modelldefinition geladen; Löschen führt zurück (`router.go(-1)`).

**Beispiel: Lebensmittel-Editor**
- [ ] Reiter „Lebensmittel“: Name, Plural, Beschreibung, Supermarktkategorie (kann neu angelegt werden), Standard-Einkaufslisten.
- [ ] Reiter „Eigenschaften“:
  - FDC-ID: Suche in einem Dialog, Daten neu laden, Link zur USDA-Seite
  - Bezugsmenge und Bezugseinheit
  - Eigenschaften-Editor
- [ ] Reiter „Umrechnung“: Einheitenumrechnungen hinzufügen, bearbeiten (Menge und Einheit ↔ Menge und Einheit) und löschen. Mobil per Dialog.
- [ ] Reiter „Hierarchie“: übergeordnetes Lebensmittel bzw. Verschieben (`HierarchyEditor`), Geschwister bzw. Kinder als Ersatz, vererbte Felder, an Kinder vererbte Felder.
- [ ] Reiter „Sonstiges“: verknüpftes Rezept, Website, vorrätig, beim Einkauf ignorieren, Ersatz-Lebensmittel, Open-Data-Slug (nur lesend).
- [ ] Die Reiter 2–5 gibt es erst nach dem ersten Speichern.

**Schlüsseldateien / wiederverwendbare Logik:**
- `pages/DatabasePage.vue`, `display/DatabaseModelCol.vue`, `display/DatabaseLinkCol.vue`.
- `pages/ModelListPage.vue`: `loadItems()`, `importAllRecipes()`, `importRecipe()`, `leaveSpace()`.
- `types/Models.ts`:
  - `getGenericModelFromString()`, `GenericModel.getTableHeaders()`
  - Modell-Flags: `disableCreate`, `disableUpdate`, `disableDelete`, `disableSearch`, `isMerge`, `isAdvancedDelete`, `editorComponent`, `tableColumns`
- Dialoge: `dialogs/ModelEditDialog.vue`, `dialogs/ModelMergeDialog.vue`, `dialogs/BatchDeleteDialog.vue`, `dialogs/BatchEditFoodDialog.vue`, `dialogs/BatchEditUserSpaceDialog.vue`, `dialogs/SyncDialog.vue`.
- `pages/ModelDeletePage.vue`.
- Lebensmittel-Editor: `model_editors/FoodEditor.vue` (`saveObjectConversions()`, `updateFoodFdcData()`, `deleteUnitConversion()`), `dialogs/FdcSearchDialog.vue`, `inputs/HierarchyEditor.vue`.
- Verlinkt, aber nicht analysiert: `pages/IngredientEditorPage.vue`, `pages/PropertyEditorPage.vue`.

---

### Auffälligkeiten, die beim Neubau nicht übernommen werden sollten

- **Wochenplan mobil:** Auto-Planer und iCal sind nur in der Desktop-Seitenleiste erreichbar.
- **Einkaufslisten-Eingabe:** Im klassischen Modus (ohne Autocomplete) wird der Text nicht geparst. Ursache: `addIngredient()` wird ohne Argumente aufgerufen.
- **Eigenschaften:** Die Bedingung für den Umschalter lautet `hasRecipeProperties && hasRecipeProperties` (doppelt, Tippfehler).
- **Globale Suche:** Pfeil runter erlaubt einen Index gleich der Trefferanzahl, also eins zu viel.
- **Bücher:** Das Textfeld auf der Übersicht hat keine Funktion.
- **Timer:** Kein Alarm am Ende, und das Intervall wird nie aufgeräumt.
- **Ganze Seite neu geladen:** `ModelEditPage` und der Import-Reset machen ein `location.reload()`.
- **Toter Code:** `InventoryEntryTable.vue` hat kein Template.
- **Unterschiedliche Faktor-Formeln:**
  - RecipeView: `servings / max(recipe.servings, 1)`
  - AddToShoppingDialog: `servings / recipe.servings` (ohne max)
