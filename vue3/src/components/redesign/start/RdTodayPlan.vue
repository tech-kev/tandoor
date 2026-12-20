<template>
    <section class="rd-today" aria-labelledby="rd-today-title" :aria-busy="loading">
        <div class="rd-today__head">
            <h2 class="rd-section-title" id="rd-today-title">{{ $t('rd_TodayInPlan') }}</h2>
            <router-link :to="{name: 'MealPlanPage'}" class="rd-link rd-focus rd-today__more">{{ $t('rd_NavMealPlan') }}</router-link>
        </div>

        <!-- Laden -->
        <div class="rd-card-lg rd-today__skeleton" v-if="loading && todayEntries.length == 0" aria-hidden="true">
            <span class="rd-today__skeleton-photo"></span>
            <span class="rd-today__skeleton-line"></span>
        </div>

        <!-- Hauptkarte: erster Eintrag von heute -->
        <article class="rd-card-lg rd-today__card" v-else-if="mainEntry">
            <div class="rd-today__media">
                <component :is="mainEntry.recipe ? 'router-link' : 'div'" :to="mainEntry.recipe ? recipeLink(mainEntry) : undefined"
                           class="rd-today__photo rd-photo" :style="{background: photoTint(mainEntry.recipe?.id ?? mainEntry.id)}"
                           tabindex="-1" aria-hidden="true">
                    <img v-if="mainEntry.recipe?.image" :src="mainEntry.recipe.image" alt="">
                    <span v-else class="rd-today__initial">{{ entryName(mainEntry).charAt(0).toUpperCase() }}</span>
                </component>
                <span class="rd-today__badge">{{ $t('rd_PlanBadge', {meal: mainEntry.mealType.name, servings: formatServings(mainEntry.servings)}) }}</span>
                <span class="rd-today__menu d-print-none">
                    <rd-plan-entry-menu :entry="mainEntry" :name="entryName(mainEntry)"></rd-plan-entry-menu>
                </span>
            </div>
            <div class="rd-today__body">
                <div class="rd-today__text">
                    <router-link v-if="mainEntry.recipe" :to="recipeLink(mainEntry)" class="rd-today__name rd-focus">{{ entryName(mainEntry) }}</router-link>
                    <button v-else type="button" class="rd-today__name rd-today__name--btn rd-focus">
                        {{ entryName(mainEntry) }}
                        <model-edit-dialog model="MealPlan" :item="mainEntry as any"></model-edit-dialog>
                    </button>
                    <span class="rd-meta" v-if="entryMeta(mainEntry)">{{ entryMeta(mainEntry) }}</span>
                </div>
                <router-link v-if="mainEntry.recipe" :to="cookLink(mainEntry)" class="rd-btn rd-btn--primary rd-focus d-print-none rd-today__cook"
                             :aria-label="$t('rd_CookRecipe', {name: entryName(mainEntry)})">
                    <rd-icon name="play" :size="16" filled></rd-icon>
                    {{ $t('rd_Cook') }}
                </router-link>
            </div>
        </article>

        <!-- leerer Zustand -->
        <div class="rd-card-lg rd-today__empty" v-else>
            <rd-icon name="calendar" :size="24" class="rd-today__empty-icon"></rd-icon>
            <span class="rd-today__empty-title">{{ $t('rd_NothingPlannedToday') }}</span>
            <span class="rd-meta">{{ $t('rd_NothingPlannedTodayHint') }}</span>
            <div class="rd-today__empty-actions d-print-none">
                <button type="button" class="rd-btn rd-btn--soft rd-focus">
                    <rd-icon name="plus" :size="18"></rd-icon>
                    {{ $t('rd_PlanMeal') }}
                    <model-edit-dialog model="MealPlan" :item-defaults="{fromDate: today.toJSDate()}" :close-after-create="false" :close-after-save="false"></model-edit-dialog>
                </button>
                <router-link :to="{name: 'MealPlanPage'}" class="rd-btn rd-btn--outline rd-focus">{{ $t('rd_NavMealPlan') }}</router-link>
            </div>
        </div>

        <!-- weitere Einträge heute und in den nächsten Tagen -->
        <ul class="rd-today__list" v-if="listEntries.length > 0 || mainEntry">
            <li v-for="item in listEntries" :key="`${item.entry.id}-${item.day}`" class="rd-today__row">
                <component :is="item.entry.recipe ? 'router-link' : 'div'" :to="item.entry.recipe ? recipeLink(item.entry) : undefined"
                           class="rd-today__thumb rd-photo" :style="{background: photoTint(item.entry.recipe?.id ?? item.entry.id)}" tabindex="-1" aria-hidden="true">
                    <img v-if="item.entry.recipe?.image" :src="item.entry.recipe.image" alt="" loading="lazy">
                    <span v-else>{{ entryName(item.entry).charAt(0).toUpperCase() }}</span>
                </component>
                <div class="rd-today__row-text">
                    <router-link v-if="item.entry.recipe" :to="recipeLink(item.entry)" class="rd-today__row-name rd-focus">{{ entryName(item.entry) }}</router-link>
                    <button v-else type="button" class="rd-today__row-name rd-today__name--btn rd-focus">
                        {{ entryName(item.entry) }}
                        <model-edit-dialog model="MealPlan" :item="item.entry as any"></model-edit-dialog>
                    </button>
                    <span class="rd-today__row-meta"><template v-if="item.label">{{ item.label }} · </template>{{ item.entry.mealType.name }} · {{ $t('rd_ServingsN', {servings: formatServings(item.entry.servings)}) }}</span>
                </div>
                <router-link v-if="item.entry.recipe && item.day == 0" :to="cookLink(item.entry)" class="rd-icon-btn rd-today__row-cook rd-focus d-print-none"
                             :aria-label="$t('rd_CookRecipe', {name: entryName(item.entry)})">
                    <rd-icon name="play" :size="16" filled></rd-icon>
                </router-link>
                <span class="d-print-none">
                    <rd-plan-entry-menu :entry="item.entry" :name="entryName(item.entry)"></rd-plan-entry-menu>
                </span>
            </li>
            <li class="rd-today__row rd-today__row--add d-print-none">
                <button type="button" class="rd-today__add rd-focus">
                    <rd-icon name="plus" :size="18"></rd-icon>
                    {{ $t('rd_AddPlanEntry') }}
                    <model-edit-dialog model="MealPlan" :item-defaults="{fromDate: today.toJSDate()}" :close-after-create="false" :close-after-save="false"></model-edit-dialog>
                </button>
            </li>
        </ul>
    </section>
