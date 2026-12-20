<template>
    <div class="rd-root rd-recipe">
        <!-- Laden -->
        <div v-if="!loaded" class="rd-recipe__loading">
            <v-skeleton-loader type="image" class="rd-recipe__skeleton"></v-skeleton-loader>
            <v-skeleton-loader type="article"></v-skeleton-loader>
            <v-skeleton-loader type="list-item-avatar-three-line"></v-skeleton-loader>
        </div>

        <!-- Druckansicht: eigene, ruhige Variante (immer hell, siehe UserPreferenceStore) -->
        <rd-recipe-print v-else-if="isPrintMode" v-model="recipe" :servings="servings" :factor="factor"></rd-recipe-print>

        <!-- ===================== mobil ===================== -->
        <div v-else-if="!lgAndUp" class="rd-recipe-mob">
            <div class="rd-hero">
                <div class="rd-photo rd-hero__photo">
                    <img v-if="recipe.image" :src="recipe.image" :alt="$t('Recipe_Image')">
                    <rd-icon v-else name="utensils" :size="40"></rd-icon>
                </div>
                <div class="rd-hero__bar">
                    <button type="button" class="rd-hero__btn rd-focus" :aria-label="$t('Back')" @click="goBack()">
                        <rd-icon name="chevron-left" :size="22"></rd-icon>
                    </button>
                    <recipe-context-menu :recipe="recipe" :servings="servings" v-if="isAuthenticated">
                        <template #activator="{props: menuProps}">
                            <button type="button" class="rd-hero__btn rd-focus" v-bind="menuProps" :aria-label="$t('rd_MoreActions')">
                                <rd-icon name="more" :size="20" :stroke-width="2.5"></rd-icon>
                            </button>
                        </template>
                    </recipe-context-menu>
                </div>
            </div>

            <div class="rd-sheet">
                <div class="rd-intro">
                    <div class="rd-chips" v-if="hasChips">
                        <component :is="isAuthenticated ? 'router-link' : 'span'" v-for="(k, i) in recipe.keywords" :key="k.id"
                                   :to="isAuthenticated ? {name: 'SearchPage', query: {keywords: k.id}} : undefined"
                                   class="rd-chip rd-focus" :class="keywordChipClass(i)">{{ k.label ?? k.name }}
                        </component>
                        <span class="rd-chip" v-if="recipe._private"><rd-icon name="lock" :size="12"></rd-icon> {{ $t('Private') }}</span>
                        <span class="rd-chip rd-chip--purple" v-for="u in (recipe._private ? recipe.shared : [])" :key="u.id">
                            <rd-icon name="share" :size="12"></rd-icon> {{ u.displayName }}</span>
                    </div>
                    <h1 class="rd-h1 rd-intro__title" :class="{'rd-intro__title--clamped': !showFullName}" :title="recipe.name"
                        @click="showFullName = !showFullName">{{ recipe.name }}</h1>
                    <span class="rd-meta" v-if="metaLine">{{ metaLine }}</span>
                    <p class="rd-intro__desc" v-if="recipe.description">{{ recipe.description }}</p>
                </div>

                <div class="rd-times" v-if="hasTimes">
                    <div class="rd-times__cell"><span class="rd-times__value rd-num">{{ formatMinutes(recipe.workingTime) }}</span><span class="rd-times__label">{{ $t('WorkingTime') }}</span></div>
                    <div class="rd-times__cell rd-times__cell--mid"><span class="rd-times__value rd-num">{{ formatMinutes(recipe.waitingTime) }}</span><span class="rd-times__label">{{ $t('WaitingTime') }}</span></div>
                    <div class="rd-times__cell"><span class="rd-times__value rd-num">{{ formatMinutes(totalTime) }}</span><span class="rd-times__label">{{ $t('rd_TotalTime') }}</span></div>
                </div>

                <div class="rd-servings">
                    <div class="rd-servings__text">
                        <span class="rd-servings__title">{{ recipe.servingsText ? recipe.servingsText : $t('Servings') }}</span>
                        <span class="rd-servings__sub" v-if="recipe.diameter">Ø {{ recipe.diameter }} {{ recipe.diameterText }}</span>
                        <span class="rd-servings__sub" v-else>{{ $t('rd_AmountsAdapt') }}</span>
                    </div>
                    <div class="rd-servings__ctrl">
                        <button type="button" class="rd-servings__btn rd-focus" :aria-label="$t('rd_FewerServings')" :disabled="servings <= 1" @click="decServings()">
                            <rd-icon name="minus" :size="20" :stroke-width="2.5"></rd-icon>
                        </button>
                        <button type="button" class="rd-servings__num rd-num rd-focus" :aria-label="`${$t('rd_ScaleServings')}: ${servingsText}`">
                            {{ servingsText }}
                            <recipe-scaling-dialog :recipe="recipe" :number="servings" @confirm="(s: number) => setServings(s)" :title="$t('Servings')"></recipe-scaling-dialog>
                        </button>
                        <button type="button" class="rd-servings__btn rd-servings__btn--plus rd-focus" :aria-label="$t('rd_MoreServings')" @click="incServings()">
                            <rd-icon name="plus" :size="20" :stroke-width="2.5"></rd-icon>
                        </button>
                    </div>
                </div>

                <template v-if="recipe.filePath">
                    <div class="rd-embed"><external-recipe-viewer :recipe="recipe"></external-recipe-viewer></div>
                    <div class="rd-embed" v-if="!recipe.internal"><rd-ai-convert :loading="fileApiLoading || aiLoading" v-model:provider="selectedAiProvider" @convert="aiConvertRecipe()"></rd-ai-convert></div>
                </template>

                <div class="rd-tabs-wrap">
                    <div role="tablist" class="rd-tabs" :aria-label="$t('rd_RecipeSections')" @keydown="onTabKeydown">
                        <button v-for="tabDef in tabs" :key="tabDef.value" type="button" role="tab" class="rd-tabs__tab rd-focus"
                                :id="`rd-tab-${tabDef.value}`" :aria-controls="`rd-panel-${tabDef.value}`" :aria-selected="tab == tabDef.value"
                                :tabindex="tab == tabDef.value ? 0 : -1" :class="{'rd-tabs__tab--on': tab == tabDef.value}" @click="tab = tabDef.value">
                            {{ tabDef.title }}
                        </button>
                    </div>
                </div>

                <div role="tabpanel" id="rd-panel-ing" aria-labelledby="rd-tab-ing" v-show="tab == 'ing'" class="rd-panel">
                    <rd-ingredient-list :groups="listGroups" :factor="factor" variant="mobile" v-model:checked="checked" :show-actions="isAuthenticated"
                                        :selectable="!merged" @scale="(f: number) => setServings(baseServings * f)"></rd-ingredient-list>
                    <button type="button" class="rd-merge rd-focus" v-if="ingredientGroups.length > 1" :aria-pressed="merged" @click="toggleMerged()">
                        <rd-icon :name="merged ? 'layers' : 'merge'" :size="16"></rd-icon>
                        {{ merged ? $t('Structured') : $t('Summary') }}
                    </button>
                    <button type="button" class="rd-btn rd-btn--soft rd-missing rd-focus" v-if="isAuthenticated && ingredientCount > 0">
                        <rd-icon name="cart" :size="20"></rd-icon>
                        {{ missingCount > 0 ? $t('rd_MissingCountToShopping', {count: missingCount}, missingCount) : $t('Add_to_Shopping') }}
                        <add-to-shopping-dialog :recipe="recipe" :servings="servings"></add-to-shopping-dialog>
                    </button>
                </div>

                <div role="tabpanel" id="rd-panel-steps" aria-labelledby="rd-tab-steps" v-show="tab == 'steps'" class="rd-panel rd-panel--steps">
                    <rd-step-card v-for="(step, index) in recipe.steps" :key="step.id ?? index" :step="step" :number="index + 1"
                                  :title="stepTitle(step, index, t)" :factor="factor" variant="mobile"></rd-step-card>
                </div>

                <div role="tabpanel" id="rd-panel-nut" aria-labelledby="rd-tab-nut" v-show="tab == 'nut'" class="rd-panel">
                    <rd-nutrition v-model="recipe" :factor="factor" variant="mobile"></rd-nutrition>
                </div>

                <rd-recipe-more :recipe="recipe" :servings="servings"></rd-recipe-more>
            </div>

            <div class="rd-actionbar" :class="{'rd-actionbar--above-nav': isAuthenticated}">
                <button type="button" class="rd-actionbar__plan rd-focus" v-if="isAuthenticated" :aria-label="$t('rd_AddToMealPlan')" :title="$t('rd_AddToMealPlan')"
                        @click="mealPlanDialog = true">
                    <rd-icon name="calendar" :size="22"></rd-icon>
                </button>
                <router-link :to="cookModeRoute" class="rd-actionbar__cook rd-focus">
                    <rd-icon name="play" :size="18" filled></rd-icon>
                    {{ $t('rd_StartCookMode') }}
                </router-link>
            </div>
        </div>

        <!-- ===================== Desktop ===================== -->
        <div v-else class="rd-recipe-desk">
            <nav class="rd-crumbs rd-meta" :aria-label="$t('rd_Breadcrumb')">
                <router-link :to="{name: 'StartPage'}" class="rd-crumbs__link">{{ $t('Recipes') }}</router-link>
                <template v-if="recipe.keywords && recipe.keywords.length > 0">
                    /
                    <router-link :to="{name: 'SearchPage', query: {keywords: recipe.keywords[0].id}}" class="rd-crumbs__link" v-if="isAuthenticated">
                        {{ recipe.keywords[0].label ?? recipe.keywords[0].name }}
                    </router-link>
                    <span v-else>{{ recipe.keywords[0].label ?? recipe.keywords[0].name }}</span>
                </template>
                / <span class="rd-crumbs__current" aria-current="page">{{ recipe.name }}</span>
            </nav>

            <section class="rd-dhero">
                <div class="rd-photo rd-dhero__photo">
                    <img v-if="recipe.image" :src="recipe.image" :alt="$t('Recipe_Image')">
                    <rd-icon v-else name="utensils" :size="56"></rd-icon>
                </div>
                <div class="rd-dhero__info">
                    <div class="rd-chips" v-if="hasChips">
                        <component :is="isAuthenticated ? 'router-link' : 'span'" v-for="(k, i) in recipe.keywords" :key="k.id"
                                   :to="isAuthenticated ? {name: 'SearchPage', query: {keywords: k.id}} : undefined"
                                   class="rd-chip rd-focus" :class="keywordChipClass(i)">{{ k.label ?? k.name }}
                        </component>
                        <span class="rd-chip" v-if="recipe._private"><rd-icon name="lock" :size="12"></rd-icon> {{ $t('Private') }}</span>
                        <span class="rd-chip rd-chip--purple" v-for="u in (recipe._private ? recipe.shared : [])" :key="u.id">
                            <rd-icon name="share" :size="12"></rd-icon> {{ u.displayName }}</span>
                    </div>
                    <h1 class="rd-h1-desktop">{{ recipe.name }}</h1>
                    <p class="rd-dhero__desc" v-if="recipe.description">{{ recipe.description }}</p>
                    <span class="rd-meta" v-if="metaLine">{{ metaLine }}</span>
                    <div class="rd-times rd-times--desk" v-if="hasTimes">
                        <div class="rd-times__cell"><span class="rd-times__value rd-num">{{ formatMinutes(recipe.workingTime) }}</span><span class="rd-times__label">{{ $t('WorkingTime') }}</span></div>
                        <div class="rd-times__cell rd-times__cell--mid"><span class="rd-times__value rd-num">{{ formatMinutes(recipe.waitingTime) }}</span><span class="rd-times__label">{{ $t('WaitingTime') }}</span></div>
                        <div class="rd-times__cell"><span class="rd-times__value rd-num">{{ formatMinutes(totalTime) }}</span><span class="rd-times__label">{{ $t('rd_TotalTime') }}</span></div>
                    </div>
                    <div class="rd-dhero__actions">
                        <router-link :to="cookModeRoute" class="rd-btn rd-btn--primary rd-dhero__cta rd-focus">
                            <rd-icon name="play" :size="16" filled></rd-icon>
                            {{ $t('rd_CookMode') }}
                        </router-link>
                        <button type="button" class="rd-btn rd-btn--outline rd-dhero__cta rd-focus" v-if="isAuthenticated" @click="mealPlanDialog = true">
                            {{ $t('rd_AddToMealPlan') }}
                        </button>
                        <recipe-context-menu :recipe="recipe" :servings="servings" v-if="isAuthenticated">
                            <template #activator="{props: menuProps}">
                                <button type="button" class="rd-btn rd-btn--outline rd-dhero__more rd-focus" v-bind="menuProps" :aria-label="$t('rd_MoreActions')">
                                    <rd-icon name="more" :size="20" :stroke-width="2.5"></rd-icon>
                                </button>
                            </template>
                        </recipe-context-menu>
                    </div>
                </div>
            </section>

            <template v-if="recipe.filePath">
                <div class="rd-embed"><external-recipe-viewer :recipe="recipe"></external-recipe-viewer></div>
                <div class="rd-embed" v-if="!recipe.internal"><rd-ai-convert :loading="fileApiLoading || aiLoading" v-model:provider="selectedAiProvider" @convert="aiConvertRecipe()"></rd-ai-convert></div>
            </template>

            <section class="rd-dmain">
                <aside class="rd-side" :style="{top: `${stickyTop}px`, maxHeight: `calc(100vh - ${stickyTop + 24}px)`}" v-if="ingredientCount > 0">
                    <div class="rd-side__head">
                        <h2 class="rd-side__title">{{ $t('Ingredients') }}</h2>
                        <div class="rd-dstepper">
                            <button type="button" class="rd-dstepper__btn rd-focus" :aria-label="$t('rd_FewerServings')" :disabled="servings <= 1" @click="decServings()">
                                <rd-icon name="minus" :size="18" :stroke-width="2.5"></rd-icon>
                            </button>
                            <button type="button" class="rd-dstepper__text rd-num rd-focus" :aria-label="`${$t('rd_ScaleServings')}: ${servingsText}`">
                                {{ servingsText }} {{ servingsLabel }}
                                <recipe-scaling-dialog :recipe="recipe" :number="servings" @confirm="(s: number) => setServings(s)" :title="$t('Servings')"></recipe-scaling-dialog>
                            </button>
                            <button type="button" class="rd-dstepper__btn rd-dstepper__btn--plus rd-focus" :aria-label="$t('rd_MoreServings')" @click="incServings()">
                                <rd-icon name="plus" :size="18" :stroke-width="2.5"></rd-icon>
                            </button>
                        </div>
                    </div>
                    <rd-ingredient-list :groups="listGroups" :factor="factor" variant="desktop" v-model:checked="checked" :show-actions="isAuthenticated"
                                        :selectable="!merged" @scale="(f: number) => setServings(baseServings * f)"></rd-ingredient-list>
                    <button type="button" class="rd-merge rd-focus" v-if="ingredientGroups.length > 1" :aria-pressed="merged" @click="toggleMerged()">
                        <rd-icon :name="merged ? 'layers' : 'merge'" :size="16"></rd-icon>
                        {{ merged ? $t('Structured') : $t('Summary') }}
                    </button>
                    <button type="button" class="rd-btn rd-btn--soft rd-missing rd-missing--desk rd-focus" v-if="isAuthenticated">
                        {{ missingCount > 0 ? $t('rd_MissingToShopping') : $t('Add_to_Shopping') }}
                        <add-to-shopping-dialog :recipe="recipe" :servings="servings"></add-to-shopping-dialog>
                    </button>
                </aside>

                <div class="rd-dmain__content">
                    <h2 class="rd-side__title" v-if="recipe.steps.length > 0">{{ $t('Preparation') }}</h2>
                    <rd-step-card v-for="(step, index) in recipe.steps" :key="step.id ?? index" :step="step" :number="index + 1"
                                  :title="stepTitle(step, index, t)" :factor="factor" variant="desktop"></rd-step-card>

                    <rd-nutrition v-model="recipe" :factor="factor" variant="desktop" class="rd-dmain__nut"></rd-nutrition>

                    <rd-recipe-more :recipe="recipe" :servings="servings"></rd-recipe-more>
                </div>
            </section>
        </div>

        <model-edit-dialog model="MealPlan" v-if="isAuthenticated && loaded" :itemDefaults="{recipe: recipe, servings: servings}" :close-after-create="false"
                           :close-after-save="false" v-model="mealPlanDialog"></model-edit-dialog>
    </div>
