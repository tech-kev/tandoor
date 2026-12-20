<template>
    <div class="rd-root rd-search" :class="{'rd-search--desk': lgAndUp}">
        <!-- Kopf: Titel und Suchfeld -->
        <header class="rd-search__head">
            <h1 :class="lgAndUp ? 'rd-h1-desktop' : 'rd-h1'">{{ $t('rd_NavSearch') }}</h1>
            <form class="rd-search__field" role="search" @submit.prevent="submitQuery()">
                <rd-icon name="search" :size="20" class="rd-search__field-icon"></rd-icon>
                <label for="rd-search-input" class="rd-sr-only">{{ $t('rd_SearchLabel') }}</label>
                <input id="rd-search-input" ref="inputEl" v-model="query" type="search" enterkeyhint="search" autocomplete="off"
                       :placeholder="$t('rd_SearchPlaceholder')" @blur="onBlur()">
                <v-progress-circular v-if="loading" indeterminate :size="18" :width="2" class="rd-search__spinner" aria-hidden="true"></v-progress-circular>
                <button v-if="query" type="button" class="rd-search__field-btn rd-focus" :aria-label="$t('rd_ClearSearch')" @click="clearQuery()">
                    <rd-icon name="x" :size="18"></rd-icon>
                </button>
                <button type="button" class="rd-search__field-btn rd-focus d-print-none" @click="filterSheet = true"
                        :aria-label="activeFilterCount > 0 ? `${$t('rd_AllFilters')} (${$t('rd_FiltersActive', {count: activeFilterCount})})` : $t('rd_AllFilters')">
                    <rd-icon name="sliders" :size="20"></rd-icon>
                    <span class="rd-search__badge rd-num" v-if="activeFilterCount > 0" aria-hidden="true">{{ activeFilterCount }}</span>
                </button>
            </form>
        </header>

        <!-- Schnellfilter -->
        <div class="rd-search__chips d-print-none" :class="lgAndUp ? 'rd-search__chips--wrap' : 'rd-scroll-x'" role="group" :aria-label="$t('rd_QuickFilters')">
            <button v-for="chip in quickFilters" :key="chip.key" type="button" class="rd-search__chip rd-focus" :class="{'rd-search__chip--on': chip.active}"
                    :aria-pressed="chip.active" @click="toggleQuickFilter(chip)">
                {{ chip.label }}
            </button>
            <button type="button" class="rd-search__chip rd-search__chip--more rd-focus" @click="filterSheet = true" v-if="lgAndUp">
                <rd-icon name="sliders" :size="16"></rd-icon>
                {{ $t('rd_AllFilters') }}
                <span class="rd-search__chip-count rd-num" v-if="activeFilterCount > 0">{{ activeFilterCount }}</span>
            </button>
        </div>

        <!-- letzte Suchen -->
        <section class="rd-search__recent d-print-none" v-if="!query && recentSearches.length > 0" aria-labelledby="rd-search-recent">
            <div class="rd-search__section-head">
                <h2 class="rd-section-title" id="rd-search-recent">{{ $t('rd_RecentSearches') }}</h2>
                <button type="button" class="rd-search__clear rd-focus" @click="recentSearches = []">{{ $t('Clear') }}</button>
            </div>
            <div class="rd-search__recent-list">
                <button v-for="r in recentSearches" :key="r" type="button" class="rd-search__recent-btn rd-focus" @click="useRecentSearch(r)">
                    <rd-icon name="history" :size="16" class="rd-search__recent-icon"></rd-icon>
                    {{ r }}
                </button>
            </div>
        </section>

        <!-- Ergebnisse -->
        <section class="rd-search__results" aria-labelledby="rd-search-results" :aria-busy="loading">
            <div class="rd-search__results-head">
                <div class="rd-search__results-title">
                    <template v-if="debouncedQuery">
                        <h2 class="rd-search__count" id="rd-search-results">{{ $t('rd_ResultsFor', {count: countText, query: debouncedQuery}) }}</h2>
                    </template>
                    <template v-else>
                        <h2 class="rd-section-title" id="rd-search-results">{{ listHead.title }}</h2>
                        <span class="rd-meta">{{ listHead.sub }}</span>
                    </template>
                </div>
                <div class="rd-search__tools d-print-none">
                    <button type="button" class="rd-search__tool rd-focus" :class="{'rd-search__tool--on': selectMode}" :aria-pressed="selectMode"
                            v-if="view != 'table'" @click="toggleSelectMode()">
                        <rd-icon name="check" :size="18"></rd-icon>
                        <span v-if="lgAndUp">{{ $t('Select') }}</span>
                        <span class="rd-sr-only" v-else>{{ $t('Select') }}</span>
                    </button>
                    <div class="rd-search__views" role="radiogroup" :aria-label="$t('View')">
                        <button v-for="v in viewOptions" :key="v.value" type="button" role="radio" class="rd-search__view rd-focus"
                                :class="{'rd-search__view--on': view == v.value}" :aria-checked="view == v.value" :aria-label="v.title" :title="v.title"
                                @click="view = v.value">
                            <rd-icon :name="v.icon" :size="18"></rd-icon>
                        </button>
                    </div>
                </div>
            </div>

            <!-- Liste (Design) -->
            <div class="rd-search__list" v-if="view == 'list' && recipes.length > 0">
                <rd-search-result-row v-for="r in recipes" :key="r.id" :recipe="r" :show-on-hand="filters.makenow.modelValue == 'true'"
                                      :selectable="selectMode" :selected="isSelected(r)" @toggle="toggleSelected(r)" @open="rememberQuery()"></rd-search-result-row>
            </div>

            <!-- Karten -->
            <div class="rd-search__grid" v-if="view == 'grid' && recipes.length > 0">
                <template v-for="r in recipes" :key="r.id">
                    <rd-search-result-row v-if="selectMode" :recipe="r" selectable :selected="isSelected(r)" @toggle="toggleSelected(r)"
                                          class="rd-search__grid-select"></rd-search-result-row>
                    <rd-recipe-tile v-else :recipe="r" fluid></rd-recipe-tile>
                </template>
            </div>

            <!-- Tabelle (bestehende Tabellenansicht mit Mehrfachauswahl) -->
            <div class="rd-card rd-search__table" v-if="view == 'table' && recipes.length > 0">
                <v-data-table-server
                    v-model="selectedItems"
                    return-object
                    @update:options="searchRecipes"
                    :loading="loading"
                    :items="recipes"
                    :headers="tableHeaders"
                    :page="page"
                    :items-per-page="pageSize"
                    :items-length="tableItemCount"
                    @click:row="handleRowClick"
                    disable-sort
                    show-select
                    hide-default-footer
                >
                    <template #item.image="{item}">
                        <v-avatar :image="item.image" size="x-large" class="mt-1 mb-1" v-if="item.image"></v-avatar>
                        <v-avatar color="primary" variant="tonal" size="x-large" class="mt-1 mb-1" v-else>
                            <random-icon></random-icon>
                        </v-avatar>
                    </template>

                    <template #item.keywords="{item}">
                        <keywords-bar :keywords="item.keywords"></keywords-bar>
                    </template>

                    <template #item.action="{item}">
                        <recipe-context-menu :recipe="item"></recipe-context-menu>
                    </template>
                </v-data-table-server>
            </div>

            <!-- Laden -->
            <div class="rd-search__list" v-if="loading && recipes.length == 0" aria-hidden="true">
                <div class="rd-search__skeleton" v-for="n in 4" :key="n">
                    <span class="rd-search__skeleton-tile"></span>
                    <span class="rd-search__skeleton-lines"><span></span><span></span></span>
                </div>
            </div>

            <!-- nichts gefunden -->
            <div class="rd-card rd-search__none" v-if="!loading && recipes.length == 0">
                <span class="rd-search__none-title">{{ $t('rd_NothingFound') }}</span>
                <span class="rd-meta">{{ $t('rd_NothingFoundHint') }}</span>
                <div class="rd-search__none-actions">
                    <button type="button" class="rd-btn rd-btn--outline rd-focus" v-if="activeFilterCount > 0 || query" @click="reset()">{{ $t('Reset') }}</button>
                    <router-link :to="{name: 'RecipeImportPage'}" class="rd-btn rd-btn--primary rd-focus">{{ $t('Import Recipe') }}</router-link>
                </div>
            </div>

            <!-- Seiten bzw. neu würfeln -->
            <div class="rd-search__paging d-print-none" v-if="recipes.length > 0">
                <v-pagination v-model="page" :length="pageCount" v-if="filters['sortOrder'].modelValue != 'random' && pageCount > 1"
                              @update:modelValue="searchRecipes({page: page})" density="comfortable" :total-visible="lgAndUp ? 7 : 5" rounded="lg"></v-pagination>
                <button type="button" class="rd-btn rd-btn--outline rd-focus" v-if="filters['sortOrder'].modelValue == 'random'" @click="searchRecipes({page: 1})">
                    <rd-icon name="refresh" :size="18"></rd-icon>
                    {{ $t('Random Recipes') }}
                </button>
            </div>
        </section>

        <!-- Leiste für die Mehrfachauswahl -->
        <div class="rd-search__selbar d-print-none" v-if="selectMode || selectedItems.length > 0" role="region" :aria-label="$t('rd_SelectedCount', {count: selectedItems.length})">
            <span class="rd-search__selcount rd-num" aria-live="polite">
                <span v-if="lgAndUp">{{ $t('rd_SelectedCount', {count: selectedItems.length}) }}</span>
                <template v-else>
                    <span class="rd-search__selpill" aria-hidden="true">{{ selectedItems.length }}</span>
                    <span class="rd-sr-only">{{ $t('rd_SelectedCount', {count: selectedItems.length}) }}</span>
                </template>
            </span>
            <button type="button" class="rd-search__selbtn rd-focus" @click="selectAllOnPage()" v-if="view != 'table'">{{ $t('SelectAll') }}</button>
            <button type="button" class="rd-search__selbtn rd-focus" :disabled="selectedItems.length == 0" @click="batchEditDialog = true">
                <rd-icon name="pencil" :size="16"></rd-icon>
                <span>{{ $t('BatchEdit') }}</span>
            </button>
            <button type="button" class="rd-search__selbtn rd-search__selbtn--danger rd-focus" :disabled="selectedItems.length == 0" @click="batchDeleteDialog = true">
                <rd-icon name="trash" :size="16"></rd-icon>
                <span>{{ $t('Delete_All') }}</span>
            </button>
            <button type="button" class="rd-search__selbtn rd-search__selbtn--icon rd-focus" :aria-label="$t('rd_EndSelection')" @click="endSelection()">
                <rd-icon name="x" :size="18"></rd-icon>
            </button>
        </div>

        <!-- erweiterte Filter: mobil Bottom-Sheet, Desktop Dialog -->
        <component :is="lgAndUp ? VDialog : VBottomSheet" v-model="filterSheet" :max-width="lgAndUp ? 640 : undefined" scrollable>
            <div class="rd-root rd-filter">
                <div class="rd-filter__head">
                    <h2 class="rd-section-title">{{ $t('rd_AllFilters') }}</h2>
                    <button type="button" class="rd-icon-btn rd-focus rd-filter__close" :aria-label="$t('Close')" @click="filterSheet = false">
                        <rd-icon name="x" :size="20"></rd-icon>
                    </button>
                </div>
                <div class="rd-filter__body">
                    <v-form :disabled="loading">
                        <div v-for="filter in Object.values(filters)" :key="filter.id">
                            <template v-if="filter.enabled">
                                <component :="getPropsFromFilter(filter)" :is="filter.is" density="compact" v-model:modelValue="filter.modelValue">
                                    <template #append>
                                        <v-btn icon="fa-solid fa-times" size="small" variant="plain" :aria-label="$t('Remove')"
                                               @click="filter.enabled = false; filter.modelValue = filter.default"></v-btn>
                                    </template>
                                </component>
                            </template>
                        </div>

                        <v-divider class="mt-2 mb-4"></v-divider>

                        <v-autocomplete :items="availableFilters"
                                        @update:model-value="(item:string) =>{ filters[item].enabled = true; nextTick(() => {addFilterSelect = null})}" density="compact"
                                        :label="$t('AddFilter')" v-model="addFilterSelect"></v-autocomplete>

                        <v-model-select model="CustomFilter" v-model="selectedCustomFilter" density="compact" :label="$t('SavedSearch')">
                            <template #append>
                                <v-btn icon="fa-solid fa-upload" color="warning" :disabled="selectedCustomFilter == null" :aria-label="$t('rd_LoadSavedSearch')"
                                       :title="$t('rd_LoadSavedSearch')" @click="loadSelectedCustomFilter()"></v-btn>
                                <v-btn icon="$save" class="ms-1" color="save" :aria-label="$t('rd_SaveSearch')" :title="$t('rd_SaveSearch')" @click="saveCustomFilter()"></v-btn>
                            </template>
                        </v-model-select>
                    </v-form>
                    <v-select :label="$t('PerPage')" v-model="pageSize" :items="[10,25,50,100]" density="compact" hide-details></v-select>
                </div>
                <div class="rd-filter__foot">
                    <button type="button" class="rd-btn rd-btn--outline rd-focus" @click="reset()">
                        <rd-icon name="refresh" :size="18"></rd-icon>
                        {{ $t('Reset') }}
                    </button>
                    <button type="button" class="rd-btn rd-btn--primary rd-focus rd-filter__apply" @click="applyFilters()">
                        <rd-icon name="search" :size="18"></rd-icon>
                        {{ $t('rd_ShowResults') }}
                    </button>
                </div>
            </div>
        </component>

        <v-dialog v-model="dialog" max-width="480">
            <v-card>
                <v-closable-card-title :title="$t('SavedSearch')" v-model="dialog"></v-closable-card-title>
                <v-card-text>
                    <v-text-field :label="$t('Name')" v-model="newFilterName"></v-text-field>
                </v-card-text>
                <v-card-actions>
                    <v-btn prepend-icon="$create" color="create" @click="createCustomFilter()">{{ $t('Create') }}</v-btn>
                </v-card-actions>
            </v-card>
        </v-dialog>

        <batch-delete-dialog :items="selectedItems" model="Recipe" v-model="batchDeleteDialog" activator="model" @change="searchRecipes({page: 1})"></batch-delete-dialog>
        <batch-edit-recipe-dialog :items="selectedItems as any" v-model="batchEditDialog" activator="model" @change="searchRecipes({page: page})"></batch-edit-recipe-dialog>
    </div>
