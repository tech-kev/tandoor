<template>
    <div class="rd-root rd-start" :class="{'rd-start--desk': lgAndUp}">
        <!-- Kopf: Datum, Begrüßung, (mobil) Avatar + Suchfeld -->
        <header class="rd-start__head">
            <div class="rd-start__greeting">
                <span class="rd-meta">{{ dateLabel }}</span>
                <h1 :class="lgAndUp ? 'rd-h1-desktop' : 'rd-h1'">{{ $t('rd_StartGreeting') }}</h1>
            </div>
            <rd-user-menu v-if="!lgAndUp" :size="44" :exclude="['SearchPage', 'MealPlanPage', 'ShoppingListPage']" class="d-print-none"></rd-user-menu>

            <div class="rd-start__search d-print-none" role="search">
                <a :href="router.resolve({name: 'SearchPage'}).href" class="rd-start__search-link rd-focus" @click.prevent="openSearch(false)">
                    <rd-icon name="search" :size="20" class="rd-start__search-icon"></rd-icon>
                    <span class="rd-start__search-text">{{ $t('rd_SearchPlaceholder') }}</span>
                </a>
                <button type="button" class="rd-start__filter rd-focus" :aria-label="$t('rd_OpenSearchFilters')" @click="openSearch(true)">
                    <rd-icon name="sliders" :size="20"></rd-icon>
                </button>
            </div>
        </header>

        <!-- leerer Space: erstes Rezept erstellen oder importieren -->
        <section class="rd-start__empty" v-if="totalRecipes == 0" aria-labelledby="rd-start-empty">
            <h2 class="rd-section-title" id="rd-start-empty">{{ $t('rd_GetStarted') }}</h2>
            <div class="rd-start__empty-grid">
                <router-link :to="{name: 'ModelEditPage', params: {model: 'Recipe'}}" class="rd-card-lg rd-start__empty-card rd-focus">
                    <span class="rd-start__empty-icon rd-start__empty-icon--accent"><rd-icon name="pencil" :size="22"></rd-icon></span>
                    <span class="rd-start__empty-text">
                        <span class="rd-start__empty-title">{{ $t('Create Recipe') }}</span>
                        <span class="rd-meta">{{ $t('CreateFirstRecipe') }}</span>
                    </span>
                    <rd-icon name="chevron-right" :size="20" class="rd-start__chev"></rd-icon>
                </router-link>
                <router-link :to="{name: 'RecipeImportPage', params: {}}" class="rd-card-lg rd-start__empty-card rd-focus">
                    <span class="rd-start__empty-icon rd-start__empty-icon--green"><rd-icon name="download" :size="22"></rd-icon></span>
                    <span class="rd-start__empty-text">
                        <span class="rd-start__empty-title">{{ $t('Import') }}</span>
                        <span class="rd-meta">{{ $t('ImportFirstRecipe') }}</span>
                    </span>
                    <rd-icon name="chevron-right" :size="20" class="rd-start__chev"></rd-icon>
                </router-link>
            </div>
        </section>

        <!-- Heute im Plan + Stöbern (Desktop nebeneinander; mobil per CSS-order: Plan, Zuletzt angesehen, Stöbern wie im Design) -->
        <div class="rd-start__top" v-if="showMealPlan || totalRecipes != 0">
            <rd-today-plan v-if="showMealPlan" class="rd-start__plan"></rd-today-plan>

            <section class="rd-start__browse" aria-labelledby="rd-start-browse" v-if="totalRecipes != 0">
                <h2 class="rd-section-title" id="rd-start-browse">{{ $t('rd_Browse') }}</h2>
                <div class="rd-start__tiles">
                    <router-link v-for="tile in browseTiles" :key="tile.key" :to="tile.to" class="rd-start__tile rd-focus" :class="`rd-start__tile--${tile.color}`">
                        <rd-icon :name="tile.icon" :size="24" class="rd-start__tile-icon"></rd-icon>
                        <span>{{ tile.label }}</span>
                    </router-link>
                </div>
            </section>
        </div>

        <!-- Rezeptreihen (Zuletzt angesehen zuerst, danach die bisherigen Reihen der alten Startseite) -->
        <template v-if="totalRecipes > 0">
            <rd-recipe-row mode="recent" :skeletons="4" class="rd-start__recent"></rd-recipe-row>
            <rd-recipe-row mode="new" v-if="totalRecipes > 10"></rd-recipe-row>
            <rd-recipe-row mode="keyword" v-if="totalRecipes > 10"></rd-recipe-row>
            <rd-recipe-row mode="random"></rd-recipe-row>
            <rd-recipe-row mode="created_by" v-if="totalRecipes > 10"></rd-recipe-row>
            <rd-recipe-row mode="rating" :skeletons="2" v-if="totalRecipes > 10"></rd-recipe-row>
            <rd-recipe-row mode="keyword" v-if="totalRecipes > 25"></rd-recipe-row>
            <rd-recipe-row mode="random" v-if="totalRecipes > 25"></rd-recipe-row>

            <div class="rd-start__all d-print-none">
                <router-link :to="{name: 'SearchPage'}" class="rd-btn rd-btn--outline rd-focus">
                    <rd-icon name="search" :size="18"></rd-icon>
                    {{ $t('View_Recipes') }}
                </router-link>
            </div>
        </template>
    </div>
