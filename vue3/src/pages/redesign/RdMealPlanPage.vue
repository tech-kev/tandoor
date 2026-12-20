<template>
    <div class="rd-root rd-plan-page" :class="lgAndUp ? 'rd-plan-page--desk' : 'rd-plan-page--mob'">
        <header class="rd-plan-head">
            <div class="rd-plan-head__titles">
                <span class="rd-meta rd-plan-head__range" v-if="viewMode == 'week'">
                    <span>{{ lgAndUp ? `${$t('rd_CalendarWeek', {week: weekStart.weekNumber})} · ` : '' }}{{ rangeLabel }}</span>
                    <button v-if="!lgAndUp && !isCurrentWeek" type="button" class="rd-plan-head__today rd-link rd-focus d-print-none" @click="goToday()">
                        {{ $t('Today') }}
                    </button>
                </span>
                <h1 :class="lgAndUp ? 'rd-h1-desktop' : 'rd-h1'">{{ $t('rd_NavMealPlan') }}</h1>
            </div>

            <div class="rd-plan-head__actions d-print-none">
                <rd-segment v-if="lgAndUp" v-model="viewMode" :items="viewItems" :label="$t('rd_PlanView')" class="rd-plan-head__segment"></rd-segment>
                <template v-if="viewMode == 'week'">
                    <button type="button" class="rd-plan-head__nav rd-focus" :aria-label="$t('rd_PreviousWeek')" @click="shiftWeek(-1)">
                        <rd-icon name="chevron-left"></rd-icon>
                    </button>
                    <button v-if="lgAndUp" type="button" class="rd-plan-head__nav rd-plan-head__nav--text rd-focus" @click="goToday()">{{ $t('Today') }}</button>
                    <button type="button" class="rd-plan-head__nav rd-focus" :aria-label="$t('rd_NextWeek')" @click="shiftWeek(1)">
                        <rd-icon name="chevron-right"></rd-icon>
                    </button>
                </template>
                <button v-if="lgAndUp" type="button" class="rd-btn rd-btn--primary rd-plan-head__create" @click="openCreate(defaultCreateDay, undefined)">
                    <rd-icon name="plus" :size="16" :stroke-width="2.5"></rd-icon>
                    {{ $t('rd_PlanEntry') }}
                </button>
                <rd-meal-plan-tools-menu v-model:view-mode="viewMode" :show-view-toggle="!lgAndUp" :round="!lgAndUp"></rd-meal-plan-tools-menu>
            </div>
        </header>

        <template v-if="viewMode == 'week'">
            <v-progress-linear v-if="useMealPlanStore().loading" indeterminate color="primary" class="rd-plan-page__loading" height="2"></v-progress-linear>

            <rd-plan-week-mobile v-if="!lgAndUp" v-model="selectedDayKey" :days="days" :meal-types="mealTypes" :plans="weekPlans"
                                 @edit="openEdit" @create="openCreate"></rd-plan-week-mobile>

            <section v-else class="rd-plan-desk">
                <rd-plan-week-desktop class="rd-plan-desk__grid" :days="days" :meal-types="mealTypes" :plans="weekPlans"
                                      @edit="openEdit" @create="openCreate" @move="movePlan"></rd-plan-week-desktop>
                <rd-plan-shopping-sidebar class="rd-plan-desk__side" :plan-ids="weekPlanIds" :can-add-week="hasRecipesWithoutShopping"
                                          @add-week="weekShoppingDialog = true"></rd-plan-shopping-sidebar>
            </section>

            <div v-if="!lgAndUp" class="rd-plan-cta d-print-none">
                <button type="button" class="rd-btn rd-btn--primary rd-plan-cta__btn" @click="weekShoppingDialog = true">
                    <rd-icon name="cart"></rd-icon>
                    {{ $t('rd_WeekToShopping') }}
                </button>
            </div>
        </template>

        <rd-meal-plan-calendar v-else class="rd-plan-page__calendar"></rd-meal-plan-calendar>

        <rd-week-shopping-dialog v-model="weekShoppingDialog" :plans="weekPlans"></rd-week-shopping-dialog>

        <!-- bestehender MealPlanEditor im Dialog (mobil im Vollbild) -->
        <model-edit-dialog model="MealPlan" v-model="editorOpen" :item="(editItem as any)" :item-defaults="editDefaults" :close-after-create="false"
                           :fullscreen="!lgAndUp" :transition="lgAndUp ? undefined : 'dialog-bottom-transition'"
                           @create="(arg: MealPlan) => useMealPlanStore().plans.set(arg.id!, arg)"></model-edit-dialog>
    </div>
</template>

