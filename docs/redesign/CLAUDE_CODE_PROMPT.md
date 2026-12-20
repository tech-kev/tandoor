# Prompt für Claude Code

Lege den entpackten Ordner `tandoor-redesign/` neben das Arbeitsverzeichnis (z. B. `~/dev/tandoor-redesign/`), starte Claude Code in `~/dev/` und füge den Text unten ein. Voraussetzungen: `gh` ist angemeldet (`gh auth status`), Node 24 (das Frontend nutzt `@tsconfig/node24`) und Git sind installiert.

---

Du baust die Weboberfläche von Tandoor Recipes nach einem fertigen Redesign um. Alle Vorgaben liegen in `./tandoor-redesign/`:

- `IMPLEMENTATION_PLAN.md`: Leitplanken, Mapping Screen → Tandoor-Dateien, Reihenfolge, Akzeptanzkriterien. **Das ist die verbindliche Spezifikation, lies sie zuerst komplett.**
- `designs/*.html`: klickbare Prototypen jedes Screens (öffnen im Browser, `?dark=1` / `?dark=0` für das Theme), Übersicht in `designs/index.html`.
- `screenshots/*-light.png` / `*-dark.png`: Referenzbilder, mobil 390 px und Desktop 1440 px.
- `source/*.dc.html`: Quelltext der Prototypen (Markup + Logik) – nimm Abstände, Größen, Radien und Texte von dort.
- `design-tokens.json`, `tandoor-redesign.css`, `tandoor-theme.ts`: Farben (hell/dunkel), Typo, Abstände, fertiges Vuetify-Theme.

## Schritt 1 – Fork und Branch

```bash
gh repo fork TandoorRecipes/recipes --fork-name tandoor --clone
cd tandoor
git remote -v            # origin = tech-kev/tandoor, upstream = TandoorRecipes/recipes
git checkout -b ui-redesign   # basiert auf develop (Standardbranch von Tandoor)
```

Falls `tech-kev/tandoor` schon existiert, nicht neu forken: `gh repo clone tech-kev/tandoor` und `git remote add upstream https://github.com/TandoorRecipes/recipes.git`.

Lege `REDESIGN.md` im Repo-Root an (Kurzfassung von Ziel, Leitplanken und Fortschritt) und kopiere `tandoor-redesign/` nach `docs/redesign/` (ohne `screenshots/`, wenn das Repo dadurch über 10 MB wächst; dann Screenshots nur lokal referenzieren).

## Schritt 2 – Bestandsaufnahme (nichts ändern)

Lies `vue3/src/apps/tandoor/main.ts` (Routen), `apps/tandoor/Tandoor.vue`, `vuetify.ts`, `stores/UserPreferenceStore.ts` und die im Plan genannten Dateien des jeweils nächsten Screens. Notiere in `REDESIGN.md` pro Screen, welche Funktionen die alte Seite hat (Checkliste), damit beim Umbau keine verloren geht.

## Schritt 3 – Umsetzung in der Reihenfolge aus dem Plan

Für jeden Schritt:

1. Design öffnen (`designs/<Screen>.html`, hell und dunkel) und mit dem bestehenden Code abgleichen.
2. Umsetzen nach den Leitplanken: nur Frontend (`vue3/`), neue Komponenten unter `components/redesign/` bzw. `pages/redesign/`, Farben nur über Theme/CSS-Variablen, Texte über i18n (`en.json` + `de.json`), Logik und API-Aufrufe der alten Komponenten wiederverwenden.
3. Prüfen:
   ```bash
   cd vue3 && npm ci && npm run build
   ```
   Dazu, falls vorhanden, Typecheck und Tests (`npx vue-tsc --noEmit`, Python-Tests nur, wenn du doch etwas außerhalb von `vue3/` angefasst hast – was du nicht sollst).
4. Visuell prüfen mit Playwright: Dev-Server gegen eine lokale Tandoor-Instanz (Docker: Compose-Beispiele unter `docs/install/docker/`, offizielles Image mit Postgres, Testdaten über die Open-Data-Importfunktion oder ein paar angelegte Rezepte). Screenshots bei 390×844 und 1440×900, hell und dunkel, neben die Referenz in `docs/redesign/screenshots/` legen und Abweichungen beheben.
5. Funktions-Checkliste aus Schritt 2 abhaken.
6. Commit pro Screen, Nachricht im Stil `redesign(recipe): neue Rezeptansicht mobil + desktop`. Push auf `origin ui-redesign`.

## Regeln

- Keine Änderungen unter `cookbook/`, keine Django-Migrationen, keine API-Änderungen. Wenn etwas ohne Backend-Änderung nicht geht: stoppen, in `REDESIGN.md` unter „Offene Fragen“ notieren und mit dem nächsten Screen weitermachen.
- Bestehende Dateien möglichst nur umverdrahten (Route/Import tauschen). Alte Komponenten nicht löschen, solange sie noch woanders verwendet werden.
- Darkmode genau wie im Plan: `deviceSettings.theme_mode` = system | light | dark, Default system, Kochmodus immer dunkel, Druckmodus immer hell.
- Barrierefreiheit: echte Buttons/Links, `aria-label` an Icon-Buttons, Touch-Ziele ≥ 44 px, Kontrast ≥ 4.5:1, `prefers-reduced-motion` respektieren.
- Keine Secrets committen. `.env`, Datenbank-Dumps und Medien bleiben aus Git.
- Nicht in `develop` pushen und keinen PR an Upstream erstellen.
- Wenn ein Schritt größer wird als gedacht: lieber in mehrere Commits teilen als Funktionen weglassen.

## Abschluss

Wenn alle Screens fertig sind: `REDESIGN.md` mit Status, offenen Punkten und einer Anleitung „Upstream-Updates mergen“ (`git fetch upstream && git merge upstream/develop` → typische Konfliktstellen: `Tandoor.vue`, `main.ts`, `vuetify.ts`, `locales/*.json`) aktualisieren, einen Docker-Build testen (`docker build -t tandoor-redesign .` im Repo-Root) und mir eine Zusammenfassung geben: was umgesetzt ist, was abweicht und warum, was offen ist.
