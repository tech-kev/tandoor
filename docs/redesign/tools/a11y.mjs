// A11y-Kurzcheck als --steps-Modul für shoot.mjs:
// interaktive Elemente ohne Namen, Touch-Ziele < 44px (nur mobil), Bilder ohne alt, Textkontrast < 4.5:1.
// Aufruf: node docs/redesign/tools/shoot.mjs <port> <pfad> <präfix> --steps=docs/redesign/tools/a11y.mjs
export default async (page, {tag, scheme}) => {
    const res = await page.evaluate((mobile) => {
        const out = {noName: [], small: [], noAlt: [], contrast: []}
        const visible = el => {
            const r = el.getBoundingClientRect()
            const cs = getComputedStyle(el)
            return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !el.closest('[aria-hidden="true"], [inert]')
        }
        const desc = el => {
            const cls = (el.className && typeof el.className === 'string') ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''
            const txt = (el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 30)
            return `${el.tagName.toLowerCase()}${cls} "${txt}"`
        }
        const name = el => (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') && document.getElementById(el.getAttribute('aria-labelledby'))?.innerText
            || el.innerText || el.getAttribute('title') || el.querySelector('img[alt]')?.getAttribute('alt') || (el.labels && el.labels[0]?.innerText) || el.getAttribute('placeholder') || '').trim()

        const interactive = [...document.querySelectorAll('button, a[href], [role="button"], [role="tab"], [role="radio"], [role="checkbox"], [role="switch"], input:not([type="hidden"]), select, textarea')]
            .filter(visible)
        for (const el of interactive) {
            if (!name(el) && el.tagName !== 'INPUT') out.noName.push(desc(el))
            if (el.tagName === 'INPUT' && !name(el) && !el.closest('label') && !el.id) out.noName.push(desc(el))
            if (mobile && !['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)) {
                const r = el.getBoundingClientRect()
                // inline text links inside running text are exempt (WCAG 2.5.8 exception)
                const inline = (el.tagName === 'A' && getComputedStyle(el).display === 'inline') || el.matches('.rd-hit, .rd-toggle')
                if (!inline && (r.width < 43.5 || r.height < 43.5)) out.small.push(`${desc(el)} ${Math.round(r.width)}x${Math.round(r.height)}`)
            }
        }
        for (const img of document.querySelectorAll('img')) {
            if (visible(img) && !img.hasAttribute('alt')) out.noAlt.push(img.src.slice(-50))
        }

        // contrast: text nodes against the first opaque ancestor background
        const parse = c => {
            const m = c.match(/rgba?\(([^)]+)\)/)
            if (!m) return null
            const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number)
            return {r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1}
        }
        const lum = ({r, g, b}) => {
            const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4) }
            return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
        }
        const bgOf = el => {
            for (let e = el; e; e = e.parentElement) {
                const cs = getComputedStyle(e)
                if (cs.backgroundImage && cs.backgroundImage !== 'none') return null // image/gradient: skip
                const c = parse(cs.backgroundColor)
                if (c && c.a >= 0.95) return c
            }
            return {r: 255, g: 255, b: 255, a: 1}
        }
        const seen = new Set()
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
        while (walker.nextNode()) {
            const t = walker.currentNode
            if (!t.textContent.trim()) continue
            const el = t.parentElement
            if (!el || seen.has(el) || !visible(el)) continue
            seen.add(el)
            const cs = getComputedStyle(el)
            if (parseFloat(cs.opacity) < 1 || el.closest('[disabled], .v-btn--disabled, .v-field--disabled')) continue
            const fg = parse(cs.color)
            const bg = bgOf(el)
            if (!fg || !bg) continue
            // blend semi-transparent text onto background
            const mix = {r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a)}
            const l1 = lum(mix), l2 = lum(bg)
            const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
            const size = parseFloat(cs.fontSize), bold = parseInt(cs.fontWeight) >= 700
            const need = (size >= 24 || (bold && size >= 18.66)) ? 3 : 4.5
            if (ratio < need) out.contrast.push(`${desc(el)} ${ratio.toFixed(2)}:1`)
        }
        return out
    }, tag === 'mob')
    const lines = []
    for (const [k, v] of Object.entries(res)) {
        if (v.length) lines.push(`  ${k} (${v.length}): ` + [...new Set(v)].slice(0, 12).join(' | '))
    }
    console.log(`[a11y ${tag}/${scheme}] ` + (lines.length ? '\n' + lines.join('\n') : 'ok'))
}