</template>

<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, watch} from "vue";
import {useRoute, useRouter} from "vue-router";
import {useI18n} from "vue-i18n";
import {useDisplay} from "vuetify";
import {useWakeLock} from "@vueuse/core";
import {DateTime} from "luxon";
import {AiProvider, ApiApi, Recipe} from "@/openapi";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import {ErrorMessageType, useMessageStore} from "@/stores/MessageStore";
import {useFileApi} from "@/composables/useFileApi";
import RdIcon from "@/components/redesign/RdIcon.vue";
import RdIngredientList from "@/components/redesign/recipe/RdIngredientList.vue";
import RdStepCard from "@/components/redesign/recipe/RdStepCard.vue";
import RdNutrition from "@/components/redesign/recipe/RdNutrition.vue";
import RdRecipePrint from "@/components/redesign/recipe/RdRecipePrint.vue";
import RdRecipeMore from "@/components/redesign/recipe/RdRecipeMore.vue";
import RdAiConvert from "@/components/redesign/recipe/RdAiConvert.vue";
import RecipeContextMenu from "@/components/inputs/RecipeContextMenu.vue";
import RecipeScalingDialog from "@/components/dialogs/RecipeScalingDialog.vue";
import AddToShoppingDialog from "@/components/dialogs/AddToShoppingDialog.vue";
import ModelEditDialog from "@/components/dialogs/ModelEditDialog.vue";
import ExternalRecipeViewer from "@/components/display/ExternalRecipeViewer.vue";
import {
    allIngredients,
    buildIngredientGroups,
    formatMinutes,
    formatServings,
    ingredientFactorFor,
    isMissing,
    mergeIngredients,
    stepTitle
} from "@/components/redesign/recipe/recipe_utils";