</template>

<script setup lang="ts">

/**
 * Suche im Redesign (ersetzt `pages/SearchPage.vue` in der Route `/advanced-search`).
 * Die Such- und Filterlogik (URL-State über useRouteQuery, Parameter = Filter-IDs für apiRecipeList, gespeicherte Suchen)
 * ist aus `pages/SearchPage.vue` übernommen. Neu: Schnellfilter, letzte Suchen, Listenansicht, Auswahlleiste und
 * clientseitige Filter für Gesamtzeit und halbe Sterne (die API kennt beides nicht).
 */
import {computed, markRaw, nextTick, onMounted, ref, toRaw, watch} from "vue";
import {ApiApi, ApiRecipeListRequest, CustomFilter, RecipeOverview} from "@/openapi";
import {useI18n} from "vue-i18n";
import {ErrorMessageType, useMessageStore} from "@/stores/MessageStore";
import {VDateInput} from 'vuetify/labs/VDateInput'
import RecipeContextMenu from "@/components/inputs/RecipeContextMenu.vue";
import {useRouter} from "vue-router";
import KeywordsBar from "@/components/display/KeywordsBar.vue";
import {VDataTableUpdateOptions} from "@/vuetify";
import VClosableCardTitle from "@/components/dialogs/VClosableCardTitle.vue";
import {useDisplay} from "vuetify";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import {useRouteQuery} from "@vueuse/router";
import {useStorage} from "@vueuse/core";
import {boolOrUndefinedTransformer, numberOrUndefinedTransformer, routeQueryDateTransformer, toNumberArray} from "@/utils/utils";
import {useDebouncedSearch} from "@/composables/useDebouncedSearch";
import RandomIcon from "@/components/display/RandomIcon.vue";
import {VBottomSheet, VDialog, VNumberInput, VSelect} from "vuetify/components";
import RatingField from "@/components/inputs/RatingField.vue";
import BatchDeleteDialog from "@/components/dialogs/BatchDeleteDialog.vue";
import {EditorSupportedTypes} from "@/types/Models.ts";
import BatchEditRecipeDialog from "@/components/dialogs/BatchEditRecipeDialog.vue";
import VModelSelect from "@/components/inputs/VModelSelect.vue";
import {DateTime} from "luxon";
import RdIcon from "@/components/redesign/RdIcon.vue";
import RdRecipeTile from "@/components/redesign/start/RdRecipeTile.vue";
import RdSearchResultRow from "@/components/redesign/search/RdSearchResultRow.vue";
import {totalMinutes} from "@/components/redesign/start/recipeFormat";