</template>

<script setup lang="ts">
import {computed, onMounted, ref} from "vue";
import {useI18n} from "vue-i18n";
import {DateTime} from "luxon";
import {useDisplay} from "vuetify";
import {MealPlan} from "@/openapi";
import {useMealPlanStore} from "@/stores/MealPlanStore";
import ModelEditDialog from "@/components/dialogs/ModelEditDialog.vue";
import RdIcon from "@/components/redesign/RdIcon.vue";
import RdPlanEntryMenu from "@/components/redesign/start/RdPlanEntryMenu.vue";
import {formatDuration, formatRating, photoTint, relativeDate, totalMinutes} from "@/components/redesign/start/recipeFormat";

/**
 * „Heute im Plan“: Einträge des Wochenplans für heute (große Karte + Liste), auf dem Desktop zusätzlich die nächsten drei Tage.
 * Daten und Bearbeiten wie in `display/HorizontalMealPlanWindow.vue` (MealPlanStore, ModelEditDialog).
 */
const {t, locale} = useI18n()
const {lgAndUp} = useDisplay()

const loading = ref(false)
const today = DateTime.now().startOf('day')
/** Anzahl Folgetage, deren Einträge unter der Karte als Liste erscheinen (wie die alte Vorschau heute bis heute+3) */
const UPCOMING_DAYS = 3

onMounted(() => {
    loading.value = true
    useMealPlanStore().refreshFromAPI(today.toJSDate(), today.plus({days: 7}).toJSDate()).finally(() => {
        loading.value = false
    })
})

function entriesForDay(day: DateTime): MealPlan[] {
    return useMealPlanStore().planList.filter((m: MealPlan) => {
        const from = DateTime.fromJSDate(m.fromDate).startOf('day')
        const to = DateTime.fromJSDate(m.toDate != undefined ? m.toDate : m.fromDate).startOf('day')
        return from <= day && to >= day
    }).sort((a: MealPlan, b: MealPlan) => (a.mealType.order ?? 0) - (b.mealType.order ?? 0) || (a.mealType.time ?? '').localeCompare(b.mealType.time ?? ''))
}

const todayEntries = computed(() => entriesForDay(today))
const mainEntry = computed(() => todayEntries.value.length > 0 ? todayEntries.value[0] : null)

/** restliche Einträge von heute + Einträge der nächsten Tage */
const listEntries = computed(() => {
    const items = todayEntries.value.slice(1).map(entry => ({entry, day: 0, label: ''}))
    // mobil nur heute (der Plan-Tab ist einen Tipp entfernt), auf dem Desktop zusätzlich die nächsten Tage
    const days = lgAndUp.value ? UPCOMING_DAYS : 0
    for (let d = 1; d <= days; d++) {
        const day = today.plus({days: d})
        const label = day.setLocale(locale.value).toLocaleString({weekday: 'short', day: 'numeric', month: 'numeric'})
        entriesForDay(day).forEach(entry => items.push({entry, day: d, label}))
    }
    return items
})