</template>

<script setup lang="ts">
import {computed, onMounted, ref} from "vue";
import {useRouter} from "vue-router";
import {useDisplay} from "vuetify";
import {useI18n} from "vue-i18n";
import {DateTime} from "luxon";
import {ApiApi} from "@/openapi";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import RdIcon from "@/components/redesign/RdIcon.vue";
import RdUserMenu from "@/components/redesign/shell/RdUserMenu.vue";
import RdTodayPlan from "@/components/redesign/start/RdTodayPlan.vue";
import RdRecipeRow from "@/components/redesign/start/RdRecipeRow.vue";

/**
 * Startseite im Redesign (ersetzt `pages/StartPage.vue` in der Route `/`).
 */
const {lgAndUp} = useDisplay()
const {t, locale} = useI18n()
const router = useRouter()

/** -1 = lädt noch */
const totalRecipes = ref(-1)

const showMealPlan = computed(() => useUserPreferenceStore().deviceSettings.start_showMealPlan)

const dateLabel = computed(() => DateTime.now().setLocale(locale.value).toLocaleString({weekday: 'long', day: 'numeric', month: 'long'}))

/** Stöbern-Kacheln = Filter-Voreinstellungen für die Suche */
const browseTiles = computed(() => [
    {key: 'time', label: t('rd_Under30'), icon: 'clock', color: 'accent', to: {name: 'SearchPage', query: {maxTime: 30}}},
    {key: 'onhand', label: t('rd_AllOnHand'), icon: 'check', color: 'green', to: {name: 'SearchPage', query: {makenow: 'true'}}},
    {key: 'books', label: t('rd_MyBooks'), icon: 'book', color: 'purple', to: {name: 'BooksPage'}},
    {key: 'fav', label: t('rd_Favorites'), icon: 'star', color: 'yellow', to: {name: 'SearchPage', query: {sortOrder: '-times_cooked'}}},
])

onMounted(() => {
    new ApiApi().apiRecipeList({pageSize: 1}).then((r) => {
        totalRecipes.value = r.count
    })
})

/** öffnet die Suche, setzt dort den Fokus ins Suchfeld bzw. öffnet die Filter */
function openSearch(filters: boolean) {
    router.push({name: 'SearchPage', state: filters ? {rdOpenFilters: true} : {rdFocusSearch: true}})
}
</script>

<style scoped>
.rd-start {
    padding: 24px 24px 32px;
    display: flex;
    flex-direction: column;
    gap: 32px;
}

.rd-start--desk {
    max-width: 1280px;
    margin: 0 auto;
    padding: 32px 32px 64px;
    gap: 40px;
}

/* Kopf */
.rd-start__head {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 24px 16px;
}

