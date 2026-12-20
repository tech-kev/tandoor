import {createApp} from "vue";
import {createRouter, createWebHistory} from 'vue-router'
import {createPinia} from 'pinia'
// @ts-ignore
import App from './Tandoor.vue'

import vuetify from "@/vuetify";
import mavonEditor from 'mavon-editor'
import 'mavon-editor/dist/css/index.css'
import 'vite/modulepreload-polyfill';
import {createRulesPlugin} from 'vuetify/labs/rules'

import {setupI18n} from "@/i18n";
import MealPlanPage from "@/pages/MealPlanPage.vue";
import {TANDOOR_PLUGINS, TandoorPlugin} from "@/types/Plugins.ts";
import {setupChunkReloadRecovery} from "@/utils/chunk_reload_utils";

let routes = [
    {path: '/', component: () => import("@/pages/StartPage.vue"), name: 'StartPage'},
    // auth related views
    // redesign: Konto-Seiten im neuen Layout (Logik wie in pages/account/*), eigener Markenkopf statt alter App-Leiste
    {path: '/account/login', component: () => import("@/pages/redesign/account/LoginPage.vue"), name: 'LoginPage' , meta: {title: 'Login', rdOwnHeader: true}},
    {path: '/account/signup', component: () => import("@/pages/redesign/account/SignUpPage.vue"), name: 'SignUpPage' , meta: {title: 'SignUp', rdOwnHeader: true}},
    {path: '/account/social-signup/', component: () => import("@/pages/redesign/account/SocialSignupPage.vue"), name: 'SocialSignupPage' , meta: {title: 'SignUp', rdOwnHeader: true}},
    {path: '/account/password-reset', component: () => import("@/pages/redesign/account/PasswordResetPage.vue"), name: 'PasswordResetPage' , meta: {title: 'PasswordReset', rdOwnHeader: true}},
    {path: '/account/email-confirm', component: () => import("@/pages/redesign/account/EmailConfirmPage.vue"), name: 'EmailConfirmPage' , meta: {title: 'EmailConfirmation', rdOwnHeader: true}},

    {path: '/search', redirect: {name: 'StartPage'}},
    {path: '/test', component: () => import("@/pages/TestPage.vue"), name: 'view_test'},
    {path: '/welcome', component: () => import("@/pages/WelcomePage.vue"), name: 'WelcomePage', meta: {title: 'Welcome'}},
    {path: '/household-setup', component: () => import("@/pages/HouseholdPage.vue"), name: 'HouseholdPage', meta: {title: 'Household'}},
    {path: '/help', component: () => import("@/pages/HelpPage.vue"), name: 'HelpPage', meta: {title: 'Help'}},

    //{path: '/settings/:page', component: SettingsPage, name: 'view_settings_page', props: true},
    {path: '/advanced-search', component: () => import("@/pages/SearchPage.vue"), name: 'SearchPage', meta: {title: 'Search'}},
    {path: '/shopping', component: () => import("@/pages/ShoppingListPage.vue"), name: 'ShoppingListPage', meta: {title: 'Shopping_list', rdOwnHeader: true}},
    {path: '/mealplan', component: MealPlanPage, name: 'MealPlanPage', meta: {title: 'Meal_Plan'}},
    {path: '/books', component: () => import("@/pages/BooksPage.vue"), name: 'BooksPage', meta: {title: 'Books'}},
    {path: '/book/:bookId', component: () => import("@/pages/BookViewPage.vue"), name: 'BookViewPage', props: true, meta: {title: 'Book'}},
    {path: '/recipe/import', component: () => import("@/pages/RecipeImportPage.vue"), name: 'RecipeImportPage', meta: {title: 'Import'}},

    {path: '/recipe/:id', component: () => import("@/pages/RecipeViewPage.vue"), name: 'RecipeViewPage', props: true, meta: {title: 'Recipe'}},
    {path: '/view/recipe/:id', redirect: {name: 'RecipeViewPage'}}, // old Tandoor v1 url pattern

    // redesign: Datenbank-Listen und -Übersicht im neuen Layout (Logik wie in ModelListPage/DatabasePage)
    {path: '/list/:model?', component: () => import("@/pages/redesign/DatabaseListPage.vue"), props: true, name: 'ModelListPage', meta: {rdOwnHeader: true}},
    {path: '/edit/:model/:id?', component: () => import("@/pages/ModelEditPage.vue"), props: true, name: 'ModelEditPage', meta: {title: 'Edit'}},
    {path: '/delete/:model/:id?', component: () => import("@/pages/ModelDeletePage.vue"), props: true, name: 'ModelDeletePage', meta: {title: 'Delete'}},
    {path: '/database', component: () => import("@/pages/redesign/DatabaseOverviewPage.vue"), props: true, name: 'DatabasePage', meta: {title: 'Database', rdOwnHeader: true}},
    {path: '/inventory/booking', component: () => import("@/pages/InventoryBookingPage.vue"), name: 'InventoryBookingPage', meta: {title: 'InventoryBooking'}},

    {path: '/ingredient-editor', component: () => import("@/pages/IngredientEditorPage.vue"), name: 'IngredientEditorPage', meta: {title: 'Ingredient Editor'}},
    {path: '/property-editor', component: () => import("@/pages/PropertyEditorPage.vue"), name: 'PropertyEditorPage', meta: {title: 'Property_Editor'}},
    {path: '/pantry', component: () => import("@/pages/PantryPage.vue"), name: 'PantryPage', meta: {title: 'Pantry'}},

    {path: '/space-setup', component: () => import("@/pages/SpaceSetupPage.vue"), name: 'SpaceSetupPage'},

    {path: '/:pathMatch(.*)*', component: () => import("@/pages/404Page.vue"), name: '404Page', meta: {title: 'NotFound'}},
]