const {t} = useI18n()
const router = useRouter()
const {mdAndUp, lgAndUp} = useDisplay()

const {inputValue: query, debouncedValue: debouncedQuery, signal, flush: flushQuery, reset: resetQuery} = useDebouncedSearch({routeQueryKey: 'query'})
const page = useRouteQuery('page', 1, {transform: Number})
const pageSize = useRouteQuery('pageSize', useUserPreferenceStore().deviceSettings.search_itemsPerPage, {transform: Number})

/** Ansicht pro Gerät: Liste (Design), Karten oder Tabelle */
type SearchView = 'list' | 'grid' | 'table'
const view = useStorage<SearchView>('TANDOOR_RD_SEARCH_VIEW', 'list')
/** letzte Suchbegriffe pro Gerät */
const recentSearches = useStorage<string[]>('TANDOOR_RD_RECENT_SEARCHES', [])
const MAX_RECENT_SEARCHES = 8
/** Obergrenze für clientseitig gefilterte Suchen (Seiten à 100 Rezepte) */
const CLIENT_FILTER_MAX_PAGES = 10

const inputEl = ref<HTMLInputElement | null>(null)
const filterSheet = ref(false)
const selectMode = ref(false)
const vegetarianKeywordId = ref<number | null>(null)

const viewOptions = computed(() => [
    {value: 'list' as SearchView, title: t('rd_ViewList'), icon: 'list'},
    {value: 'grid' as SearchView, title: t('Cards'), icon: 'grid'},
    {value: 'table' as SearchView, title: t('Table'), icon: 'table'},
])

/**
 * filters that are not yet enabled
 */
const availableFilters = computed(() => {
    let f: Array<{ value: string, title: string }> = []
    useUserPreferenceStore().deviceSettings.search_visibleFilters = []
    Object.entries(filters.value).forEach((entry) => {
        let [key, filter] = entry
        if (!filter.enabled) {
            f.push({value: filter.id, title: filter.label})
        } else {
            useUserPreferenceStore().deviceSettings.search_visibleFilters.push(filter.id)
        }
    })
    return f
})

const loading = ref(false)
const dialog = ref(false)
const addFilterSelect = ref<string | null>(null)
const hasFiltersApplied = ref(false)

const tableHeaders = computed(() => {
    let headers = [
        {title: t('Image'), width: '1%', noBreak: true, key: 'image',},
        {title: t('Name'), key: 'name',},
    ] as Array<Record<string, any>>
    if (mdAndUp.value) {
        headers.push({title: t('Keywords'), key: 'keywords',},)
    }
    headers.push({title: t('Actions'), key: 'action', width: '1%', noBreak: true, align: 'end'},)

    return headers
})

const tableItemCount = ref(0)
const pageCount = computed(() => Math.ceil(tableItemCount.value / pageSize.value))

const recipes = ref([] as RecipeOverview[])
const selectedCustomFilter = ref<null | CustomFilter>(null)
const newFilterName = ref('')

const selectedItems = ref([] as EditorSupportedTypes[])
const batchDeleteDialog = ref(false)
const batchEditDialog = ref(false)

/** Anzahl aktiver erweiterter Filter (für Badge am Filter-Button) */
const activeFilterCount = computed(() => Object.values(filters.value).filter(f => !isFilterDefaultValue(f)).length)

const countText = computed(() => t('rd_RecipeCount', tableItemCount.value))

const listHead = computed(() => {
    if (filters.value.makenow.modelValue == 'true') {
        return {title: t('rd_CanCookNow'), sub: t('rd_CanCookNowSub')}
    }
    if (activeFilterCount.value > 0) {
        return {title: t('rd_Suggestions'), sub: `${t('rd_SuggestionsSub')} ${loading.value ? '' : countText.value}`}
    }
    return {title: t('AllRecipes'), sub: loading.value ? '' : countText.value}
})

// -------------------------------------------
// ------------- Schnellfilter ---------------
// -------------------------------------------

type QuickFilter = { key: string, label: string, active: boolean, set: (on: boolean) => void }

const quickFilters = computed(() => {
    const f = filters.value
    const list = [
        {key: 'makenow', label: t('rd_AllOnHand'), active: f.makenow.modelValue == 'true', set: (on: boolean) => f.makenow.modelValue = on ? 'true' : 'false'},
        {key: 'time', label: t('rd_Under30'), active: f.maxTime.modelValue == 30, set: (on: boolean) => f.maxTime.modelValue = on ? 30 : undefined},
    ] as QuickFilter[]
    if (vegetarianKeywordId.value != null) {
        const id = vegetarianKeywordId.value
        const current = (f.keywords.modelValue ?? []) as number[]
        list.push({
            key: 'veg', label: t('rd_Vegetarian'), active: current.includes(id),
            set: (on: boolean) => f.keywords.modelValue = on ? [...current.filter(k => k != id), id] : current.filter(k => k != id),
        })
    }
    list.push({key: 'rating', label: t('rd_Rating45'), active: f.ratingGte.modelValue == 4.5, set: (on: boolean) => f.ratingGte.modelValue = on ? 4.5 : undefined})
    list.push({
        key: 'long', label: t('rd_NotCookedLately'), active: f.cookedonLte.modelValue != null,
        set: (on: boolean) => f.cookedonLte.modelValue = on ? DateTime.now().minus({days: 30}).startOf('day').toJSDate() : null,
    })
    return list
})

