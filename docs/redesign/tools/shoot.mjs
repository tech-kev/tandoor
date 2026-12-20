// Screenshots einer Tandoor-Seite: mobil 390x844 + Desktop 1440x900, hell + dunkel, mit Login.
// Aufruf: node docs/redesign/tools/shoot.mjs <port> <pfad> <ausgabe-präfix> [--only=mob|desk] [--full] [--wait=ms] [--steps=datei.mjs] [--anon]
// Beispiel: RD_USER=admin RD_PASS=… node docs/redesign/tools/shoot.mjs 8000 /recipe/1 /tmp/rd/recipe --steps=docs/redesign/tools/a11y.mjs
// Ergebnis: <präfix>-mob-light.png, -mob-dark.png, -desk-light.png, -desk-dark.png + Konsolenfehler auf stdout.
// --steps=datei.mjs: Modul mit `export default async (page, {tag, scheme}) => {}` wird vor dem Screenshot ausgeführt.
import {createRequire} from 'module'
import {pathToFileURL} from 'url'
import path from 'path'

const require = createRequire(import.meta.url)
// Playwright-Pfad über RD_PLAYWRIGHT überschreibbar (Default: Paket "playwright" aus dem Suchpfad)
const {chromium} = require(process.env.RD_PLAYWRIGHT || 'playwright')

const [port, route, prefix, ...rest] = process.argv.slice(2)
const opts = Object.fromEntries(rest.map(a => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true]))
const base = `http://127.0.0.1:${port}`
const steps = opts.steps ? (await import(pathToFileURL(path.resolve(opts.steps)).href)).default : null

const browser = await chromium.launch()
const ctx = await browser.newContext({locale: 'de-DE'})
const page = await ctx.newPage()
const errors = []
page.on('console', m => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300))
})
page.on('pageerror', e => errors.push('pageerror: ' + String(e).slice(0, 300)))

// login (--anon: ohne Anmeldung, z. B. für Share-Links)
if (!opts.anon) {
await page.goto(base + '/account/login')
await page.waitForTimeout(1500)
const inputs = page.locator('input')
await inputs.nth(0).fill(process.env.RD_USER || 'admin')
await inputs.nth(1).fill(process.env.RD_PASS || '')
await inputs.nth(1).press('Enter')
await page.waitForURL(u => !u.pathname.startsWith('/account/login'), {timeout: 15000}).catch(() => {})
await page.evaluate(() => {
    const k = 'TANDOOR_DEVICE_SETTINGS'
    const s = JSON.parse(localStorage.getItem(k) || '{}')
    s.theme_mode = 'system'
    localStorage.setItem(k, JSON.stringify(s))
})
}
errors.length = 0

const sizes = [[390, 844, 'mob'], [1440, 900, 'desk']].filter(s => !opts.only || s[2] === opts.only)
for (const [w, h, tag] of sizes) {
    for (const scheme of ['light', 'dark']) {
        await page.setViewportSize({width: w, height: h})
        await page.emulateMedia({colorScheme: scheme})
        await page.goto(base + route)
        await page.waitForTimeout(Number(opts.wait ?? 2500))
        if (steps) await steps(page, {tag, scheme})
        const file = `${prefix}-${tag}-${scheme}.png`
        await page.screenshot({path: file, fullPage: !!opts.full})
        console.log('screenshot', file)
    }
}
console.log(errors.length ? 'KONSOLENFEHLER:\n' + [...new Set(errors)].join('\n') : 'keine Konsolenfehler')
await browser.close()
