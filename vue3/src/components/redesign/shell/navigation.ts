import type {RouteLocationNormalizedLoaded} from "vue-router";

export type MainSection = 'recipes' | 'search' | 'mealplan' | 'shopping' | 'books' | null

/**
 * maps the current route to the highlighted entry of the main navigation (header / bottom navigation)
 */
export function activeMainSection(route: RouteLocationNormalizedLoaded): MainSection {
    switch (route.name) {
        case 'StartPage':
        case 'RecipeViewPage':
        case 'CookModePage':
        case 'RecipeEditPage':
        case 'RecipeImportPage':
            return 'recipes'
        case 'SearchPage':
            return 'search'
        case 'MealPlanPage':
            return 'mealplan'
        case 'ShoppingListPage':
            return 'shopping'
        case 'BooksPage':
        case 'BookViewPage':
            return 'books'
        default:
            return null
    }
}
