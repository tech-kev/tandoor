# Tandoor Redesign

Neues UI-Konzept für Tandoor Recipes (mobil zuerst, Desktop, hell + dunkel).

| Inhalt | Zweck |
|---|---|
| `designs/index.html` | Übersicht aller Screens – im Browser öffnen, alles läuft offline |
| `designs/<Screen>.html` | klickbarer Prototyp, `?dark=1` / `?dark=0`, ohne Parameter folgt er dem System |
| `screenshots/` | Referenzbilder (2x), hell und dunkel |
| `source/` | Quelltext der Prototypen (Canvas-Format `.dc.html`) + `CONVENTIONS.md` |
| `design-tokens.json` | Farben, Typo, Abstände, Radien |
| `tandoor-redesign.css` | CSS-Variablen für `.v-theme--light` / `.v-theme--dark` |
| `tandoor-theme.ts` | fertiges Vuetify-3-Theme + Komponenten-Defaults |
| `IMPLEMENTATION_PLAN.md` | Screen → Tandoor-Datei, Reihenfolge, Akzeptanzkriterien |
| `CLAUDE_CODE_PROMPT.md` | Prompt für Claude Code: Fork `tech-kev/tandoor` anlegen und umbauen |

Screens: Start, Rezept, Kochmodus, Suche, Rezept (Desktop), Wochenplan (+ Desktop), Einkaufsliste, Rezept-Editor (+ Desktop), Import, Bücher, Buch, Vorrat, Einstellungen, Anmeldung, Datenbank, Lebensmittel bearbeiten, Datenbank (Desktop), Design-Tokens.

Die `.dc.html`-Dateien in `source/` brauchen die Canvas-Runtime und laufen nicht direkt im Browser – dafür gibt es `designs/`.