/**
 * Neue Rezeptansicht (Redesign): mobil Hero + Tabs + Aktionsleiste, Desktop Hero zweispaltig + Zutaten-Sidebar.
 * Ersetzt components/display/RecipeView.vue in pages/RecipeViewPage.vue, Logik und Dialoge der alten Komponenten werden weiterverwendet.
 */
const recipe = defineModel<Recipe>({required: true})
const props = defineProps({
    servings: {type: Number, required: false},
})

const {t, locale} = useI18n()
const {lgAndUp} = useDisplay()
const route = useRoute()
const router = useRouter()
const {request, release} = useWakeLock()

const isAuthenticated = computed(() => useUserPreferenceStore().isAuthenticated)
const isPrintMode = computed(() => useUserPreferenceStore().isPrintMode)
const loaded = computed(() => recipe.value != undefined && recipe.value.name != undefined)

// ---------- Portionen ----------
const servings = ref<number>(props.servings ?? recipe.value?.servings ?? 1)
const baseServings = computed(() => (recipe.value.servings && recipe.value.servings > 0) ? recipe.value.servings : 1)
const factor = computed(() => ingredientFactorFor(servings.value, recipe.value))
const servingsText = computed(() => formatServings(servings.value, locale.value))
const servingsLabel = computed(() => recipe.value.servingsText ? recipe.value.servingsText : (servings.value == 1 ? t('Serving') : t('Servings')))