function toggleQuickFilter(chip: QuickFilter) {
    chip.set(!chip.active)
    enableFiltersWithValues()
    searchRecipes({page: 1})
}

/** Schlagwort „Vegetarisch“ für den Schnellfilter suchen (ohne passendes Schlagwort entfällt der Chip) */
function loadVegetarianKeyword() {
    new ApiApi().apiKeywordList({query: 'vegetar', pageSize: 10} as any).then(r => {
        const names = ['vegetarisch', 'vegetarian', 'vegetarisk', 'végétarien', 'vegetariano']
        const match = r.results.find(k => names.includes((k.name ?? '').toLowerCase())) ?? r.results.find(k => (k.name ?? '').toLowerCase().startsWith('vegetar'))
        vegetarianKeywordId.value = match?.id ?? null
    }).catch(() => {
        vegetarianKeywordId.value = null
    })
}

// -------------------------------------------
// ------ Suchfeld und letzte Suchen ---------
// -------------------------------------------

function submitQuery() {
    flushQuery()
    rememberQuery()
    inputEl.value?.blur()
}

function clearQuery() {
    resetQuery()
    inputEl.value?.focus()
}

function onBlur() {
    if (recipes.value.length > 0) {
        rememberQuery()
    }
}

function rememberQuery(value: string = query.value) {
    const q = (value ?? '').trim()
    if (q.length < 2) return
    recentSearches.value = [q, ...recentSearches.value.filter(x => x.toLowerCase() != q.toLowerCase())].slice(0, MAX_RECENT_SEARCHES)
}

function useRecentSearch(value: string) {
    query.value = value
    flushQuery()
    rememberQuery(value)
}

// -------------------------------------------
// ------------- Mehrfachauswahl -------------
// -------------------------------------------

function isSelected(recipe: RecipeOverview) {
    return selectedItems.value.some(i => (i as RecipeOverview).id == recipe.id)
}

function toggleSelected(recipe: RecipeOverview) {
    if (isSelected(recipe)) {
        selectedItems.value = selectedItems.value.filter(i => (i as RecipeOverview).id != recipe.id)
    } else {
        selectedItems.value = [...selectedItems.value, recipe as EditorSupportedTypes]
    }
}

function selectAllOnPage() {
    selectedItems.value = [...recipes.value] as EditorSupportedTypes[]
}

function toggleSelectMode() {
    selectMode.value = !selectMode.value
    if (!selectMode.value) {
        selectedItems.value = []
    }
}

function endSelection() {
    selectMode.value = false
    selectedItems.value = []
}

function applyFilters() {
    filterSheet.value = false
    searchRecipes({page: 1})
}

/**
 * handle query updates when using the GlobalSearchDialog on the search page directly
 */
watch(debouncedQuery, () => {
    searchRecipes({page: 1})
})

/**
 * perform initial search on mounted
 */
onMounted(() => {
    // load filters that were previously enabled
    useUserPreferenceStore().deviceSettings.search_visibleFilters.forEach(f => {
        if (String(f) in filters.value) {
            filters.value[String(f)].enabled = true
        } else {
            useUserPreferenceStore().deviceSettings.search_visibleFilters.splice(useUserPreferenceStore().deviceSettings.search_visibleFilters.indexOf(f), 1)
        }
    })

    enableFiltersWithValues()
    searchRecipes({page: page.value})
    loadVegetarianKeyword()

    // von der Startseite: Suchfeld fokussieren bzw. Filter öffnen
    const state = window.history.state ?? {}
    if (state.rdOpenFilters) {
        filterSheet.value = true
    } else if (state.rdFocusSearch) {
        nextTick(() => inputEl.value?.focus())
    }
})

/**
 * perform the recipe search with the given options
 * @param options
 */
function searchRecipes(options: VDataTableUpdateOptions | { page: number }) {
    let api = new ApiApi()
    loading.value = true
    hasFiltersApplied.value = false
    selectedItems.value = []

    page.value = options.page
    let searchParameters = {
        query: debouncedQuery.value,
        page: options.page,
        pageSize: pageSize.value,
    } as ApiRecipeListRequest

    useUserPreferenceStore().deviceSettings.search_itemsPerPage = pageSize.value

    // Filter, die die API nicht kennt, werden nach dem Laden im Browser angewendet
    const clientFilters = [] as Array<(r: RecipeOverview) => boolean>

    Object.values(filters.value).forEach((filter) => {
        if (!isFilterDefaultValue(filter)) {
            hasFiltersApplied.value = true
            if (filter.id == 'maxTime') {
                const max = Number(filter.modelValue)
                clientFilters.push(r => totalMinutes(r) > 0 && totalMinutes(r) <= max)
            } else if (filter.id == 'ratingGte' && !Number.isInteger(Number(filter.modelValue))) {
                // API akzeptiert nur ganze Sterne
                const min = Number(filter.modelValue)
                searchParameters.ratingGte = Math.floor(min)
                clientFilters.push(r => (r.rating ?? 0) >= min)
            } else {
                (searchParameters as Record<string, any>)[filter.id] = filter.modelValue
            }
        }
    })

    const request = clientFilters.length > 0 ? searchWithClientFilters(api, searchParameters, clientFilters) : api.apiRecipeList(searchParameters, {signal: signal.value})

    request.then((r) => {
        recipes.value = r.results
        tableItemCount.value = r.count
    }).catch(err => {
        if (err.name !== 'AbortError' && err.cause?.name !== 'AbortError') {
            useMessageStore().addError(ErrorMessageType.FETCH_ERROR, err)
        }
    }).finally(() => {
        loading.value = false
        window.scrollTo({top: 0, behavior: 'smooth'})
    })
}

/**
 * lädt alle passenden Rezepte seitenweise (max. CLIENT_FILTER_MAX_PAGES × 100), filtert sie im Browser und blättert danach lokal
 */
async function searchWithClientFilters(api: ApiApi, params: ApiRecipeListRequest, clientFilters: Array<(r: RecipeOverview) => boolean>) {
    const matches = [] as RecipeOverview[]
    for (let apiPage = 1; apiPage <= CLIENT_FILTER_MAX_PAGES; apiPage++) {
        const r = await api.apiRecipeList({...params, page: apiPage, pageSize: 100}, {signal: signal.value})
        matches.push(...r.results.filter(recipe => clientFilters.every(f => f(recipe))))
        if (!r.next) break
    }
    const start = ((params.page ?? 1) - 1) * (params.pageSize ?? 25)
    return {results: matches.slice(start, start + (params.pageSize ?? 25)), count: matches.length}
}

/**
 * reset all search parameters and perform emtpy search
 */
function reset() {
    page.value = 1
    resetQuery()
    Object.values(filters.value).forEach((filter) => {
        //filter.enabled = false
        filter.modelValue = filter.default
    })
    selectedCustomFilter.value = null
    recipes.value = []
    filterSheet.value = false
    searchRecipes({page: 1})
}

/**
 * handle clicking a table row by opening the selected recipe
 * @param event
 * @param data
 */
function handleRowClick(event: PointerEvent, data: any) {
    router.push({name: 'RecipeViewPage', params: {id: recipes.value[data.index].id}})
}

