# Tandoor Redesign – Umsetzungsplan

Basis: `TandoorRecipes/recipes`, Branch `develop` @ `846bcd6` (19.12.2026), Frontend `vue3/` (Vue 3.5, Vuetify 3.13, Pinia, vue-router, vue-i18n, Vite).
Fork: `tech-kev/tandoor`, Arbeitsbranch `ui-redesign`.

## Leitplanken

1. **Nur Frontend.** Kein Eingriff in `cookbook/` (Django), keine Migrationen, keine API-Änderungen. Alles, was die Designs zeigen, liefert die bestehende API (`vue3/src/openapi`).
2. **Merge-freundlich.** Vue 3 + Vuetify bleiben. Neue Komponenten kommen nach `vue3/src/components/redesign/` und `vue3/src/pages/redesign/`. In bestehenden Dateien wird nur umverdrahtet (Route, Import), statt sie großflächig umzuschreiben. So bleiben Upstream-Merges machbar.
3. **Gleiche Funktion, neue Oberfläche.** Keine Funktion von Tandoor geht verloren. Was im Design fehlt (z. B. KI-Import-Provider, Dateirezepte, Kommentare/Cook-Log, Druckansicht), bleibt erreichbar, z. B. über das „Mehr“-Menü (`RecipeContextMenu`).
4. **Theme über Tokens.** Farben nur über die CSS-Variablen aus `tandoor-redesign.css` bzw. die Vuetify-Theme-Farben aus `tandoor-theme.ts`. Keine hartcodierten Hex-Werte in Komponenten (Ausnahmen: Foto-Platzhalter-Töne, Kochmodus).
5. **i18n.** Alle neuen Texte über `$t()`, Schlüssel in `vue3/src/locales/en.json` und `de.json`. Die Designs sind auf Deutsch, also `de` als Referenz.
6. **Mobile zuerst.** Breakpoint-Wechsel wie bisher über Vuetifys `useDisplay()` (`lgAndUp` = Desktop-Layout).
7. **Druckansicht** (`isPrintMode`) bleibt funktionsfähig: Neue Rezeptansicht mit `d-print-*` Klassen oder eigener Print-Variante.

## Darkmode: System + manuell

- Neues Geräte-Setting `deviceSettings.theme_mode: 'system' | 'light' | 'dark'` (Default `'system'`). `deviceSettings` liegt schon per `useStorage` im localStorage (`stores/UserPreferenceStore.ts`). Gespeichert wird pro Gerät, was gewollt ist: Handy kann dunkel, Desktop hell sein.
- `updateTheme()` erweitern: `system` → `matchMedia('(prefers-color-scheme: dark)')` inklusive `change`-Listener; `light`/`dark` erzwingen. Das bestehende Benutzerfeld `userSettings.theme` (`TANDOOR` / `TANDOOR_DARK`) gilt nur noch als Fallback, wenn `theme_mode` fehlt. Damit ist keine Backend-Änderung nötig.
- `isPrintMode` erzwingt weiterhin `light`.
- UI: Segment „System / Hell / Dunkel“ in den Einstellungen unter Darstellung (`components/settings/CosmeticSettings.vue` bzw. neue Settings-Liste).
- Theme-Namen bleiben `light` und `dark` (siehe `tandoor-theme.ts`).

## Screens → Tandoor-Dateien

