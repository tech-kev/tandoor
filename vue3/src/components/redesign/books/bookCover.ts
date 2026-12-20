/**
 * Cover-Farben und -Icons für Rezeptbücher und Rezept-Kacheln ohne Bild.
 * Die Töne sind die Foto-Platzhalter-Töne des Designs (bleiben auch im Darkmode gleich),
 * die Schriftfarbe darauf ist jeweils ein dunkler Ton derselben Farbfamilie.
 */
export type CoverTone = { bg: string, ink: string }

export const COVER_TONES: CoverTone[] = [
    {bg: '#F3D9B8', ink: '#3B2A1A'},
    {bg: '#D8E3C8', ink: '#26351A'},
    {bg: '#F1DCD6', ink: '#4A2018'},
    {bg: '#FDF6DD', ink: '#4A3208'},
    {bg: '#E8D5C4', ink: '#3B2A1A'},
]

export const COVER_ICONS = ['book', 'clock', 'star', 'heart', 'flame']

/**
 * stable tone for an object id (books, recipes)
 */
export function coverTone(id: number | undefined | null): CoverTone {
    const i = Math.abs(Number(id ?? 1) - 1) % COVER_TONES.length
    return COVER_TONES[i]
}

/**
 * stable icon name (RdIcon) for a book id
 */
export function coverIcon(id: number | undefined | null): string {
    const i = Math.abs(Number(id ?? 1) - 1) % COVER_ICONS.length
    return COVER_ICONS[i]
}

/**
 * formats minutes as "2 h 30 min" / "40 min"
 */
export function formatDuration(minutes: number): string {
    if (!minutes || minutes <= 0) return ''
    const h = Math.floor(minutes / 60)
    const m = minutes % 60
    if (h == 0) return `${m} min`
    return m ? `${h} h ${m} min` : `${h} h`
}