/**
 * enable UI of filters that have a value that is not the default for the given filter
 */
function enableFiltersWithValues() {
    Object.values(filters.value).forEach((filter) => {
        if (!isFilterDefaultValue(filter)) {
            filter.enabled = true
        }
    })
}

/**
 * determines if the current value of a filter is its default value
 * @param filter
 */
function isFilterDefaultValue(filter: any) {
    if (Array.isArray(filter.default) && Array.isArray(filter.modelValue)) {
        return filter.default.length == filter.modelValue.length
    } else if (Number.isNaN(filter.default) && Number.isNaN(filter.modelValue)) {
        return true
    } else if (filter.default == null && filter.modelValue == null) {
        // geleerte Felder liefern null statt undefined
        return true
    } else {
        return toRaw(filter.default) === filter.modelValue
    }
}

/**
 * to prevent browser warnings from unused/wrong props on the target component
 * @param filter
 */
function getPropsFromFilter(filter: any) {
    const {
        id,
        enabled,
        is,
        default: defaultValue,
        ...props
    } = filter

    return props
}

// -------------------------------------------
// --------- Logic for saved filters ---------
// -------------------------------------------

/**
 * triggered by save button, if filter exists update it, if not open dialog to create a new filter
 */
function saveCustomFilter() {
    let api = new ApiApi()

    if (selectedCustomFilter.value != null) {
        loading.value = true
        selectedCustomFilter.value.search = JSON.stringify(filtersToCustomFilterFormat())
        api.apiCustomFilterUpdate({id: selectedCustomFilter.value.id!, customFilter: selectedCustomFilter.value}).then((r) => {
            selectedCustomFilter.value = r
        }).catch(err => {
            useMessageStore().addError(ErrorMessageType.UPDATE_ERROR, err)
        }).finally(() => {
            loading.value = false
        })
    } else {
        newFilterName.value = ''
        dialog.value = true
    }
}

/**
 * create a new saved search filter in the database via api
 */
function createCustomFilter() {
    let api = new ApiApi()

    dialog.value = false
    loading.value = true
    api.apiCustomFilterCreate({customFilter: {name: newFilterName.value, search: JSON.stringify(filtersToCustomFilterFormat())} as CustomFilter}).then((r) => {
        selectedCustomFilter.value = r
    }).catch(err => {
        useMessageStore().addError(ErrorMessageType.UPDATE_ERROR, err)
    }).finally(() => {
        loading.value = false
    })
}

/**
 * load selected custom filter into the filters system
 */
function loadSelectedCustomFilter() {
    if (selectedCustomFilter.value == null) return
    let customFilterParams = JSON.parse(selectedCustomFilter.value.search)
    if (customFilterParams['version'] == null) {
        customFilterParams = transformTandoor1Filter(customFilterParams)
    }

    if (customFilterParams['query'] != null) {
        query.value = customFilterParams['query']
    }

    Object.values(filters.value).forEach((filter) => {
        let filterName = filter.id.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase()
        if (customFilterParams[filterName] != null) {
            filter.modelValue = customFilterParams[filterName]
            filter.enabled = true
        }
    })

}

/**
 * convert filters to custom filter format
 */
function filtersToCustomFilterFormat() {
    let customFilterParams: any = {};

    if (query.value != '') {
        customFilterParams['query'] = query.value;
    }

    Object.values(filters.value).forEach((filter) => {
        if (!isFilterDefaultValue(filter)) {
            let filterName = filter.id.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase()
            customFilterParams[filterName] = filter.modelValue
        }
    })

    customFilterParams['version'] = '2'

    return customFilterParams
}

/**
 * transform a filter that is in the tandoor 1 format into the tandoor 2 format
 * @param customFilterParams
 */
function transformTandoor1Filter(customFilterParams: any) {

    // _or was basically an alias to the standard filter which behaves like an or filter
    [['books_or', 'books'], ['foods_or', 'foods'], ['keywords_or', 'keywords'],].forEach(pair => {
        if (customFilterParams[pair[1]] != null) {
            if (customFilterParams[pair[2]] != null) {
                customFilterParams[pair[2]].concat(customFilterParams[pair[1]])
            } else {
                customFilterParams[pair[2]] = customFilterParams[pair[1]]
            }
        }
    })

    if (customFilterParams['cookedon'] != null) {
        if (customFilterParams['cookedon'].startsWith('-')) {
            customFilterParams['cookedon_lte'] = customFilterParams['cookedon'].substring(1)
        } else {
            customFilterParams['cookedon_gte'] = customFilterParams['cookedon']
        }
    }

    if (customFilterParams['viewedon'] != null) {
        if (customFilterParams['viewedon'].startsWith('-')) {
            customFilterParams['viewedon_lte'] = customFilterParams['viewedon'].substring(1)
        } else {
            customFilterParams['viewedon_gte'] = customFilterParams['viewedon']
        }
    }

    if (customFilterParams['updatedon'] != null) {
        if (customFilterParams['updatedon'].startsWith('-')) {
            customFilterParams['updatedon_lte'] = customFilterParams['updatedon'].substring(1)
        } else {
            customFilterParams['updatedon_gte'] = customFilterParams['updatedon']
        }
    }

    if (customFilterParams['createdon'] != null) {
        if (customFilterParams['createdon'].startsWith('-')) {
            customFilterParams['createdon_lte'] = customFilterParams['createdon'].substring(1)
        } else {
            customFilterParams['createdon_gte'] = customFilterParams['createdon']
        }
    }

    if (customFilterParams['rating'] != null) {
        if (customFilterParams['rating'].startsWith('-')) {
            customFilterParams['rating_lte'] = customFilterParams['rating'].substring(1)
        } else {
            customFilterParams['rating_gte'] = customFilterParams['rating']
        }
    }

    if (customFilterParams['timescooked'] != null) {
        if (customFilterParams['timescooked'].startsWith('-')) {
            customFilterParams['timescooked_lte'] = customFilterParams['timescooked'].substring(1)
        } else {
            customFilterParams['timescooked_gte'] = customFilterParams['timescooked']
        }
    }

    customFilterParams['version'] = '2'

    return customFilterParams
}

/**
 * all filters available to enable
 */