| # | Design (designs/*.html) | Route | Bestehende Dateien | Umsetzung |
|---|---|---|---|---|
| 0 | Shell: Tab-Bar, Header | – | `apps/tandoor/Tandoor.vue`, `vuetify.ts`, `stores/UserPreferenceStore.ts` | Neues Theme, Font, Bottom-Navigation (Rezepte, Suche, Plan, Einkauf; Badge offene Einkäufe), Desktop-Header mit Nav und Suche (`GlobalSearchDialog` per ⌘K) statt Drawer-Optik; Drawer-Inhalte (Datenbank, Bücher, Vorrat, Einstellungen, Admin) ins Avatar-Menü bzw. „Mehr“ |
| 1 | Main | `/` | `pages/StartPage.vue`, `HorizontalMealPlanWindow.vue`, `HorizontalRecipeWindow.vue` | Begrüßung, Suchfeld (öffnet Suche), „Heute im Plan“-Karte, „Zuletzt angesehen“ (bestehende Recent-Logik), Stöbern-Kacheln (Filter-Presets: `makenow`, Zeit < 30, Bücher, Favoriten/Rating) |
| 2 | Recipe | `/recipe/:id` | `components/display/RecipeView.vue`, `StepView.vue`, `StepsOverview.vue`, `IngredientsTable*.vue`, `Instructions.vue`, `PropertyView.vue`, `RecipeActivity.vue`, `RecipeScalingDialog.vue`, `RecipeContextMenu.vue` | Neue `components/redesign/RecipeDetail.vue`. Mobil: Hero-Bild, Meta, Zeiten, Portionen-Stepper inline (`ingredientFactor` wie bisher), Tabs Zutaten/Schritte/Nährwerte, Zutaten gesammelt und nach Schritt gruppiert, abhakbar, „vorrätig“ aus `food.foodOnhand`, Button „Fehlende auf Einkaufsliste“ (bestehende Add-to-Shopping-Logik aus `RecipeContextMenu`/Dialog), sticky Bottom-Bar (Plan + Kochmodus). Desktop: Hero zweispaltig, Zutaten-Sidebar sticky, Schritte rechts. Kommentare/Cook-Log (`RecipeActivity`) unten weiterhin |
| 3 | CookMode | **neu** `/recipe/:id/cook` | – (`Timer.vue`, `useWakeLock` aus RecipeView) | Neue `pages/redesign/CookModePage.vue`: Vollbild, immer dunkel, Schritt für Schritt (Swipe + Buttons), Zutaten des Schritts skaliert (`?servings=` übernehmen), Timer je `step.time`, Wake-Lock, am Ende Bewertung und „Als gekocht speichern“ (CookLog-API `apiCookLogCreate`) |
| 4 | Search | `/advanced-search` | `pages/SearchPage.vue`, `GlobalSearchDialog.vue` | Suchfeld, Filter-Chips (makenow, Zeit, Stichwort vegetarisch, Rating ≥ 4.5, `cookedon` älter als 30 Tage), letzte Suchen (localStorage), Ergebnisliste. Erweiterte Filter (CustomFilter) in Bottom-Sheet |
| 5 | MealPlan / MealPlanDesktop | `/mealplan` | `pages/MealPlanPage.vue`, `components/display/MealPlanView.vue`, `MealPlanEditor.vue` | Mobil: Wochenleiste + Tag mit Slots je `MealType`; Desktop: 7-Spalten-Raster + Einkaufs-Sidebar. Kalender-Monatsansicht (`vue-simple-calendar`) optional als Umschalter behalten. Bearbeiten über bestehenden `MealPlanEditor` im Dialog/Bottom-Sheet |
| 6 | Shopping | `/shopping` | `pages/ShoppingListPage.vue`, `components/display/ShoppingListView.vue`, `ShoppingLineItem.vue`, `ShoppingListEntryInput.vue`, `ShoppingListsBar.vue`, `stores/ShoppingStore.ts` | Logik (Store, Sync, Offline-Queue) unverändert lassen, nur Darstellung: Fortschritt, Supermarkt-Chips, Schnelleingabe, Kategorien-Gruppen, erledigte einklappbar, Rezeptquelle als Chip |
| 7 | RecipeEdit / RecipeEditDesktop | `/edit/Recipe/:id` | `components/model_editors/RecipeEditor.vue`, `components/inputs/StepEditor.vue`, `StepMarkdownEditor.vue`, `ModelEditorBase.vue` | Karten-Layout, Schritte einklappbar, Zutaten-Schnelleingabe über `apiIngredientParserPostCreate` (Menge/Einheit/Lebensmittel/Notiz als Chips anzeigen, Enter übernimmt), Drag & Drop wie bisher (`vue-draggable-plus`), Speichern-Leiste sticky |
| 8 | Import | `/recipe/import` | `pages/RecipeImportPage.vue` | Großes URL-Feld + Zwischenablage, Lade-Skeleton, Vorschau-Karte (Titel, Bild, Zutaten-/Schrittzahl, Stichwortvorschläge), „Importieren“ / „Erst bearbeiten“. Alle anderen Importwege (KI/Bild, Datei/App, Bookmarklet, Bulk) als Karten darunter, bestehende Logik wiederverwenden |
| 9 | Books / BookView | `/books`, `/book/:bookId` | `pages/BooksPage.vue`, `pages/BookViewPage.vue`, `BookEntryCard.vue` | Cover-Raster mit Farbe je Buch (aus ID abgeleitet oder erstes Rezeptbild), Filter Meine/Geteilt, Buchansicht mit Sortier-Segment |
| 10 | Pantry | `/pantry` | `pages/PantryPage.vue`, `InventoryBookingPage.vue`, `InventoryEntryTable.vue` | Lagerort-Segment, Ablauf-Badges, vorrätig-Schalter (`food.foodOnhand`), Hinweis-Karte „läuft bald ab“ → Suche mit diesen Lebensmitteln, „Einbuchen“ → bestehende Booking-Seite |
| 11 | Settings | `/settings/*` | `pages/SettingsPage.vue`, `components/settings/*` | Mobil: gruppierte Liste, jede Zeile öffnet die bestehende Settings-Unterseite. Desktop: Liste links, Inhalt rechts. Darstellung inklusive Theme-Segment |
| 12 | Login | `/account/login` (+ signup, reset) | `pages/account/*.vue` | Neues Layout, SSO-Buttons aus vorhandener allauth-Provider-Liste, keine Logikänderung |
| 13 | Database / FoodDetail / DatabaseDesktop | `/database`, `/list/:model`, `/edit/:model/:id` | `pages/DatabasePage.vue`, `ModelListPage.vue`, `ModelEditPage.vue`, `components/model_editors/*`, `ModelEditorBase.vue` | Ein generisches Muster: Modell-Chips/Sidebar, Suche, Liste/Tabelle mit Mehrfachauswahl + Bulk (Zusammenführen etc. aus bestehenden Funktionen), Detail-Panel (Desktop) bzw. Detailseite (mobil). Editoren nur neu einkleiden (Karten, Abschnitte, Gefahrenzone) |

