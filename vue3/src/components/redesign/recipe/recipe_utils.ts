import type {Ingredient, Recipe, Step} from "@/openapi";
import {calculateFoodAmount} from "@/utils/number_utils";
import {ingredientToFoodString, ingredientToUnitString} from "@/utils/model_utils";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";

/**
 * Hilfsfunktionen für Rezeptansicht und Kochmodus (Redesign).
 * Die Logik entspricht den alten Komponenten (IngredientsTable, StepsOverview, PropertyView, RecipeView),
 * sie ist dort aber nicht exportiert.
 */

/** Zeile einer Zutatenliste: Zutat oder Zwischenüberschrift */
export type RdIngredientRow = {
    key: string,
    ingredient: Ingredient,
    isHeader: boolean,
}

/** Gruppe der Zutatenliste (ein Schritt oder ein Unterrezept) */
export type RdIngredientGroup = {
    key: string,
    title: string,
    // Unterrezept: Link auf das Rezept
    recipeId?: number,
    rows: RdIngredientRow[],
}

/** Kachel im Nährwerte-Bereich */
export type RdPropertyTile = {
    id: number,
    name: string,
    unit: string,
    perServing: number,
    total: number,
    order: number,
}

/**
 * factor for multiplying ingredient amounts (gleiche Formel wie RecipeView)
 */
export function ingredientFactorFor(servings: number, recipe: Recipe | undefined): number {
    const base = (recipe?.servings != undefined) ? Math.max(recipe.servings, 1) : 1
    return servings / base
}

/**
 * Unterrezepte (`step.stepRecipeData`) kommen roh aus der API (snake_case), hier in die camelCase-Form der Modelle bringen
 */
export function normalizeRawIngredient(raw: any): Ingredient {
    if (raw == undefined) return raw
    const food = raw.food ? {
        ...raw.food,
        pluralName: raw.food.pluralName ?? raw.food.plural_name,
        foodOnhand: raw.food.foodOnhand ?? raw.food.food_onhand,
        ignoreShopping: raw.food.ignoreShopping ?? raw.food.ignore_shopping,
    } : null
    const unit = raw.unit ? {...raw.unit, pluralName: raw.unit.pluralName ?? raw.unit.plural_name} : null
    return {
        ...raw,
        food: food,
        unit: unit,
        isHeader: raw.isHeader ?? raw.is_header ?? false,
        noAmount: raw.noAmount ?? raw.no_amount ?? false,
    } as Ingredient
}

export function normalizeRawStep(raw: any): Step {
    return {
        ...raw,
        ingredients: (raw.ingredients ?? []).map(normalizeRawIngredient),
        instructionsMarkdown: raw.instructionsMarkdown ?? raw.instructions_markdown ?? '',
        showIngredientsTable: raw.showIngredientsTable ?? raw.show_ingredients_table ?? true,
        showAsHeader: raw.showAsHeader ?? raw.show_as_header ?? false,
        stepRecipeData: raw.stepRecipeData ?? raw.step_recipe_data ?? null,
        stepRecipe: raw.stepRecipe ?? raw.step_recipe ?? null,
        file: raw.file ? {...raw.file, fileDownload: raw.file.fileDownload ?? raw.file.file_download} : null,
    } as Step
}

/** Schritte eines Unterrezepts (normalisiert) */
export function subRecipeSteps(step: Step): Step[] {
    const data = step.stepRecipeData
    if (!data || !Array.isArray(data.steps)) return []
    return data.steps.map(normalizeRawStep)
}

/** Titel eines Schritts: Name oder „Schritt N“ */
export function stepTitle(step: Step, index: number, t: (key: string) => string): string {
    return step.name ? step.name : `${t('Step')} ${index + 1}`
}

/** Menge (HTML wegen Brüchen) oder leerer String */
export function amountHtml(ingredient: Ingredient, factor: number): string {
    if (ingredient.noAmount || ingredient.amount == 0 || ingredient.amount == undefined) return ''
    return String(calculateFoodAmount(ingredient.amount, factor, useUserPreferenceStore().userSettings.useFractions))
}

/** Menge + Einheit als HTML, z. B. „400 g“ */
export function amountUnitHtml(ingredient: Ingredient, factor: number): string {
    const amount = amountHtml(ingredient, factor)
    // wie IngredientsTable: Einheit nur zusammen mit einer Menge
    const unit = (ingredient.unit && amount !== '') ? ingredientToUnitString(ingredient, factor) : ''
    return [amount, escapeHtml(unit)].filter(s => s !== '').join(' ')
}

export function foodName(ingredient: Ingredient, factor: number): string {
    return ingredientToFoodString(ingredient, factor)
}

export function isOnHand(ingredient: Ingredient): boolean {
    return !!ingredient.food?.foodOnhand
}

/** zählt für „fehlende Zutaten“: Lebensmittel nicht vorrätig und nicht vom Einkauf ausgeschlossen (wie AddToShoppingDialog) */
export function isMissing(ingredient: Ingredient): boolean {
    return !ingredient.isHeader && !!ingredient.food && !(ingredient.food.ignoreShopping || ingredient.food.foodOnhand)
}

