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
| 2 | Shell: Bottom-Nav mobil, Header Desktop | ⏳ |
| 3 | Rezeptansicht mobil + Desktop | ⏳ |
| 4 | Kochmodus (neue Route) | ⏳ |
| 5 | Start + Suche | ⏳ |
| 6 | Einkaufsliste | ⏳ |
| 7 | Wochenplan | ⏳ |
| 8 | Rezept-Editor + Import | ⏳ |
| 9 | Bücher, Vorrat, Einstellungen | ⏳ |
| 10 | Login, Datenbank-Listen und Editoren | ⏳ |
| 11 | Feinschliff (Zustände, a11y, Druck, Lighthouse) | ⏳ |

## Abweichungen vom Design / Plan

- `VBtn` bekommt global **kein** `height: 44` (Vorlage `tandoor-theme.ts`): sonst würden alle `size="small"`-Buttons in noch alten Seiten 44 px hoch. Die neuen Komponenten setzen Touch-Ziele selbst.
- Theme-Segment hat 44 px hohe Buttons statt 40 px (Touch-Ziel).
- Die Auswahl „Tandoor / Tandoor Dark“ in den Darstellungs-Einstellungen ist durch das Segment System/Hell/Dunkel ersetzt. Das alte Benutzerfeld `theme` bleibt in der Datenbank und dient als Fallback.

## Offene Fragen

_(noch keine)_

## Entwicklung

- Node 24, Paketmanager **yarn 1** (wie Upstream-CI): `cd vue3 && yarn install --frozen-lockfile && yarn build`. Das `package-lock.json` von Upstream ist nicht synchron, `npm ci` schlägt deshalb fehl.
- `npx vue-tsc --noEmit -p tsconfig.app.json`: Upstream hat bereits 577 Typfehler (Stand `846bcd6`), Maßstab ist „keine neuen“.
- Lokale Testinstanz ohne Docker: Python-venv im Repo-Root, SQLite, `DEBUG=1`, `python manage.py runserver`. Das gebaute Frontend liegt in `cookbook/static/vue3/` und wird von django-vite im Produktionsmodus geladen (nach jedem Build Server neu starten, das Manifest wird beim Start gelesen).
- Referenzbilder: `docs/redesign/screenshots/` (nicht im Git, zu groß), klickbare Prototypen: `docs/redesign/designs/index.html`.

## Bestandsaufnahme (Funktionen der alten Seiten)

_(folgt)_