<script setup lang="ts">
import {computed, onMounted, ref, watch} from "vue";
import {useDisplay} from "vuetify";
import {useI18n} from "vue-i18n";
import {useStorage} from "@vueuse/core";
import {DateTime} from "luxon";
import {ApiApi, MealPlan, MealType} from "@/openapi";
import {useMealPlanStore} from "@/stores/MealPlanStore";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import {ErrorMessageType, useMessageStore} from "@/stores/MessageStore";
import ModelEditDialog from "@/components/dialogs/ModelEditDialog.vue";
import RdIcon from "@/components/redesign/RdIcon.vue";
import RdSegment from "@/components/redesign/RdSegment.vue";
import RdPlanWeekMobile from "@/components/redesign/mealplan/RdPlanWeekMobile.vue";
import RdPlanWeekDesktop from "@/components/redesign/mealplan/RdPlanWeekDesktop.vue";
import RdPlanShoppingSidebar from "@/components/redesign/mealplan/RdPlanShoppingSidebar.vue";
import RdWeekShoppingDialog from "@/components/redesign/mealplan/RdWeekShoppingDialog.vue";
import RdMealPlanToolsMenu from "@/components/redesign/mealplan/RdMealPlanToolsMenu.vue";
import RdMealPlanCalendar from "@/components/redesign/mealplan/RdMealPlanCalendar.vue";
import {dayKey, planCoversDay, shiftedPlanDates, slotMealTypes, startOfPlanWeek, weekDays} from "@/components/redesign/mealplan/mealPlanUtils";

/**
 * Wochenplan im Redesign. Mobil: Wochenleiste + gewählter Tag mit Slots je Mahlzeittyp.
 * Desktop: 7-Spalten-Raster mit Drag & Drop und Einkaufs-Seitenleiste.
 * Die bisherige Kalender-Ansicht (MealPlanView) bleibt über den Umschalter „Kalender“ erreichbar.
 */
const {lgAndUp} = useDisplay()
const {t, locale} = useI18n()

/** gewählte Ansicht, pro Gerät gemerkt */
const viewMode = useStorage<'week' | 'calendar'>('rd_mealplan_view', 'week')
const viewItems = computed(() => [
    {title: t('Week'), value: 'week' as const},
    {title: t('Calendar'), value: 'calendar' as const},
])

const mealTypesLoaded = ref([] as MealType[])

/** beliebiger Tag der angezeigten Woche */
const anchor = ref(DateTime.now().startOf('day'))
const selectedDayKey = ref(dayKey(DateTime.now()))

const startingDay = computed(() => useUserPreferenceStore().deviceSettings.mealplan_startingDayOfWeek ?? 1)
const weekStart = computed(() => startOfPlanWeek(anchor.value, startingDay.value))
const days = computed(() => weekDays(weekStart.value))
const isCurrentWeek = computed(() => days.value.some(d => d.isToday))

const rangeLabel = computed(() => {
    const fmt = new Intl.DateTimeFormat(locale.value, {day: 'numeric', month: 'long'})
    return fmt.formatRange(weekStart.value.toJSDate(), weekStart.value.plus({days: 6}).toJSDate())
})

const weekPlans = computed(() => useMealPlanStore().planList.filter(p => days.value.some(d => planCoversDay(p, d.key))))
const weekPlanIds = computed(() => weekPlans.value.map(p => p.id!))
const hasRecipesWithoutShopping = computed(() => weekPlans.value.some(p => p.recipe && !p.shopping))
const mealTypes = computed(() => slotMealTypes(mealTypesLoaded.value, weekPlans.value))

/** neuer Eintrag über den Kopf-Button: heute, sonst erster Tag der Woche */
const defaultCreateDay = computed(() => days.value.find(d => d.isToday)?.key ?? days.value[0].key)

// editor dialog
const editorOpen = ref(false)
const editItem = ref<MealPlan | null>(null)
const editDefaults = ref({} as MealPlan)

const weekShoppingDialog = ref(false)

onMounted(() => {
    loadMealTypes()
    if (viewMode.value == 'week') {
        refreshWeek()
    }
})

watch(() => weekStart.value.toISODate(), () => {
    if (viewMode.value == 'week') refreshWeek()
})

watch(viewMode, (mode) => {
    // the calendar loads its own (larger) period, the week view needs its week again afterwards
    if (mode == 'week') refreshWeek()
})

/**
 * keep the selected day inside the shown week (e.g. after changing the first weekday in the settings)
 */
watch(days, (newDays) => {
    if (!newDays.some(d => d.key == selectedDayKey.value)) {
        selectedDayKey.value = (newDays.find(d => d.isToday) ?? newDays[0]).key
    }
})

function loadMealTypes() {
    new ApiApi().apiMealTypeList({pageSize: 100}).then(r => {
        mealTypesLoaded.value = r.results
    }).catch(err => {
        useMessageStore().addError(ErrorMessageType.FETCH_ERROR, err)
    })
}

/**
 * load the shown week; the API filters by the end date, so a second week is included for entries spanning several days
 */