## Reihenfolge (je Schritt ein Commit, `vite build` muss grün sein)

1. Setup: Font (`@fontsource/plus-jakarta-sans`), `tandoor-theme.ts`, `tandoor-redesign.css`, Vuetify-Defaults, Darkmode-Logik.
2. Shell (`Tandoor.vue`): Bottom-Nav mobil, Header Desktop.
3. Rezeptansicht mobil + Desktop.
4. Kochmodus (neue Route).
5. Start + Suche.
6. Einkaufsliste.
7. Wochenplan.
8. Rezept-Editor + Import.
9. Bücher, Vorrat, Einstellungen.
10. Login, Datenbank-Listen und Editoren.
11. Feinschliff: Leer-/Lade-/Fehlerzustände, a11y (44 px Targets, Kontrast, Fokus), Druckansicht, Lighthouse mobil.

## Akzeptanzkriterien je Screen

- Sieht im Browser bei 390 px und 1440 px aus wie `designs/<Screen>.html` (hell + dunkel). Abweichungen nur dort, wo echte Daten es erfordern.
- Alle bisherigen Funktionen der Seite sind erreichbar.
- Keine neuen Konsolenfehler, `npm run build` (in `vue3/`) ohne Fehler, `vue-tsc` ohne neue Typfehler.
- Theme-Wechsel System/Hell/Dunkel wirkt sofort ohne Reload.
- Keine Änderung unter `cookbook/` und keine neue Migration.

## Lizenz

Tandoor steht unter AGPL-3.0 mit „Commons Clause“ (kein Verkauf). Der Fork behält `LICENSE.md` unverändert; der Quellcode des Forks bleibt öffentlich, wenn die Instanz für andere erreichbar ist (AGPL).