const filters = ref<Record<string, any>>({
    sortOrder: {
        id: 'sortOrder',
        label: `${t('sort_by')}`,
        hint: '',
        enabled: false,
        default: "",
        is: VSelect,
        items: [
            {value: "random", title: `${t('RandomOrder')}`},
            {value: "score", title: `${t('search_rank')} (1-9)`},
            {value: "-score", title: `${t('search_rank')} (9-1)`},
            {value: "name", title: `${t('Name')} (A-z)`},
            {value: "-name", title: `${t('Name')} (Z-a)`},
            {value: "lastcooked", title: `${t('last_cooked')} (↑)`},
            {value: "-lastcooked", title: `${t('last_cooked')} (↓)`},
            {value: "rating", title: `${t('Rating')} (1-5)`},
            {value: "-rating", title: `${t('Rating')} (5-1)`},
            {value: "times_cooked", title: `${t('favorite')} (↑)`},
            {value: "-times_cooked", title: `${t('favorite')} (↓)`},
            {value: "created_at", title: `${t('date_created')} (↑)`},
            {value: "-created_at", title: `${t('date_created')} (↓)`},
            {value: "lastviewed", title: `${t('date_viewed')} (↑)`},
            {value: "-lastviewed", title: `${t('date_viewed')} (↓)`},
        ],
        modelValue: useRouteQuery('sortOrder', "")
    },
    keywords: {
        id: 'keywords',
        label: `${t('Keywords')} (${t('any')})`,
        hint: t('searchFilterObjectsHelp', {type: t('Keywords')}),
        enabled: false,
        default: [],
        is: markRaw(VModelSelect),
        model: 'Keyword',
        modelValue: useRouteQuery('keywords', [], {transform: toNumberArray}),
        returnObject: false,
        multiple: true,
        chips: true,
    },
    keywordsAnd: {
        id: 'keywordsAnd',
        label: `${t('Keywords')} (${t('all')})`,
        hint: t('searchFilterObjectsAndHelp', {type: t('Keywords')}),
        enabled: false,
        default: [],
        is: markRaw(VModelSelect),
        model: 'Keyword',
        modelValue: useRouteQuery('keywordsAnd', [], {transform: toNumberArray}),
        returnObject: false,
        multiple: true,
        chips: true,
    },
    keywordsOrNot: {
        id: 'keywordsOrNot',
        label: `${t('Keywords')} ${'exclude'} (${t('any')})`,
        hint: t('searchFilterObjectsOrNotHelp', {type: t('Keywords')}),
        enabled: false,
        default: [],
        is: markRaw(VModelSelect),
        model: 'Keyword',
        modelValue: useRouteQuery('keywordsOrNot', [], {transform: toNumberArray}),
        returnObject: false,
        multiple: true,
        chips: true,
    },
    keywordsAndNot: {
        id: 'keywordsAndNot',
        label: `${t('Keywords')} ${'exclude'} (${t('all')})`,
        hint: t('searchFilterObjectsAndNotHelp', {type: t('Keywords')}),
        enabled: false,
        default: [],
        is: markRaw(VModelSelect),
        model: 'Keyword',
        modelValue: useRouteQuery('keywordsAndNot', [], {transform: toNumberArray}),
        returnObject: false,
        multiple: true,
        chips: true,
    },
    foods: {
        id: 'foods',
        label: `${t('Foods')} (${t('any')})`,
        hint: t('searchFilterObjectsHelp', {type: t('Foods')}),
        enabled: false,
        default: [],
        is: markRaw(VModelSelect),
        model: 'Food',
        modelValue: useRouteQuery('foods', [], {transform: toNumberArray}),
        returnObject: false,
        multiple: true,
        chips: true,
    },
    foodsAnd: {
        id: 'foodsAnd',
        label: `${t('Foods')} (${t('all')})`,
        hint: t('searchFilterObjectsAndHelp', {type: t('Foods')}),
        enabled: false,
        default: [],
        is: markRaw(VModelSelect),
        model: 'Food',
        modelValue: useRouteQuery('foodsAnd', [], {transform: toNumberArray}),
        returnObject: false,
        multiple: true,
        chips: true,
    },
    foodsOrNot: {
        id: 'foodsOrNot',
        label: `${t('Foods')} ${'exclude'} (${t('any')})`,
        hint: t('searchFilterObjectsOrNotHelp', {type: t('Foods')}),
        enabled: false,
        default: [],
        is: markRaw(VModelSelect),
        model: 'Food',
        modelValue:  useRouteQuery('foodsOrNot', [], {transform: toNumberArray}),
        returnObject: false,
        multiple: true,
        chips: true,
    },
    foodsAndNot: {
        id: 'foodsAndNot',
        label: `${t('Foods')} ${'exclude'} (${t('all')})`,
        hint: t('searchFilterObjectsAndNotHelp', {type: t('Foods')}),
        enabled: false,
        default: [],
        is: markRaw(VModelSelect),
        model: 'Food',
        modelValue: useRouteQuery('foodsAndNot', [], {transform: toNumberArray}),
        returnObject: false,
        multiple: true,
        chips: true,
    },
    books: {
        id: 'books',
        label: `${t('Books')} (${t('any')})`,
        hint: t('searchFilterObjectsHelp', {type: t('Books')}),
        enabled: false,
        default: [],
        is: markRaw(VModelSelect),
        model: 'RecipeBook',
        modelValue: useRouteQuery('books', [], {transform: toNumberArray}),
        returnObject: false,
        multiple: true,
        chips: true,
    },
    booksAnd: {
        id: 'booksAnd',
        label: `${t('Books')} (${t('all')})`,
        hint: t('searchFilterObjectsAndHelp', {type: t('Books')}),
        enabled: false,
        default: [],
        is: markRaw(VModelSelect),
        model: 'RecipeBook',
        modelValue: useRouteQuery('booksAnd', [], {transform: toNumberArray}),
        returnObject: false,
        multiple: true,
        chips: true,
    },
    booksOrNot: {
        id: 'booksOrNot',
        label: `${t('Books')} ${'exclude'} (${t('any')})`,
        hint: t('searchFilterObjectsOrNotHelp', {type: t('Books')}),
        enabled: false,
        default: [],
        is: markRaw(VModelSelect),
        model: 'RecipeBook',
        modelValue: useRouteQuery('booksOrNot', [], {transform: toNumberArray}),
        returnObject: false,
        multiple: true,
        chips: true,
    },
    booksAndNot: {
        id: 'booksAndNot',
        label: `${t('Books')} ${'exclude'} (${t('all')})`,
        hint: t('searchFilterObjectsAndNotHelp', {type: t('Books')}),
        enabled: false,
        default: [],
        is: markRaw(VModelSelect),
        model: 'RecipeBook',
        modelValue: useRouteQuery('booksAndNot', [], {transform: toNumberArray}),
        returnObject: false,
        multiple: true,
        chips: true,
    },
    createdby: {
        id: 'createdby',
        label: t('CreatedBy'),
        hint: t('searchFilterCreatedByHelp'),
        enabled: false,
        default: undefined,
        is: markRaw(VModelSelect),
        model: 'User',
        modelValue: useRouteQuery('createdby', undefined, {transform: numberOrUndefinedTransformer as any}),
        returnObject: false,
    },
    units: {
        id: 'units',
        label: `${t('Units')} (${t('any')})`,
        hint: t('searchFilterObjectsHelp', {type: t('Units')}),
        enabled: false,
        default: [],
        is: markRaw(VModelSelect),
        model: 'Unit',
        modelValue: [],
        modelValueId: useRouteQuery('units', [], {transform: toNumberArray}),
        multiple: true,
        chips: true,
    },
    internal: {
        id: 'internal',
        label: t('Hide_External'),
        hint: t('searchFilterHideExternalHelp'),
        enabled: false,
        default: undefined,
        is: markRaw(VSelect),
        items: [{value: true, title: t('Yes')}, {value: false, title: t('No')}],
        modelValue: useRouteQuery('internal', undefined, {transform: boolOrUndefinedTransformer})
    },
    // random: {
    //     id: 'random',
    //     label: t('RandomOrder'),
    //     hint: t('searchFilterRandomHelp'),
    //     enabled: false,
    //     default: "false",
    //     is: VSelect,
    //     items: [{value: "true", title: t('Yes')}, {value: "false", title: t('No')}],
    //     modelValue: useRouteQuery('random', "false")
    // },
    rating: {
        id: 'rating',
        label: `${t('Rating')} (${t('exact')})`,
        hint: '',
        enabled: false,
        clearable: true,
        default: undefined,
        is: markRaw(RatingField),
        modelValue: useRouteQuery('rating', undefined, {transform: numberOrUndefinedTransformer as any}),
    },
    ratingGte: {
        id: 'ratingGte',
        label: `${t('Rating')} (>=)`,
        hint: '',
        enabled: false,
        clearable: true,
        default: undefined,
        is: markRaw(RatingField),
        modelValue: useRouteQuery('ratingGte', undefined, {transform: numberOrUndefinedTransformer as any}),
    },
    ratingLte: {
        id: 'ratingLte',
        label: `${t('Rating')} (<=)`,
        hint: '',
        enabled: false,
        clearable: true,
        default: undefined,
        is: markRaw(RatingField),
        modelValue: useRouteQuery('ratingLte', undefined, {transform: numberOrUndefinedTransformer as any}),
    },
    timescooked: {
        id: 'timescooked',
        label: `${t('times_cooked')} (${t('exact')})`,
        hint: 'Recipes that were cooked at least X times',
        enabled: false,
        default: undefined,
        clearable: true,
        is: markRaw(VNumberInput),
        modelValue: useRouteQuery('timescooked', undefined, {transform: numberOrUndefinedTransformer as any}),
    },
    timescookedGte: {
        id: 'timescookedGte',
        label: `${t('times_cooked')} (>=)`,
        hint: '',
        enabled: false,
        clearable: true,
        default: undefined,
        is: markRaw(VNumberInput),
        modelValue: useRouteQuery('timescookedGte', undefined, {transform: numberOrUndefinedTransformer as any}),
    },
    timescookedLte: {
        id: 'timescookedLte',
        label: `${t('times_cooked')} (<=)`,
        hint: '',
        enabled: false,
        clearable: true,
        default: undefined,
        is: markRaw(VNumberInput),
        modelValue: useRouteQuery('timescookedLte', undefined, {transform: numberOrUndefinedTransformer as any}),
    },
    makenow: {
        id: 'makenow',
        label: t('OnHand'),
        hint: t('searchFilterOnHandHelp'),
        enabled: false,
        default: "false",
        is: markRaw(VSelect),
        items: [{value: "true", title: t('Yes')}, {value: "false", title: t('No')}],
        modelValue: useRouteQuery('makenow', "false"),
    },
    cookedonGte: {
        id: 'cookedonGte',
        label: `${t('Cooked')} ${t('after')}`,
        hint: '',
        enabled: false,
        default: null,
        is: markRaw(VDateInput),
        modelValue: useRouteQuery('cookedonGte', null, {transform: routeQueryDateTransformer}),
    },
    cookedonLte: {
        id: 'cookedonLte',
        label: `${t('Cooked')} ${t('before')}`,
        hint: '',
        enabled: false,
        default: null,
        is: markRaw(VDateInput),
        modelValue: useRouteQuery('cookedonLte', null, {transform: routeQueryDateTransformer}),
    },
    viewedonGte: {
        id: 'viewedonGte',
        label: `${t('Viewed')} ${t('after')}`,
        hint: '',
        enabled: false,
        default: null,
        is: markRaw(VDateInput),
        modelValue: useRouteQuery('viewedonGte', null, {transform: routeQueryDateTransformer}),
    },
    viewedonLte: {
        id: 'viewedonLte',
        label: `${t('Viewed')} ${t('before')}`,
        hint: '',
        enabled: false,
        default: null,
        is: markRaw(VDateInput),
        modelValue: useRouteQuery('viewedonLte', null, {transform: routeQueryDateTransformer}),
    },
    createdon: {
        id: 'createdon',
        label: `${t('Created')} ${t('on')}`,
        hint: '',
        enabled: false,
        default: null,
        is: markRaw(VDateInput),
        modelValue: useRouteQuery('createdon', null, {transform: routeQueryDateTransformer}),
    },
    createdonGte: {
        id: 'createdonGte',
        label: `${t('Created')} ${t('on')}/${t('after')}`,
        hint: '',
        enabled: false,
        default: null,
        is: markRaw(VDateInput),
        modelValue: useRouteQuery('createdonGte', null, {transform: routeQueryDateTransformer}),
    },
    createdonLte: {
        id: 'createdonLte',
        label: `${t('Created')} ${t('on')}/${t('before')}`,
        hint: '',
        enabled: false,
        default: null,
        is: markRaw(VDateInput),
        modelValue: useRouteQuery('createdonLte', null, {transform: routeQueryDateTransformer}),
    },
    updatedon: {
        id: 'updatedon',
        label: `${t('Updated')} ${t('on')}`,
        hint: '',
        enabled: false,
        default: null,
        is: markRaw(VDateInput),
        modelValue: useRouteQuery('updatedon', null, {transform: routeQueryDateTransformer}),
    },
    updatedonGte: {
        id: 'updatedonGte',
        label: `${t('Updated')} ${t('on')}/${t('after')}`,
        hint: '',
        enabled: false,
        default: null,
        is: markRaw(VDateInput),
        modelValue: useRouteQuery('updatedonGte', null, {transform: routeQueryDateTransformer}),
    },
    updatedonLte: {
        id: 'updatedonLte',
        label: `${t('Updated')} ${t('on')}/${t('before')}`,
        hint: '',
        enabled: false,
        default: null,
        is: markRaw(VDateInput),
        modelValue: useRouteQuery('updatedonLte', null, {transform: routeQueryDateTransformer}),
    },
    // neu im Redesign: Gesamtzeit (Arbeits- + Wartezeit), wird im Browser gefiltert (Schnellfilter „Unter 30 min“)
    maxTime: {
        id: 'maxTime',
        label: t('rd_MaxTotalTime'),
        hint: '',
        enabled: false,
        clearable: true,
        default: undefined,
        min: 1,
        is: markRaw(VNumberInput),
        modelValue: useRouteQuery('maxTime', undefined, {transform: numberOrUndefinedTransformer as any}),
    },
    includeChildren: {
        id: 'includeChildren',
        label: t('Include Children'),
        hint: t('Include child keywords and foods in search results'),
        enabled: false,
        default: "true",  // Default enabled like v1
        is: markRaw(VSelect),
        items: [{value: "true", title: t('Yes')}, {value: "false", title: t('No')}],
        modelValue: useRouteQuery('includeChildren', 'true')
    },
})

