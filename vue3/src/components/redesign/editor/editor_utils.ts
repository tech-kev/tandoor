import {Ingredient} from "@/openapi";
import {roundDecimals} from "@/utils/number_utils";
import {toRaw} from "vue";

const keys = new WeakMap<object, string>()
let counter = 0

/**
 * stable key for v-for over objects that might not have an id yet (new steps / ingredients)
 */
export function objectKey(obj: object): string | number {
    const id = (obj as { id?: number | null }).id
    if (id != undefined) {
        return id
    }
    const raw = toRaw(obj)
    let key = keys.get(raw)
    if (!key) {
        key = `new-${++counter}`
        keys.set(raw, key)
    }
    return key
}

/**
 * true if the ingredient has no content at all (e.g. the placeholder ingredient of a new recipe)
 */
export function isEmptyIngredient(ingredient: Ingredient): boolean {
    return !ingredient.isHeader && ingredient.food == null && (ingredient.note == null || ingredient.note == '') && !ingredient.amount
}

/**
 * amount + unit as display text, empty when the amount is disabled or zero
 */
export function ingredientAmountText(ingredient: Ingredient, formatNumber: (n: number) => string): string {
    if (ingredient.isHeader || ingredient.noAmount) {
        return ''
    }
    const parts: string[] = []
    if (ingredient.amount && !Number.isNaN(ingredient.amount)) {
        parts.push(formatNumber(roundDecimals(ingredient.amount)))
    }
    if (ingredient.unit) {
        parts.push(ingredient.unit.name)
    }
    return parts.join(' ')
}