/** change servings when recipe servings are changed (wie RecipeView) */
if (props.servings === undefined) {
    watch(() => recipe.value?.servings, () => {
        if (recipe.value?.servings) {
            servings.value = recipe.value.servings
        }
    })
}

function setServings(value: number) {
    if (Number.isFinite(value) && value > 0) {
        servings.value = Math.round(value * 100) / 100
    }
}

function incServings() {
    setServings(Math.floor(servings.value) + 1)
}

function decServings() {
    const next = Number.isInteger(servings.value) ? servings.value - 1 : Math.floor(servings.value)
    setServings(Math.max(1, next))
}

// ---------- Zutaten ----------
const checked = ref<Record<string, boolean>>({})
const merged = computed(() => !!useUserPreferenceStore().deviceSettings.recipe_mergeStepOverview)
const ingredientGroups = computed(() => loaded.value ? buildIngredientGroups(recipe.value, t) : [])
const listGroups = computed(() => {
    if (merged.value && ingredientGroups.value.length > 1) {
        return [{key: 'merged', title: '', rows: mergeIngredients(recipe.value)}]
    }
    return ingredientGroups.value
})
const ingredientCount = computed(() => loaded.value ? allIngredients(recipe.value).length : 0)
const missingCount = computed(() => loaded.value ? allIngredients(recipe.value).filter(isMissing).length : 0)

