import type {InjectionKey} from "vue";
import type {RouteLocationRaw} from "vue-router";
import {DateTime} from "luxon";
import {getNestedProperty} from "@/utils/utils";
import type {GenericModel} from "@/types/Models";

/**
 * Gruppen und Einträge der Datenbank-Übersicht (gleiche Reihenfolge wie die alte DatabasePage).
 * `model` verweist auf ein Modell aus types/Models.ts, `link` auf eine eigene Seite.
 */
export type DatabaseEntry =
    { kind: 'model', model: string }
    | { kind: 'link', to: RouteLocationRaw, titleKey: string, descriptionKey: string, icon: string, key: string }

export type DatabaseGroup = {
    key: string,
    titleKey: string,
    entries: DatabaseEntry[],
    aiOnly?: boolean,
}

export const DATABASE_GROUPS: DatabaseGroup[] = [
    {
        key: 'basics', titleKey: 'Basics', entries: [
            {kind: 'model', model: 'Food'},
            {kind: 'model', model: 'Unit'},
            {kind: 'model', model: 'Keyword'},
            {kind: 'model', model: 'PropertyType'},
        ]
    },
    {
        key: 'planning', titleKey: 'Planning&Shopping', entries: [
            {kind: 'model', model: 'Supermarket'},
            {kind: 'model', model: 'ShoppingList'},
            {kind: 'model', model: 'SupermarketCategory'},
            {kind: 'model', model: 'MealType'},
        ]
    },
    {
        key: 'inventory', titleKey: 'Inventory', entries: [
            {kind: 'link', key: 'pantry', to: {name: 'PantryPage'}, titleKey: 'Pantry', descriptionKey: 'PantryHelp', icon: '$pantry'},
            {kind: 'link', key: 'booking', to: {name: 'InventoryBookingPage'}, titleKey: 'InventoryBooking', descriptionKey: 'InventoryBookingHelp', icon: 'fa-solid fa-boxes-stacked'},
            {kind: 'model', model: 'InventoryLocation'},
        ]
    },
    {
        key: 'space', titleKey: 'Space', entries: [
            {kind: 'model', model: 'Space'},
            {kind: 'model', model: 'UserSpace'},
            {kind: 'model', model: 'Household'},
            {kind: 'model', model: 'InviteLink'},
        ]
    },
    {
        key: 'ai', titleKey: 'Ai', aiOnly: true, entries: [
            {kind: 'model', model: 'AiProvider'},
            {kind: 'model', model: 'AiLog'},
        ]
    },
    {
        key: 'misc', titleKey: 'Miscellaneous', entries: [
            {kind: 'model', model: 'UnitConversion'},
            {kind: 'model', model: 'Automation'},
            {kind: 'model', model: 'UserFile'},
            {kind: 'model', model: 'CustomFilter'},
            {kind: 'model', model: 'CookLog'},
            {kind: 'model', model: 'ViewLog'},
            {kind: 'link', key: 'ingredient-editor', to: {name: 'IngredientEditorPage'}, titleKey: 'Ingredient Editor', descriptionKey: 'IngredientEditorHelp', icon: 'fa-solid fa-table-list'},
        ]
    },
    {
        key: 'external', titleKey: 'External', entries: [
            {kind: 'model', model: 'Sync'},
            {kind: 'model', model: 'SyncLog'},
            {kind: 'model', model: 'Storage'},
            {kind: 'model', model: 'RecipeImport'},
            {kind: 'model', model: 'ConnectorConfig'},
        ]
    },
]

/**
 * Darstellungs-Variante der Editor-Hülle (RdModelEditorShell), per provide/inject gesetzt.
 * Ohne Provider zeigt ModelEditorBase weiterhin die alte Karte (z. B. MealPlan-Editor im Wochenplan, Rezept-Editor).
 */
export type RdEditorShellContext = {
    variant: 'page' | 'panel' | 'dialog',
    /** wird nach erfolgreichem Zusammenführen aus der Gefahrenzone aufgerufen */
    onMerged?: () => void,
}

export const RD_EDITOR_SHELL = Symbol('rdEditorShell') as InjectionKey<RdEditorShellContext>

/**
 * Tabellenspalten eines Modells ohne die Aktionsspalte (die zeichnet die neue Liste selbst)
 */
export function dataHeaders(genericModel: GenericModel): { title: string, key: string, align?: string }[] {
    return (genericModel.getTableHeaders() as any[]).filter(h => h.key != 'action')
}

/**
 * Zellwert als Text (für die mobile Liste und einfache Tabellenzellen)
 */
export function cellText(item: any, key: string, t: (k: string) => string): string {
    const value = getNestedProperty(item, key)
    if (value === null || value === undefined || value === '') {
        return ''
    }
    if (value instanceof Date) {
        return DateTime.fromJSDate(value).toLocaleString(DateTime.DATETIME_SHORT)
    }
    if (typeof value === 'boolean') {
        return value ? t('Yes') : t('No')
    }
    if (Array.isArray(value)) {
        return value.map(v => (typeof v === 'object' && v != null) ? (v.name ?? v.label ?? '') : v).filter(v => v !== '').join(', ')
    }
    if (typeof value === 'object') {
        return value.name ?? value.label ?? ''
    }
    return String(value)
}
