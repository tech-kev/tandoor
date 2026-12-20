import {DateTime} from "luxon";
import type {RecipeOverview} from "@/openapi";

/** Foto-Platzhalter-Töne aus dem Design (bleiben auch im Darkmode gleich, Text darauf dunkelbraun) */
export const PHOTO_TINTS = ['#F3D9B8', '#E8D5C4', '#D8E3C8', '#F1DCD6', '#FDF6DD']

/** stabiler Platzhalter-Ton je Rezept */
export function photoTint(id: number | undefined): string {
    return PHOTO_TINTS[Math.abs(id ?? 0) % PHOTO_TINTS.length]
}

/** Gesamtzeit (Arbeits- plus Wartezeit) in Minuten */
export function totalMinutes(recipe: Pick<RecipeOverview, 'workingTime' | 'waitingTime'>): number {
    return (recipe.workingTime ?? 0) + (recipe.waitingTime ?? 0)
}

/** 45 → „45 min“, 150 → „2 h 30 min“, 120 → „2 h“ */
export function formatDuration(minutes: number): string {
    if (!minutes || minutes <= 0) return ''
    if (minutes < 60) return `${minutes} min`
    const h = Math.floor(minutes / 60)
    const m = minutes % 60
    return m > 0 ? `${h} h ${m} min` : `${h} h`
}

/** Bewertung mit lokalem Dezimaltrennzeichen, z. B. „4,5“ */
export function formatRating(rating: number | null | undefined, locale: string): string {
    if (rating == null || rating <= 0) return ''
    return rating.toLocaleString(locale, {maximumFractionDigits: 1})
}

/** relative Zeit „vor 9 Tagen“ oder null */
export function relativeDate(date: Date | null | undefined, locale: string): string | null {
    if (!date) return null
    return DateTime.fromJSDate(new Date(date)).setLocale(locale).toRelative()
}
