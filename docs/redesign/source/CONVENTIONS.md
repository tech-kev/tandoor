# Tandoor Redesign – Conventions for every artboard

Folder: /home/claude/canvas/project/ (write ONLY your own .dc.html files here; never canvas.json; never publish).

## Look
- Font: Plus Jakarta Sans, weights 500 + 700 only. Sizes: 12 / 14 / 16 / 18 / 22 / 28 (mobile h1) / 32–44 (desktop h1). Tabular nums for amounts.
- 8-pt grid. Radius: cards 20–24, buttons 14–18, chips 999. Touch targets >= 44px.
- Icons: inline lucide-style stroke SVG (stroke-width 2, round caps), aria-hidden. No emoji (⏱/★/✓ text glyphs are ok as in the first designs).
- Picture slots: `<div data-picture-slot style="...background:#F3D9B8...">Foto</div>` – never inside sc-for (write static markup instead). Food tints: #F3D9B8 #E8D5C4 #D8E3C8 #F1DCD6 #FDF6DD (keep in dark mode too, ink on them dark brown).
- Mobile frame 390x844, root `position:relative;overflow:hidden`, inner scroll area `position:absolute;inset:0 0 84px 0;overflow-y:auto;scrollbar-width:none`, bottom tab bar (Rezepte / Suche / Plan / Einkauf) where it applies; active tab = accent-ink.
- Desktop: PAGE, fluid, max-width 1280, header like Desktop.dc.html (nav: Rezepte, Wochenplan, Einkaufsliste, Bücher, plus search + avatar), flex-wrap so it stacks on phones.
- German UI copy, realistic sample data (Allgäu/German home cooking). No lorem ipsum.

## Colors: ONLY via CSS variables (light/dark)
Every color in markup is `var(--x)` except picture-slot tints and pure white text on accent fills.
Root element style ends with `{{ themeVars }}`, e.g.
`<div style="width:390px;height:844px;position:relative;overflow:hidden;background:var(--bg);color:var(--ink);font-family:'Plus Jakarta Sans',system-ui,sans-serif;{{ themeVars }}">`

Paste this method into the class and return `themeVars: this.themeVars()` from renderVals():

```js
themeVars() {
  var L = {bg:'#F7F7F5',surface:'#FFFFFF',surface2:'#ECEAE6',line:'#ECEAE6',lineStrong:'#E2DFDA',ink:'#1A1A17',ink2:'#57534E',ink3:'#78716C',accent:'#C2410C',accentInk:'#C2410C',accentSoft:'#FFF1EA',accentLine:'rgba(194,65,12,.2)',inverse:'#1A1A17',onInverse:'#FFFFFF',onInverse2:'#D6D3D1',greenInk:'#3F6212',greenSoft:'#EEF4E4',greenFill:'#3F6212',blueInk:'#1D4ED8',blueSoft:'#EAF0FD',purpleInk:'#6D28D9',purpleSoft:'#F3EEFA',yellowInk:'#854D0E',yellowSoft:'#FDF6DD',redInk:'#B91C1C',redSoft:'#FDECEC',heroBg:'#1A1A17',onHero:'#FFFFFF',onHero2:'#D6D3D1',navBg:'rgba(255,255,255,.92)',shadow:'0 1px 2px rgba(60,40,20,.06),0 8px 24px rgba(60,40,20,.06)',shadowSm:'0 1px 2px rgba(60,40,20,.05)'};
  var D = {bg:'#121211',surface:'#1E1E1C',surface2:'#2A2A27',line:'#2E2E2B',lineStrong:'#3D3D38',ink:'#F5F5F4',ink2:'#C4C0BA',ink3:'#A8A29E',accent:'#C2410C',accentInk:'#FB923C',accentSoft:'#3A2216',accentLine:'rgba(251,146,60,.3)',inverse:'#F5F5F4',onInverse:'#1A1A17',onInverse2:'#57534E',greenInk:'#A3E635',greenSoft:'#233016',greenFill:'#4D7C0F',blueInk:'#93C5FD',blueSoft:'#1E2A44',purpleInk:'#C4B5FD',purpleSoft:'#2B2240',yellowInk:'#FCD34D',yellowSoft:'#3A3014',redInk:'#FCA5A5',redSoft:'#3B1A1A',heroBg:'#2C2824',onHero:'#F5F5F4',onHero2:'#C4C0BA',navBg:'rgba(30,30,28,.92)',shadow:'0 1px 2px rgba(0,0,0,.5)',shadowSm:'0 1px 2px rgba(0,0,0,.4)'};
  var t = this.props.dark ? D : L;
  return Object.keys(t).map(function(k){ return '--' + k.replace(/[A-Z]/g, function(c){ return '-' + c.toLowerCase(); }) + ':' + t[k]; }).join(';');
}
```
Variable names in CSS: --bg --surface --surface2 --line --line-strong --ink --ink2 --ink3 --accent --accent-ink --accent-soft --accent-line --inverse --on-inverse --on-inverse2 --green-ink --green-soft --green-fill --blue-ink --blue-soft --purple-ink --purple-soft --yellow-ink --yellow-soft --red-ink --red-soft --nav-bg --shadow --shadow-sm
(camelCase → kebab; digits stay attached: surface2→--surface2, onInverse2→--on-inverse2)

data-props must declare: `"dark":{"editor":"boolean","default":false}` plus `$preview`.

## Helmet (strict – files get imported for the dark variants)
<helmet> may contain ONLY the two Google-Fonts <link> lines and `<style>body{margin:0}</style>`.
Therefore inline on every element: anchors `color:inherit;text-decoration:none;` (or an explicit color), buttons/inputs `font-family:inherit;`, scroll areas `scrollbar-width:none`.

## Rules recap
- `{{ }}` = dotted lookup only. Compute everything in renderVals().
- Style holes: write `style="literal;{{ x.style }}"` (always a literal before the hole).
- Real <button>/<a href>/<input>+<label>; aria-label on icon buttons.
- Links between artboards: href="Recipe.dc.html" etc. Existing files: Main, Recipe, CookMode, Search, Desktop. New names are listed in the assignment.
- Interactive where it helps (tabs, toggles, checkboxes, stepper), with state in the class.
- Keep each file lean (~10–14k chars).
