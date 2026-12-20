import {ShoppingList, ShoppingListEntry} from "@/openapi";
import {DateTime} from "luxon";
import {IShoppingListFood, ShoppingLineAmount} from "@/types/Shopping";
import {DeviceSettings} from "@/types/settings";
import {isDelayed, isEntryVisible} from "@/utils/logic_utils";

/**
 * Darstellungs-Helfer für eine Zeile der neuen Einkaufsliste.
 * Gleiche Rechenregeln wie ShoppingLineItem.vue (Mengen je Einheit summiert, getrennt nach erledigt/verschoben),
 * nur als Funktionen, damit Zeile und Erledigt-Bereich sie teilen können.
 */

/**
 * Mengen einer Zeile: gleiche Einheit + gleicher Status (erledigt/verschoben) werden addiert
 */
export function lineAmounts(entries: ShoppingListEntry[]): ShoppingLineAmount[] {
    const unitAmounts: ShoppingLineAmount[] = []

    entries.forEach(e => {
        if (!(e.amount > 0)) return
        const unit = e.unit != null ? e.unit.id! : -1
        const delayed = isDelayed(e)
        const merged = unitAmounts.find(ua => ((ua.unit == null && e.unit == null) || (ua.unit != null && ua.unit.id! == unit)) && ua.checked == e.checked && ua.delayed == delayed)
        if (merged) {
            merged.amount += e.amount
        } else {
            unitAmounts.push({key: `${unit}_${e.checked}_${delayed}`, amount: e.amount, unit: e.unit, checked: e.checked, delayed: delayed} as ShoppingLineAmount)
        }
    })

    return unitAmounts
}

/**
 * Herkunft einer Zeile (Rezepte, Wochenplan-Einträge, Ersteller), jeweils ohne Duplikate
 */
export function lineSources(entries: ShoppingListEntry[]) {
    const recipes: string[] = []
    const mealPlans: string[] = []
    const authors: string[] = []

    entries.forEach(e => {
        if (e.createdBy?.displayName && !authors.includes(e.createdBy.displayName)) {
            authors.push(e.createdBy.displayName)
        }
        if (e.listRecipe != null && e.listRecipeData) {
            const recipeName = e.listRecipeData.recipeData?.name
            if (e.listRecipeData.recipe != null && recipeName && !recipes.includes(recipeName)) {
                recipes.push(recipeName)
            }
            if (e.listRecipeData.mealplan != null && e.listRecipeData.mealPlanData) {
                const mp = e.listRecipeData.mealPlanData
                const label = `${mp.mealType?.name ?? ''} · ${DateTime.fromJSDate(mp.fromDate).toLocaleString({day: '2-digit', month: '2-digit'})}`
                if (!mealPlans.includes(label)) {
                    mealPlans.push(label)
                }
            }
        }
    })

    return {recipes, mealPlans, authors}
}

/**
 * eindeutige Einkaufslisten aller Einträge einer Zeile (für die Farbstreifen)
 */
export function lineShoppingLists(entries: ShoppingListEntry[]): ShoppingList[] {
    const lists: ShoppingList[] = []
    entries.forEach(e => {
        e.shoppingLists?.forEach(l => {
            if (lists.findIndex(sl => sl.id == l.id) == -1) {
                lists.push(l)
            }
        })
    })
    return lists
}

/**
 * true, wenn alle Einträge abgehakt sind
 */
export function allChecked(entries: ShoppingListEntry[]) {
    return entries.length > 0 && entries.every(e => e.checked)
}

/**
 * Lebensmittel für Fortschritt und Erledigt-Bereich.
 * Nutzt dieselbe Sichtbarkeitsregel (isEntryVisible) wie der Store, nur dass abgehakte Einträge mitzählen –
 * sonst gäbe es ohne die Einstellung „kürzlich erledigte anzeigen“ weder Fortschritt noch Erledigt-Liste.
 */
export function foodsWithChecked(entries: Map<number, ShoppingListEntry>, deviceSettings: DeviceSettings) {
    const settings = {...deviceSettings, shopping_show_checked_entries: true}
    const foods = new Map<number, IShoppingListFood>()

    entries.forEach(e => {
        if (e.food == null || !isEntryVisible(e, settings)) return
        if (!foods.has(e.food.id!)) {
            foods.set(e.food.id!, {food: e.food, entries: new Map<number, ShoppingListEntry>()} as IShoppingListFood)
        }
        foods.get(e.food.id!)!.entries.set(e.id!, e)
    })

    return Array.from(foods.values())
}