function toggleMerged() {
    useUserPreferenceStore().deviceSettings.recipe_mergeStepOverview = !merged.value
}

// ---------- Kopfbereich ----------
const showFullName = ref(false)
const hasChips = computed(() => (recipe.value.keywords?.length ?? 0) > 0 || recipe.value._private)
const hasTimes = computed(() => (recipe.value.workingTime ?? 0) > 0 || (recipe.value.waitingTime ?? 0) > 0)
const totalTime = computed(() => (recipe.value.workingTime ?? 0) + (recipe.value.waitingTime ?? 0))

const cookCount = ref(0)
const lastCooked = ref<Date | null>(null)

const metaLine = computed(() => {
    const parts: string[] = []
    if (recipe.value.rating) {
        parts.push('★ ' + new Intl.NumberFormat(locale.value, {minimumFractionDigits: 1, maximumFractionDigits: 1}).format(recipe.value.rating))
    }
    if (lgAndUp.value && cookCount.value > 0) {
        parts.push(t('rd_TimesCooked', {count: cookCount.value}))
    }
    const last = lastCooked.value ?? recipe.value.lastCooked
    if (last) {
        const rel = DateTime.fromJSDate(new Date(last)).setLocale(locale.value).toRelative()
        if (rel) parts.push(t('rd_LastCookedRelative', {time: rel}))
    }
    if (recipe.value.createdBy?.displayName) {
        parts.push(t('rd_ByUser', {name: recipe.value.createdBy.displayName}))
    }
    return parts.join(' · ')
})