let settings = {
    path: '/settings', component: () => import("@/pages/SettingsPage.vue"), name: 'SettingsPage', redirect: '/settings/profile',
    children: [
        {path: 'profile', component: () => import("@/components/settings/ProfileSettings.vue"), name: 'ProfileSettings', meta: {title: 'Settings'}},
        {path: 'account', component: () => import("@/components/settings/AccountSettings.vue"), name: 'AccountSettings', meta: {title: 'Settings'}},
        {path: 'cosmetic', component: () => import("@/components/settings/CosmeticSettings.vue"), name: 'CosmeticSettings', meta: {title: 'Settings'}},
        {path: 'shopping', component: () => import("@/components/settings/ShoppingSettings.vue"), name: 'ShoppingSettings', meta: {title: 'Settings'}},
        {path: 'meal-plan', component: () => import("@/components/settings/MealPlanSettings.vue"), name: 'MealPlanSettings', meta: {title: 'Settings'}},
        {path: 'search', component: () => import("@/components/settings/SearchSettings.vue"), name: 'SearchSettings', meta: {title: 'Settings'}},
        {path: 'space', component: () => import("@/components/settings/SpaceSettings.vue"), name: 'SpaceSettings', meta: {title: 'Settings'}},
        {path: 'open-data-import', component: () => import("@/components/settings/OpenDataImportSettings.vue"), name: 'OpenDataImportSettings', meta: {title: 'Settings'}},
        {path: 'export', component: () => import("@/components/settings/ExportDataSettings.vue"), name: 'ExportDataSettings', meta: {title: 'Settings'}},
        {path: 'api', component: () => import("@/components/settings/ApiSettings.vue"), name: 'ApiSettings', meta: {title: 'Settings'}},
    ], meta: {title: 'Settings'}
}

// load plugin routes into routing table
TANDOOR_PLUGINS.forEach(plugin => {
    routes = routes.concat(plugin.routes)

    if(plugin.settingRoutes){
        settings.children = settings.children.concat(plugin.settingRoutes)
    }
})

routes.push(settings)

const router = createRouter({
    history: createWebHistory(),
    routes,
})

// redesign: the generic editor page has its own header (and no tab bar on mobile) for all models except the recipe editor
router.beforeEach((to) => {
    if (to.name == 'ModelEditPage' && String(to.params.model ?? '').toLowerCase() != 'recipe') {
        to.meta.rdOwnHeader = true
        to.meta.rdHideTabBar = true
    }
})

// reload the target page when a lazy loaded route chunk is missing (e.g. after a new deployment)
setupChunkReloadRecovery(router)

let i18n = setupI18n()

const app = createApp(App)

app.use(createPinia())
app.use(vuetify)
app.use(createRulesPlugin({ /* options */}, vuetify.locale))
app.use(router)
app.use(i18n)
app.use(mavonEditor) // TODO only use on pages that need it

app.mount('#app')