function refreshWeek() {
    useMealPlanStore().refreshFromAPI(weekStart.value.toJSDate(), weekStart.value.plus({days: 13}).toJSDate())
}

function shiftWeek(weeks: number) {
    anchor.value = anchor.value.plus({weeks: weeks})
    selectedDayKey.value = DateTime.fromISO(selectedDayKey.value).plus({weeks: weeks}).toISODate() as string
}

function goToday() {
    anchor.value = DateTime.now().startOf('day')
    selectedDayKey.value = dayKey(DateTime.now())
}

function openEdit(plan: MealPlan) {
    editItem.value = plan
    editDefaults.value = {} as MealPlan
    editorOpen.value = true
}

/**
 * new entry with date (and meal type) preset
 */
function openCreate(key: string, mealType: MealType | undefined) {
    editItem.value = null
    const date = DateTime.fromISO(key).set({hour: 12}).toJSDate()
    const defaults = {fromDate: date, toDate: date} as MealPlan
    if (mealType) {
        defaults.mealType = mealType
    }
    editDefaults.value = defaults
    editorOpen.value = true
}

/**
 * drag & drop in the desktop grid: move to another day/meal type (time and duration stay), with Ctrl copy (incl. shopping)
 */
function movePlan(plan: MealPlan, key: string, mealType: MealType, copy: boolean) {
    const store = useMealPlanStore()
    const dates = shiftedPlanDates(plan, key)

    if (copy) {
        const newPlan = {...plan, ...dates, mealType: mealType, addshopping: plan.shopping} as MealPlan
        delete newPlan.id
        store.createObject(newPlan)
        return
    }

    if (dayKey(plan.fromDate) == key && plan.mealType?.id == mealType.id) {
        return
    }

    // optimistic update, reverted if the server rejects it (updateObject only replaces the entry on success)
    const moved = {...plan, ...dates, mealType: mealType} as MealPlan
    store.plans.set(plan.id!, moved)
    store.updateObject(moved).then(() => {
        if (store.plans.get(plan.id!) === moved) {
            store.plans.set(plan.id!, plan)
        }
    })
}
</script>

<style scoped>
.rd-plan-page--mob {
    padding: 24px 0 112px;
}

.rd-plan-page--desk {
    max-width: 1280px;
    margin: 0 auto;
    padding: 24px 32px 64px;
    display: flex;
    flex-direction: column;
    gap: 24px;
}

.rd-plan-head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
}

.rd-plan-page--mob .rd-plan-head {
    padding: 0 24px;
}

.rd-plan-page--desk .rd-plan-head {
    flex-wrap: wrap;
}

.rd-plan-head__titles {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
}

.rd-plan-head__range {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 20px;
}

.rd-plan-head__today {
    border: 0;
    background: none;
    padding: 0;
    cursor: pointer;
    font-family: inherit;
    min-height: 32px;
}

.rd-plan-head__actions {
    display: flex;
    gap: 8px;
    align-items: center;
    flex-wrap: wrap;
    justify-content: flex-end;
}

.rd-plan-head__segment {
    min-width: 220px;
    margin-right: 8px;
}

.rd-plan-head__nav {
    width: 44px;
    height: 44px;
    border-radius: 14px;
    border: 1px solid var(--line-strong);
    background: var(--surface);
    color: var(--ink);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    font-family: inherit;
    flex: none;
}

.rd-plan-page--mob .rd-plan-head__nav {
    border-radius: 22px;
}

.rd-plan-head__nav--text {
    width: auto;
    padding: 0 16px;
    font-size: 14px;
    font-weight: 700;
}

.rd-plan-head__create {
    font-size: 14px;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .25);
}

.rd-plan-page__loading {
    position: fixed !important;
    top: 0;
    left: 0;
    right: 0;
    z-index: 1010;
}

.rd-plan-desk {
    display: flex;
    flex-wrap: wrap;
    gap: 24px;
    align-items: flex-start;
}

.rd-plan-desk__grid {
    flex: 999 1 760px;
}

.rd-plan-desk__side {
    flex: 1 1 340px;
    max-width: 380px;
}

.rd-plan-cta {
    position: fixed;
    left: 16px;
    right: 16px;
    bottom: calc(64px + env(safe-area-inset-bottom) + 16px);
    z-index: 5;
}

.rd-plan-cta__btn {
    width: 100%;
    height: 56px;
    border-radius: 18px;
    padding: 0 12px;
    font-size: 16px;
    gap: 10px;
    white-space: nowrap;
    letter-spacing: -0.01em;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .25), 0 8px 20px rgba(194, 65, 12, .28);
}

.rd-plan-page--mob .rd-plan-page__calendar {
    margin: 16px 8px 0;
    height: calc(100dvh - 64px - 140px);
}
</style>