/** Farben der Schlagwort-Chips wie im Design: erstes Akzent, zweites Grün, Rest neutral */
function keywordChipClass(index: number) {
    return index == 0 ? 'rd-chip--accent' : (index == 1 ? 'rd-chip--green' : '')
}

/** Kochprotokoll für „N× gekocht · zuletzt gekocht vor …“ */
function loadCookStats() {
    cookCount.value = 0
    lastCooked.value = null
    if (!isAuthenticated.value || !recipe.value.id) return
    new ApiApi().apiCookLogList({recipe: recipe.value.id, pageSize: 100}).then(r => {
        cookCount.value = r.count ?? 0
        const dates = (r.results ?? []).map(c => c.createdAt).filter(d => d != undefined).map(d => new Date(d!).getTime())
        lastCooked.value = dates.length > 0 ? new Date(Math.max(...dates)) : null
    }).catch(() => {
        // Anzeige ist optional, Fehler hier nicht melden
    })
}

watch(() => recipe.value?.id, () => {
    checked.value = {}
    loadCookStats()
}, {immediate: true})

// ---------- Tabs (mobil) ----------
type TabValue = 'ing' | 'steps' | 'nut'
const tab = ref<TabValue>('ing')
const tabs = computed(() => [
    {value: 'ing' as TabValue, title: t('Ingredients')},
    {value: 'steps' as TabValue, title: t('Steps')},
    {value: 'nut' as TabValue, title: t('Nutrition')},
])

function onTabKeydown(e: KeyboardEvent) {
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!dir) return
    e.preventDefault()
    const idx = tabs.value.findIndex(x => x.value == tab.value)
    const next = tabs.value[(idx + dir + tabs.value.length) % tabs.value.length]
    tab.value = next.value
    document.getElementById(`rd-tab-${next.value}`)?.focus()
}

// ---------- Aktionen ----------
const mealPlanDialog = ref(false)

const cookModeRoute = computed(() => {
    const query: Record<string, string> = {servings: String(servings.value)}
    if (typeof route.query.share == 'string') query.share = route.query.share
    return {name: 'CookModePage', params: {id: String(recipe.value.id)}, query: query}
})

/** Desktop: Sidebar klebt unter dem Header, wenn der Header fixiert ist */
const stickyTop = computed(() => useUserPreferenceStore().userSettings.navSticky ? 68 + 24 : 24)

function goBack() {
    if (window.history.state && window.history.state.back) {
        router.back()
    } else {
        router.push({name: 'StartPage'})
    }
}

onMounted(() => {
    // keep screen on while viewing a recipe (abgelehnt/nicht unterstützt ist kein Fehler)
    request("screen").catch(() => {
    })
})

onBeforeUnmount(() => {
    release()
})

// ---------- KI-Umwandlung für Dateirezepte (aus RecipeView übernommen) ----------
const {doAiImport, fileApiLoading} = useFileApi()
const aiLoading = ref(false)
const selectedAiProvider = ref<undefined | AiProvider>(useUserPreferenceStore().activeSpace.aiDefaultProvider)

function aiConvertRecipe() {
    if (!selectedAiProvider.value) return
    const api = new ApiApi()
    doAiImport(selectedAiProvider.value.id!, null, '', String(recipe.value.id!)).then(r => {
        if (r.recipe) {
            recipe.value.internal = true
            recipe.value.steps = r.recipe.steps as unknown as Recipe['steps']
            recipe.value.keywords = r.recipe.keywords as unknown as Recipe['keywords']
            recipe.value.servings = r.recipe.servings
            recipe.value.servingsText = r.recipe.servingsText
            recipe.value.workingTime = r.recipe.workingTime
            recipe.value.waitingTime = r.recipe.waitingTime

            servings.value = r.recipe.servings ?? 1
            aiLoading.value = true

            api.apiRecipeUpdate({id: recipe.value.id!, recipe: recipe.value}).then(updated => {
                recipe.value = updated
            }).catch(err => {
                useMessageStore().addError(ErrorMessageType.UPDATE_ERROR, err)
            }).finally(() => {
                aiLoading.value = false
            })
        } else {
            useMessageStore().addError(ErrorMessageType.UPDATE_ERROR, [r.error, r.msg])
        }
    }).catch(err => {
        useMessageStore().addError(ErrorMessageType.FETCH_ERROR, err)
    })
}

