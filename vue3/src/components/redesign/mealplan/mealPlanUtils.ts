import {DateTime} from "luxon";
import type {MealPlan, MealType} from "@/openapi";

/**
 * Hilfsfunktionen für den neuen Wochenplan (Woche berechnen, Einträge Tagen zuordnen, Anzeige-Texte)
 */

export interface PlanDay {
    /** ISO-Datum (yyyy-MM-dd), eindeutiger Schlüssel des Tages */
    key: string,
    date: DateTime,
    isToday: boolean,
}

/** Foto-Platzhalter-Töne aus dem Design (bleiben auch im Dunkelmodus gleich) */
export const PHOTO_TINTS = ['#F3D9B8', '#E8D5C4', '#D8E3C8', '#F1DCD6', '#FDF6DD']

export function photoTint(id: number | undefined) {
    return PHOTO_TINTS[Math.abs(id ?? 0) % PHOTO_TINTS.length]
}

export function dayKey(d: Date | DateTime): string {
    const dt = d instanceof Date ? DateTime.fromJSDate(d) : d
    return dt.toISODate() as string
}

/**
 * first day of the week containing `date`, honoring the device setting for the first weekday (0 = Sunday … 6 = Saturday)
 */
export function startOfPlanWeek(date: DateTime, startingDayOfWeek: number): DateTime {
    const day = date.startOf('day')
    const offset = ((day.weekday % 7) - startingDayOfWeek + 7) % 7
    return day.minus({days: offset})
}

export function weekDays(weekStart: DateTime): PlanDay[] {
    const todayKey = dayKey(DateTime.now())
    return Array.from({length: 7}, (_, i) => {
        const date = weekStart.plus({days: i})
        return {key: dayKey(date), date: date, isToday: dayKey(date) == todayKey}
    })
}

/**
 * true if the (possibly multi-day) plan entry covers the given day
 */
export function planCoversDay(plan: MealPlan, key: string) {
    const from = dayKey(plan.fromDate)
    const to = plan.toDate ? dayKey(plan.toDate) : from
    return from <= key && key <= (to < from ? from : to)
}

/**
 * plan entries of one day and meal type, sorted by time
 */
export function plansForSlot(plans: MealPlan[], key: string, mealTypeId: number | undefined) {
    return plans.filter(p => p.mealType?.id == mealTypeId && planCoversDay(p, key))
        .sort((a, b) => a.fromDate.getTime() - b.fromDate.getTime())
}

/**
 * all meal types to show as slots: the loaded list (sorted by order) plus types only known from plan entries
 */
export function slotMealTypes(mealTypes: MealType[], plans: MealPlan[]) {
    const result = [...mealTypes].sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name))
    plans.forEach(p => {
        if (p.mealType && !result.some(mt => mt.id == p.mealType.id)) {
            result.push(p.mealType)
        }
    })
    return result
}

export function planTitle(plan: MealPlan) {
    if (plan.title != null && plan.title !== '') {
        return plan.title
    }
    return plan.recipe?.name ?? ''
}

export function planTotalTime(plan: MealPlan) {
    if (!plan.recipe) return 0
    return (plan.recipe.workingTime ?? 0) + (plan.recipe.waitingTime ?? 0)
}

/**
 * 75 → "1 h 15 min", 45 → "45 min" (wie im Design)
 */
export function formatMinutes(minutes: number) {
    if (minutes <= 0) return ''
    if (minutes >= 60) {
        const h = Math.floor(minutes / 60)
        const m = minutes % 60
        return `${h} h` + (m ? ` ${m} min` : '')
    }
    return `${minutes} min`
}

/**
 * servings without needless decimals (4.0 → 4, 2.5 → 2,5)
 */
export function formatServings(servings: number, locale: string) {
    return new Intl.NumberFormat(locale, {maximumFractionDigits: 2}).format(servings ?? 0)
}

/**
 * move (or copy) a plan entry to another day and optionally another meal type.
 * Keeps time of day and duration (like the calendar drag & drop).
 */
export function shiftedPlanDates(plan: MealPlan, targetKey: string) {
    const from = DateTime.fromJSDate(plan.fromDate)
    const target = DateTime.fromISO(targetKey)
    const diff = Math.round(target.diff(from.startOf('day'), 'days').days)
    return {
        fromDate: from.plus({days: diff}).toJSDate(),
        toDate: DateTime.fromJSDate(plan.toDate ?? plan.fromDate).plus({days: diff}).toJSDate(),
    }
}