function entryName(entry: MealPlan): string {
    return entry.recipe?.name ?? entry.title ?? ''
}

function formatServings(servings: number): string {
    return Number(servings).toLocaleString(locale.value, {maximumFractionDigits: 2})
}

function entryMeta(entry: MealPlan): string {
    if (!entry.recipe) return entry.note ?? ''
    const parts = [] as string[]
    const time = formatDuration(totalMinutes(entry.recipe))
    if (time) parts.push(time)
    const rating = formatRating(entry.recipe.rating, locale.value)
    if (rating) parts.push(`${rating} ★`)
    const cooked = relativeDate(entry.recipe.lastCooked, locale.value)
    if (cooked) parts.push(t('rd_CookedAgo', {time: cooked}))
    return parts.join(' · ')
}

function recipeLink(entry: MealPlan) {
    return {name: 'RecipeViewPage', params: {id: String(entry.recipe!.id)}, query: {servings: String(entry.servings ?? '')}}
}

/** Kochmodus per Pfad verlinkt (Route `CookModePage` entsteht parallel) */
function cookLink(entry: MealPlan) {
    return `/recipe/${entry.recipe!.id}/cook?servings=${encodeURIComponent(String(entry.servings ?? ''))}`
}

</script>

<style scoped>
.rd-today {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.rd-today__head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
}

.rd-today__more {
    min-height: 44px;
    display: inline-flex;
    align-items: center;
    margin: -12px 0;
}

.rd-today__card {
    overflow: hidden;
}

.rd-today__media {
    position: relative;
}

.rd-today__photo {
    width: 100%;
    aspect-ratio: 16 / 9;
    text-decoration: none;
}

.rd-today__initial {
    font-size: 44px;
    font-weight: 700;
    color: #7C4A1E;
}

.rd-today__badge {
    position: absolute;
    top: 12px;
    left: 12px;
    background: rgba(26, 26, 23, .78);
    color: #fff;
    font-size: 12px;
    font-weight: 700;
    padding: 6px 10px;
    border-radius: 999px;
}

.rd-today__menu {
    position: absolute;
    top: 8px;
    right: 8px;
}

.rd-today__menu :deep(.v-btn) {
    background: var(--surface);
    color: var(--ink);
    opacity: .92;
    width: 44px;
    height: 44px;
}

.rd-today__body {
    padding: 16px 20px 20px;
    display: flex;
    align-items: center;
    gap: 16px;
}

.rd-today__text {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
}

.rd-today__name {
    font-size: 18px;
    line-height: 24px;
    font-weight: 700;
    color: var(--ink) !important;
    text-decoration: none;
}

.rd-today__name--btn {
    background: none;
    border: 0;
    padding: 0;
    text-align: left;
    cursor: pointer;
    color: var(--ink);
}

.rd-today__cook {
    flex: none;
    font-size: 14px;
}

.rd-today__empty {
    padding: 24px 20px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
}

.rd-today__empty-icon {
    color: var(--accent-ink);
    margin-bottom: 4px;
}

.rd-today__empty-title {
    font-size: 16px;
    font-weight: 700;
}

.rd-today__empty-actions {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    margin-top: 10px;
}

.rd-today__empty-actions .rd-btn {
    font-size: 14px;
}

.rd-today__list {
    list-style: none;
    padding: 0;
    margin: 0;
    background: var(--surface);
    border-radius: 20px;
    box-shadow: var(--shadow-sm);
}

.rd-today__row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 8px 10px 12px;
    border-top: 1px solid var(--line);
}

.rd-today__row:first-child {
    border-top: 0;
}

.rd-today__thumb {
    width: 48px;
    height: 48px;
    border-radius: 14px;
    flex: none;
    font-weight: 700;
    font-size: 18px;
    text-decoration: none;
}

.rd-today__row-text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.rd-today__row-name {
    font-size: 14px;
    font-weight: 700;
    color: var(--ink) !important;
    text-decoration: none;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.rd-today__row-meta {
    font-size: 12px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-today__row-cook {
    background: var(--accent-soft);
    color: var(--accent-ink);
}

.rd-today__row--add {
    padding: 4px 8px;
}

.rd-today__add {
    width: 100%;
    min-height: 44px;
    display: flex;
    align-items: center;
    gap: 8px;
    border: 0;
    background: none;
    color: var(--accent-ink);
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    padding: 0 6px;
    border-radius: 12px;
}

.rd-today__skeleton {
    overflow: hidden;
}

.rd-today__skeleton-photo {
    display: block;
    aspect-ratio: 16 / 9;
    background: var(--surface2);
}

.rd-today__skeleton-line {
    display: block;
    height: 16px;
    width: 60%;
    margin: 20px;
    border-radius: 8px;
    background: var(--surface2);
}
</style>