</script>

<style scoped>
.rd-recipe {
    color: var(--ink);
}

.rd-recipe__loading {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 0 0 24px;
}

.rd-recipe__skeleton :deep(.v-skeleton-loader__image) {
    height: 300px;
}

/* ---------- mobil ---------- */
.rd-hero {
    position: relative;
    height: 300px;
}

.rd-hero__photo {
    position: absolute;
    inset: 0;
}

.rd-hero__bar {
    position: absolute;
    top: calc(12px + env(safe-area-inset-top));
    left: 16px;
    right: 16px;
    display: flex;
    justify-content: space-between;
}

/* Bedienknöpfe liegen auf dem Foto, deshalb in beiden Themes hell (wie im Design) */
.rd-hero__btn {
    width: 44px;
    height: 44px;
    border-radius: 22px;
    border: 0;
    background: rgba(255, 255, 255, .9);
    color: #1A1A17;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: var(--shadow);
    cursor: pointer;
}

.rd-sheet {
    position: relative;
    margin-top: -28px;
    background: var(--bg);
    border-radius: 28px 28px 0 0;
    padding: 24px 24px 32px;
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.rd-intro {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.rd-intro__title {
    cursor: pointer;
    overflow-wrap: anywhere;
}

.rd-intro__title--clamped {
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
}

.rd-intro__desc {
    margin: 0;
    font-size: 15px;
    line-height: 24px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-chips {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
}

.rd-chips a.rd-chip {
    text-decoration: none !important;
}

.rd-times {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    background: var(--surface);
    border-radius: 20px;
    padding: 16px 8px;
    box-shadow: var(--shadow-sm);
}

.rd-times__cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    text-align: center;
}

.rd-times__cell--mid {
    border-left: 1px solid var(--line);
    border-right: 1px solid var(--line);
}

.rd-times__value {
    font-size: 18px;
    font-weight: 700;
}

.rd-times--desk .rd-times__value {
    font-size: 20px;
}

.rd-times__label {
    font-size: 12px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-servings {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    background: var(--hero-bg);
    color: var(--on-hero);
    border-radius: 20px;
    padding: 8px 8px 8px 20px;
}

.rd-servings__text {
    display: flex;
    flex-direction: column;
    min-width: 0;
}

.rd-servings__title {
    font-size: 16px;
    font-weight: 700;
}

.rd-servings__sub {
    font-size: 12px;
    font-weight: 500;
    color: var(--on-hero2);
}

.rd-servings__ctrl {
    display: flex;
    align-items: center;
    gap: 4px;
}

.rd-servings__btn {
    width: 44px;
    height: 44px;
    border-radius: 14px;
    border: 0;
    background: rgba(255, 255, 255, .12);
    color: var(--on-hero);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
}

.rd-servings__btn:disabled {
    opacity: .45;
    cursor: default;
}

.rd-servings__btn--plus {
    background: var(--accent);
    color: #fff;
}

.rd-servings__num {
    min-width: 44px;
    height: 44px;
    padding: 0 4px;
    border: 0;
    border-radius: 12px;
    background: none;
    color: var(--on-hero);
    font-size: 22px;
    font-weight: 700;
    cursor: pointer;
}

.rd-tabs-wrap {
    position: sticky;
    top: 0;
    z-index: 3;
    margin: -8px -24px;
    padding: 8px 24px;
    background: var(--bg);
}

.rd-tabs {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 4px;
    background: var(--surface2);
    border-radius: 16px;
    padding: 4px;
}

.rd-tabs__tab {
    min-height: 44px;
    border: 0;
    border-radius: 12px;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    background: transparent;
    color: var(--ink2);
}

.rd-tabs__tab--on {
    background: var(--surface);
    color: var(--ink);
    box-shadow: var(--shadow);
}

.rd-panel {
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.rd-panel--steps {
    gap: 12px;
}

.rd-missing {
    min-height: 52px;
    border-radius: 16px;
    width: 100%;
    padding: 0 12px;
    white-space: nowrap;
}

.rd-merge {
    align-self: flex-start;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    margin: -8px 0;
    padding: 0 4px;
    border: 0;
    background: none;
    color: var(--ink2);
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
}

.rd-merge:hover {
    color: var(--ink);
}

.rd-missing--desk {
    min-height: 48px;
    border-radius: 14px;
    font-size: 14px;
}

.rd-embed :deep(.v-card), .rd-embed :deep(.v-expansion-panel) {
    border-radius: 20px !important;
}

.rd-actionbar {
    position: sticky;
    bottom: 0;
    z-index: 4;
    display: flex;
    gap: 12px;
    padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
    background: var(--nav-bg);
    backdrop-filter: blur(16px);
    border-top: 1px solid var(--line);
}

/* über der Tab-Leiste der Shell (64 px) */
.rd-actionbar--above-nav {
    bottom: calc(64px + env(safe-area-inset-bottom));
    padding-bottom: 12px;
}

.rd-actionbar__plan {
    width: 56px;
    height: 56px;
    border-radius: 18px;
    border: 1px solid var(--line-strong);
    background: var(--surface);
    color: var(--ink);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    cursor: pointer;
}

.rd-actionbar__cook {
    flex: 1;
    height: 56px;
    border-radius: 18px;
    background: var(--accent);
    color: #fff !important;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    font-size: 16px;
    font-weight: 700;
    text-decoration: none !important;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .25), 0 8px 20px rgba(194, 65, 12, .28);
}

.rd-actionbar__cook:hover {
    opacity: 1;
}

/* ---------- Desktop ---------- */
.rd-recipe-desk {
    max-width: 1280px;
    margin: 0 auto;
    padding: 24px 32px 64px;
    display: flex;
    flex-direction: column;
    gap: 32px;
}

.rd-crumbs__link {
    color: var(--ink2) !important;
    text-decoration: none !important;
}

.rd-crumbs__link:hover {
    color: var(--ink) !important;
}

.rd-crumbs__current {
    color: var(--ink);
    font-weight: 700;
}

.rd-dhero {
    display: flex;
    flex-wrap: wrap;
    gap: 32px;
    align-items: stretch;
}

.rd-dhero__photo {
    flex: 1 1 560px;
    min-height: 380px;
    max-height: 520px;
    border-radius: 28px;
}

.rd-dhero__info {
    flex: 1 1 380px;
    display: flex;
    flex-direction: column;
    gap: 20px;
    justify-content: center;
    min-width: 0;
}

.rd-dhero__info h1 {
    overflow-wrap: anywhere;
}

.rd-dhero__desc {
    margin: 0;
    font-size: 16px;
    line-height: 26px;
    font-weight: 500;
    color: var(--ink2);
    max-width: 520px;
}

.rd-dhero__actions {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
}

.rd-dhero__cta {
    height: 52px;
    border-radius: 16px;
    padding: 0 24px;
    font-size: 16px;
}

.rd-dhero__cta.rd-btn--outline {
    padding: 0 20px;
    font-size: 15px;
}

.rd-dhero__more {
    width: 52px;
    height: 52px;
    padding: 0;
    border-radius: 16px;
}

.rd-dmain {
    display: flex;
    flex-wrap: wrap;
    gap: 32px;
    align-items: flex-start;
}

.rd-side {
    flex: 1 1 340px;
    max-width: 420px;
    position: sticky;
    overflow-y: auto;
    scrollbar-width: thin;
    background: var(--surface);
    border-radius: 24px;
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 20px;
    box-shadow: var(--shadow);
}

.rd-side__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
}

.rd-side__title {
    margin: 0;
    font-size: 20px;
    line-height: 26px;
    font-weight: 700;
}

.rd-dstepper {
    display: flex;
    align-items: center;
    gap: 4px;
    background: var(--bg);
    border-radius: 14px;
    padding: 4px;
}

.rd-dstepper__btn {
    width: 40px;
    height: 40px;
    border-radius: 10px;
    border: 0;
    background: var(--surface);
    color: var(--ink);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    box-shadow: var(--shadow);
}

.rd-dstepper__btn:disabled {
    opacity: .45;
    cursor: default;
}

.rd-dstepper__btn--plus {
    background: var(--accent);
    color: #fff;
    box-shadow: none;
}

.rd-dstepper__text {
    min-width: 96px;
    height: 40px;
    border: 0;
    border-radius: 10px;
    background: none;
    color: var(--ink);
    font-size: 15px;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
}

.rd-dmain__content {
    flex: 999 1 520px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.rd-dmain__nut {
    margin-top: 16px;
}
</style>