function escapeHtml(s: string): string {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/**
 * Zutaten nach Schritt gruppiert, Unterrezepte als eigene Gruppe
 */
export function buildIngredientGroups(recipe: Recipe, t: (key: string) => string): RdIngredientGroup[] {
    const groups: RdIngredientGroup[] = []
    recipe.steps.forEach((step, index) => {
        const rows = step.ingredients.map((ing, i) => ({key: `i${ing.id ?? `${index}-${i}`}`, ingredient: ing, isHeader: !!ing.isHeader}))
        if (rows.length > 0) {
            groups.push({key: `s${step.id ?? index}`, title: stepTitle(step, index, t), rows: rows})
        }
        if (step.stepRecipeData) {
            const subRows: RdIngredientRow[] = []
            subRecipeSteps(step).forEach((subStep, si) => {
                subStep.ingredients.forEach((ing, i) => subRows.push({key: `i${ing.id ?? `${index}-${si}-${i}`}`, ingredient: ing, isHeader: !!ing.isHeader}))
            })
            if (subRows.length > 0) {
                groups.push({key: `r${step.id ?? index}`, title: step.stepRecipeData.name, recipeId: step.stepRecipeData.id, rows: subRows})
            }
        }
    })
    return groups
}

/** alle Zutaten (ohne Überschriften) inklusive Unterrezepte */
export function allIngredients(recipe: Recipe): Ingredient[] {
    const list: Ingredient[] = []
    recipe.steps.forEach(step => {
        step.ingredients.forEach(i => {
            if (!i.isHeader) list.push(i)
        })
        subRecipeSteps(step).forEach(s => s.ingredients.forEach(i => {
            if (!i.isHeader) list.push(i)
        }))
    })
    return list
}

/**
 * Zusammenfassung: gleiche Lebensmittel + Einheit addiert, alphabetisch (wie StepsOverview.mergedIngredients)
 */
export function mergeIngredients(recipe: Recipe): RdIngredientRow[] {
    const grouped = new Map<string, Ingredient>()
    allIngredients(recipe).forEach(ingredient => {
        if (!ingredient.food) return
        const key = `${ingredient.food.id}-${ingredient.unit ? ingredient.unit.id : 'no_unit'}`
        if (grouped.has(key)) {
            grouped.get(key)!.amount += ingredient.amount
        } else {
            grouped.set(key, {...ingredient})
        }
    })
    return Array.from(grouped.entries())
        .sort((a, b) => (a[1].food?.name.toLowerCase() ?? '').localeCompare(b[1].food?.name.toLowerCase() ?? ''))
        .map(([key, ing]) => ({key: `m${key}`, ingredient: ing, isHeader: false}))
}

/**
 * Eigenschaften wie in PropertyView: Lebensmittel-Werte, falls vorhanden, sonst am Rezept hinterlegte Werte
 */
export function propertyTiles(recipe: Recipe, factor: number): { source: 'food' | 'recipe' | null, tiles: RdPropertyTile[] } {
    const hasRecipeProperties = recipe.properties != undefined && recipe.properties.length > 0
    let hasFoodProperties = false
    let missingFood = false
    for (const fp of Object.values<any>(recipe.foodProperties ?? {})) {
        if (fp.total_value !== 0) hasFoodProperties = true
        if (fp.missing_value) missingFood = true
    }
    let source: 'food' | 'recipe' | null = null
    if (hasFoodProperties && !(missingFood && hasRecipeProperties)) {
        source = 'food'
    } else if (hasRecipeProperties) {
        source = 'recipe'
    }

    const servings = (recipe.servings && recipe.servings > 0) ? recipe.servings : 1
    let tiles: RdPropertyTile[] = []
    if (source == 'food') {
        tiles = Object.values<any>(recipe.foodProperties).map(fp => ({
            id: fp.id, name: fp.name, unit: fp.unit ?? '', order: fp.order ?? 0,
            perServing: fp.total_value / servings,
            total: fp.total_value * factor,
        }))
    } else if (source == 'recipe') {
        tiles = recipe.properties!.map(rp => ({
            id: rp.propertyType.id!, name: rp.propertyType.name, unit: rp.propertyType.unit ?? '', order: rp.propertyType.order ?? 0,
            perServing: rp.propertyAmount ?? 0,
            total: (rp.propertyAmount ?? 0) * servings * factor,
        }))
    }
    tiles.sort((a, b) => a.order - b.order)
    return {source, tiles}
}

/** Minuten als „25 min“ bzw. „1 h 20 min“ */
export function formatMinutes(minutes: number | undefined): string {
    const m = Math.max(0, Math.round(minutes ?? 0))
    if (m < 60) return `${m} min`
    const h = Math.floor(m / 60)
    const rest = m % 60
    return rest > 0 ? `${h} h ${rest} min` : `${h} h`
}

/** Sekunden als mm:ss bzw. h:mm:ss */
export function formatClock(seconds: number): string {
    const s = Math.max(0, Math.ceil(seconds))
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    const sec = s % 60
    const pad = (n: number) => (n < 10 ? '0' : '') + n
    return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`
}

/** Portionen für die Anzeige: höchstens 2 Nachkommastellen */
export function formatServings(servings: number, locale: string): string {
    return new Intl.NumberFormat(locale, {maximumFractionDigits: 2}).format(servings)
}