.rd-start__greeting {
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.rd-start__search {
    grid-column: 1 / -1;
    height: 52px;
    border-radius: 16px;
    background: var(--surface);
    box-shadow: var(--shadow);
    display: flex;
    align-items: center;
}

.rd-start--desk .rd-start__head {
    grid-template-columns: minmax(0, 1fr) minmax(360px, 480px);
    align-items: end;
}

.rd-start--desk .rd-start__search {
    grid-column: auto;
    height: 56px;
}

.rd-start__search-link {
    flex: 1;
    height: 100%;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 0 0 0 16px;
    text-decoration: none;
    border-radius: 16px;
    min-width: 0;
}

.rd-start__search-icon {
    color: var(--ink2);
    flex: none;
}

.rd-start__search-text {
    font-size: 16px;
    font-weight: 500;
    color: var(--ink3);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.rd-start__filter {
    width: 48px;
    height: 48px;
    margin-right: 2px;
    border: 0;
    background: none;
    color: var(--ink2);
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 14px;
    cursor: pointer;
    flex: none;
}

.rd-start__filter:hover {
    background: var(--bg);
}

/* Reihenfolge mobil: Kopf, Plan, Zuletzt angesehen, Stöbern, weitere Reihen */
.rd-start > * {
    order: 5;
}

.rd-start__head {
    order: 0;
}

.rd-start__empty {
    order: 1;
}

.rd-start__top {
    display: contents;
}

.rd-start__plan {
    order: 2;
}

.rd-start__recent {
    order: 3;
}

.rd-start__browse {
    order: 4;
}

.rd-start--desk .rd-start__top {
    order: 2;
}

.rd-start__all {
    order: 6 !important;
}

.rd-start--desk .rd-start__top {
    display: grid;
    grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
    align-items: start;
    gap: 32px;
}

.rd-start--desk :deep(.rd-today__photo) {
    aspect-ratio: 2 / 1;
}

.rd-start--desk .rd-start__top > :only-child {
    grid-column: 1 / -1;
}

.rd-start__browse {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.rd-start__tiles {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
}

.rd-start__tile {
    height: 88px;
    border-radius: 20px;
    padding: 16px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    font-size: 14px;
    font-weight: 700;
    color: var(--ink) !important;
    text-decoration: none;
    transition: transform .15s ease;
}

.rd-start__tile:hover {
    transform: translateY(-1px);
}

.rd-start--desk .rd-start__tile {
    height: 120px;
    padding: 20px;
    font-size: 16px;
}

.rd-start__tile--accent {
    background: var(--accent-soft);
}

.rd-start__tile--accent .rd-start__tile-icon {
    color: var(--accent-ink);
}

.rd-start__tile--green {
    background: var(--green-soft);
}

.rd-start__tile--green .rd-start__tile-icon {
    color: var(--green-ink);
}

.rd-start__tile--purple {
    background: var(--purple-soft);
}

.rd-start__tile--purple .rd-start__tile-icon {
    color: var(--purple-ink);
}

.rd-start__tile--yellow {
    background: var(--yellow-soft);
}

.rd-start__tile--yellow .rd-start__tile-icon {
    color: var(--yellow-ink);
}

/* leerer Space */
.rd-start__empty {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.rd-start__empty-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 12px;
}

.rd-start__empty-card {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 20px;
    text-decoration: none;
    color: var(--ink) !important;
}

.rd-start__empty-icon {
    width: 48px;
    height: 48px;
    border-radius: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex: none;
}

.rd-start__empty-icon--accent {
    background: var(--accent-soft);
    color: var(--accent-ink);
}

.rd-start__empty-icon--green {
    background: var(--green-soft);
    color: var(--green-ink);
}

.rd-start__empty-text {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
}

.rd-start__empty-title {
    font-size: 16px;
    font-weight: 700;
}

.rd-start__chev {
    color: var(--ink3);
    flex: none;
}

.rd-start__all {
    display: flex;
    justify-content: center;
}
</style>
