/**
 * Lokale Vorschau für die Zutaten-Schnelleingabe ("200 g Mehl, gesiebt").
 *
 * Nur für die Chips während des Tippens. Übernommen wird immer das Ergebnis des
 * Server-Parsers (apiIngredientParserPostCreate), denn der legt beim Parsen
 * Lebensmittel und Einheiten an und darf deshalb nicht bei jedem Tastendruck laufen.
 */

const KNOWN_UNITS = [
    'g', 'kg', 'mg', 'ml', 'l', 'cl', 'dl', 'el', 'tl', 'msp', 'prise', 'prisen', 'stk', 'stk.', 'stück', 'bund', 'pck', 'pck.', 'päckchen',
    'packung', 'dose', 'dosen', 'tasse', 'tassen', 'becher', 'zehe', 'zehen', 'scheibe', 'scheiben', 'handvoll', 'glas', 'flasche', 'würfel',
    'cup', 'cups', 'tbsp', 'tsp', 'oz', 'lb', 'lbs', 'pinch', 'clove', 'cloves', 'slice', 'slices', 'can', 'cans', 'pkg', 'piece', 'pieces',
]

export type IngredientPreview = {
    amount: string | null,
    unit: string | null,
    food: string | null,
    note: string | null,
}

/**
 * zerlegt eine Zutatenzeile grob in Menge, Einheit, Lebensmittel und Notiz
 * @param text eingegebener Text
 */
export function previewIngredient(text: string): IngredientPreview {
    let rest = (text ?? '').trim()
    const result: IngredientPreview = {amount: null, unit: null, food: null, note: null}
    if (rest === '') {
        return result
    }

    // Notiz: alles nach dem ersten Komma oder in Klammern
    const parenthesis = rest.match(/\(([^)]*)\)/)
    if (parenthesis) {
        result.note = parenthesis[1].trim() || null
        rest = rest.replace(parenthesis[0], ' ').trim()
    }
    const commaIndex = rest.indexOf(',')
    if (commaIndex > 0) {
        const note = rest.slice(commaIndex + 1).trim()
        result.note = [note, result.note].filter(n => n).join(', ') || null
        rest = rest.slice(0, commaIndex).trim()
    }

    // Menge: Zahl, Dezimalzahl, Bruch, Unicode-Bruch oder Bereich (1-2)
    const amountMatch = rest.match(/^((?:\d+\s+)?\d+\/\d+|\d+(?:[.,]\d+)?(?:\s*[½⅓⅔¼¾⅕⅛])?|[½⅓⅔¼¾⅕⅛])(?:\s*-\s*\d+(?:[.,]\d+)?)?\s*/)
    if (amountMatch) {
        result.amount = amountMatch[0].trim()
        rest = rest.slice(amountMatch[0].length)
        // Menge direkt mit Einheit verbunden, z. B. "200g"
        const glued = rest.match(/^([a-zA-ZäöüÄÖÜß.]+)\b/)
        if (glued && amountMatch[0].trim() === amountMatch[0] && KNOWN_UNITS.includes(glued[1].toLowerCase())) {
            result.unit = glued[1]
            rest = rest.slice(glued[0].length)
        }
    }

    const words = rest.trim().split(/\s+/).filter(w => w)
    if (result.unit == null && words.length > 1 && KNOWN_UNITS.includes(words[0].toLowerCase())) {
        result.unit = words.shift()!
    }
    result.food = words.join(' ') || null
    return result
}