</script>

<style scoped>
.rd-search {
    padding: 24px 24px 32px;
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.rd-search--desk {
    max-width: 1280px;
    margin: 0 auto;
    padding: 32px 32px 64px;
    gap: 20px;
}

.rd-search__head {
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.rd-search--desk .rd-search__head {
    gap: 20px;
}

/* Suchfeld */
.rd-search__field {
    height: 52px;
    border-radius: 16px;
    background: var(--surface);
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 4px 0 16px;
    border: 2px solid var(--line-strong);
    transition: border-color .15s ease, box-shadow .15s ease;
}

.rd-search__field:focus-within {
    border-color: var(--accent-ink);
    box-shadow: 0 0 0 4px var(--accent-line);
}

.rd-search--desk .rd-search__field {
    height: 60px;
    max-width: 760px;
}

.rd-search__field-icon {
    color: var(--ink2);
    flex: none;
    margin-right: 4px;
}

.rd-search__field input {
    flex: 1;
    border: 0;
    outline: 0;
    background: none;
    font-size: 16px;
    font-weight: 500;
    color: var(--ink);
    min-width: 0;
    height: 100%;
}

.rd-search--desk .rd-search__field input {
    font-size: 18px;
}

.rd-search__field input::placeholder {
    color: var(--ink3);
    opacity: 1;
}

.rd-search__field input::-webkit-search-cancel-button {
    display: none;
}

.rd-search__field input:focus-visible {
    outline: none;
}

.rd-search__spinner {
    color: var(--accent-ink);
    flex: none;
}

.rd-search__field-btn {
    position: relative;
    width: 44px;
    height: 44px;
    border: 0;
    border-radius: 12px;
    background: none;
    color: var(--ink2);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex: none;
}

.rd-search__field-btn:hover {
    background: var(--bg);
}

.rd-search__badge {
    position: absolute;
    top: 4px;
    right: 2px;
    min-width: 18px;
    height: 18px;
    padding: 0 4px;
    border-radius: 9px;
    background: var(--accent);
    color: #fff;
    font-size: 11px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
}

/* Schnellfilter */
.rd-search__chips {
    gap: 8px;
}

.rd-scroll-x.rd-search__chips {
    margin: 0 -24px;
    padding: 0 24px;
}

.rd-search__chips--wrap {
    display: flex;
    flex-wrap: wrap;
}

.rd-search__chip {
    height: 44px;
    padding: 0 16px;
    border-radius: 999px;
    white-space: nowrap;
    font-size: 14px;
    font-weight: 700;
    flex-shrink: 0;
    cursor: pointer;
    background: var(--surface);
    color: var(--ink);
    border: 1px solid var(--line-strong);
    display: inline-flex;
    align-items: center;
    gap: 8px;
}

.rd-search__chip--on {
    background: var(--inverse);
    color: var(--on-inverse);
    border-color: var(--inverse);
}

.rd-search__chip--more {
    background: var(--accent-soft);
    color: var(--accent-ink);
    border-color: var(--accent-line);
}

.rd-search__chip-count {
    min-width: 20px;
    height: 20px;
    border-radius: 10px;
    background: var(--accent);
    color: #fff;
    font-size: 12px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0 5px;
}

/* letzte Suchen */
.rd-search__recent {
    padding-top: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.rd-search__section-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
}

.rd-search__clear {
    border: 0;
    background: none;
    font-size: 14px;
    font-weight: 700;
    color: var(--ink2);
    padding: 0 4px;
    min-height: 44px;
    margin: -12px 0;
    cursor: pointer;
}

.rd-search__recent-list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.rd-search__recent-btn {
    height: 44px;
    padding: 0 14px;
    border-radius: 12px;
    border: 1px solid var(--line-strong);
    background: var(--surface);
    font-size: 14px;
    font-weight: 500;
    color: var(--ink);
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
}

.rd-search__recent-icon {
    color: var(--ink3);
}

/* Ergebnisse */
.rd-search__results {
    padding-top: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.rd-search__results-head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 12px;
}

.rd-search__results-title {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    flex: 1 1 220px;
}

.rd-search__count {
    margin: 0;
    font-size: 14px;
    font-weight: 700;
    color: var(--ink2);
}

.rd-search__tools {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: none;
    margin-left: auto;
}

.rd-search__tool {
    min-width: 44px;
    height: 44px;
    padding: 0 12px;
    border-radius: 14px;
    border: 1px solid var(--line-strong);
    background: var(--surface);
    color: var(--ink2);
    font-size: 14px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    cursor: pointer;
}

.rd-search__tool--on {
    background: var(--inverse);
    color: var(--on-inverse);
    border-color: var(--inverse);
}

.rd-search__views {
    display: flex;
    background: var(--surface2);
    border-radius: 14px;
    padding: 3px;
}

.rd-search__view {
    width: 40px;
    height: 38px;
    border: 0;
    border-radius: 11px;
    background: none;
    color: var(--ink2);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
}

.rd-search__view--on {
    background: var(--surface);
    color: var(--ink);
    box-shadow: var(--shadow-sm);
}

.rd-search__list {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.rd-search--desk .rd-search__list {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
}

.rd-search__grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 20px 12px;
}

.rd-search--desk .rd-search__grid {
    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
    gap: 24px 20px;
}

.rd-search__grid-select {
    grid-column: 1 / -1;
}

.rd-search--desk .rd-search__grid-select {
    grid-column: auto;
}

.rd-search__table {
    overflow: hidden;
}

.rd-search__table :deep(.v-table) {
    background: transparent;
}

.rd-search__skeleton {
    display: flex;
    gap: 16px;
    align-items: center;
    background: var(--surface);
    border-radius: 20px;
    padding: 12px;
}

.rd-search__skeleton-tile {
    width: 72px;
    height: 72px;
    border-radius: 16px;
    background: var(--surface2);
    flex: none;
}

.rd-search__skeleton-lines {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.rd-search__skeleton-lines span {
    height: 14px;
    border-radius: 7px;
    background: var(--surface2);
    width: 70%;
}

.rd-search__skeleton-lines span + span {
    width: 45%;
}

.rd-search__none {
    padding: 32px 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    text-align: center;
}

.rd-search__none-title {
    font-size: 16px;
    font-weight: 700;
}

.rd-search__none-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
    margin-top: 8px;
}

.rd-search__none-actions .rd-btn {
    font-size: 14px;
}

.rd-search__paging {
    display: flex;
    justify-content: center;
    padding-top: 8px;
}

/* Auswahlleiste */
.rd-search__selbar {
    position: sticky;
    bottom: 76px;
    z-index: 5;
    display: flex;
    align-items: center;
    gap: 4px;
    background: var(--inverse);
    color: var(--on-inverse);
    border-radius: 18px;
    padding: 6px 6px 6px 16px;
    box-shadow: var(--shadow);
}

.rd-search--desk .rd-search__selbar {
    bottom: 24px;
    align-self: center;
    min-width: 560px;
}

.rd-search__selcount {
    flex: 1;
    font-size: 14px;
    font-weight: 700;
    white-space: nowrap;
}

.rd-search__selpill {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 28px;
    height: 28px;
    padding: 0 8px;
    border-radius: 14px;
    background: var(--accent);
    color: #fff;
}

.rd-search__selbtn {
    min-height: 44px;
    padding: 0 10px;
    white-space: nowrap;
    border: 0;
    border-radius: 12px;
    background: transparent;
    color: var(--on-inverse);
    font-size: 14px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
}

.rd-search__selbtn:disabled {
    opacity: .5;
    cursor: default;
}

.rd-search__selbtn--icon {
    width: 44px;
    padding: 0;
    justify-content: center;
}

@media (max-width: 420px) {
    .rd-search__selbtn:not(.rd-search__selbtn--icon) span {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip: rect(0 0 0 0);
    }
}

/* Filter-Sheet / -Dialog */
.rd-filter {
    background: var(--surface);
    border-radius: 24px 24px 0 0;
    display: flex;
    flex-direction: column;
    max-height: 88vh;
}

.rd-search--desk .rd-filter, :global(.v-dialog) .rd-filter {
    border-radius: 24px;
}

.rd-filter__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px 16px 8px 24px;
}

.rd-filter__close {
    background: var(--bg);
}

.rd-filter__body {
    padding: 8px 24px 16px;
    overflow-y: auto;
    flex: 1;
}

.rd-filter__foot {
    display: flex;
    gap: 8px;
    padding: 12px 24px 20px;
    border-top: 1px solid var(--line);
}

.rd-filter__foot .rd-btn {
    font-size: 14px;
    white-space: nowrap;
}

.rd-filter__apply {
    flex: 1;
}
</style>
