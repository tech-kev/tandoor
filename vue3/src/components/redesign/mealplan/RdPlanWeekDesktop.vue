<template>
    <div class="rd-plan-grid-scroll">
        <div class="rd-plan-grid" role="table" :aria-label="$t('rd_NavMealPlan')" :aria-rowcount="mealTypes.length + 1" :aria-colcount="8">
            <div class="rd-plan-grid__row" role="row">
                <span role="columnheader" class="rd-plan-grid__corner"><span class="rd-sr-only">{{ $t('Meal_Type') }}</span></span>
                <div v-for="d in days" :key="d.key" role="columnheader" class="rd-plan-grid__day" :class="{'rd-plan-grid__day--today': d.isToday}"
                     :aria-label="d.date.setLocale(locale).toLocaleString({weekday: 'long', day: 'numeric', month: 'long'})">
                    <span class="rd-plan-grid__day-short" aria-hidden="true">{{ weekdayShort(d) }}</span>
                    <span class="rd-plan-grid__day-num rd-num" aria-hidden="true">{{ d.date.day }}</span>
                </div>
            </div>

            <div v-for="mt in mealTypes" :key="mt.id" class="rd-plan-grid__row" role="row">
                <span role="rowheader" class="rd-label rd-plan-grid__meal">
                    {{ mt.name }}
                </span>
                <div v-for="d in days" :key="d.key" role="cell" class="rd-plan-grid__cell"
                     :class="{'rd-plan-grid__cell--drop': dropTarget == cellKey(d.key, mt.id)}"
                     @dragover="onDragOver($event, d.key, mt.id)" @dragleave="onDragLeave($event)" @drop="onDrop($event, d.key, mt)">
                    <div v-for="p in slotPlans(d.key, mt.id)" :key="p.id" class="rd-plan-grid__item" draggable="true"
                         @dragstart="onDragStart($event, p)" @dragend="onDragEnd">
                        <rd-plan-entry-card :plan="p" variant="tile" :highlight="d.isToday" @edit="emit('edit', p)"></rd-plan-entry-card>
                    </div>
                    <button v-if="slotPlans(d.key, mt.id).length == 0" type="button" class="rd-plan-grid__empty rd-focus d-print-none"
                            :aria-label="$t('rd_PlanSlotLabel', {meal: mt.name, day: d.date.setLocale(locale).toLocaleString({weekday: 'short', day: 'numeric', month: 'short'})})"
                            @click="emit('create', d.key, mt)">
                        <rd-icon name="plus" :size="18" :stroke-width="2.5"></rd-icon>
                    </button>
                </div>
            </div>
        </div>
        <p class="rd-meta rd-plan-grid__hint d-print-none">{{ $t('rd_DragHint') }}</p>
    </div>
</template>

<script setup lang="ts">
import {PropType, ref} from "vue";
import {useI18n} from "vue-i18n";
import {MealPlan, MealType} from "@/openapi";
import RdIcon from "@/components/redesign/RdIcon.vue";
import RdPlanEntryCard from "@/components/redesign/mealplan/RdPlanEntryCard.vue";
import {PlanDay, plansForSlot} from "@/components/redesign/mealplan/mealPlanUtils";

/**
 * Desktop-Wochenraster: Zeilen = Mahlzeittypen, Spalten = 7 Tage.
 * Einträge lassen sich per Drag & Drop auf andere Tage/Mahlzeittypen verschieben (mit Strg kopieren).
 */
const props = defineProps({
    days: {type: Array as PropType<PlanDay[]>, required: true},
    mealTypes: {type: Array as PropType<MealType[]>, required: true},
    plans: {type: Array as PropType<MealPlan[]>, required: true},
})

const emit = defineEmits<{
    edit: [plan: MealPlan],
    create: [dayKey: string, mealType: MealType | undefined],
    move: [plan: MealPlan, dayKey: string, mealType: MealType, copy: boolean],
}>()

const {locale} = useI18n()

const draggedPlan = ref<MealPlan | null>(null)
const dropTarget = ref('')

function cellKey(dayKey: string, mealTypeId: number | undefined) {
    return `${dayKey}|${mealTypeId}`
}

function slotPlans(dayKey: string, mealTypeId: number | undefined) {
    return plansForSlot(props.plans, dayKey, mealTypeId)
}

function weekdayShort(d: PlanDay) {
    return d.date.setLocale(locale.value).toLocaleString({weekday: 'short'}).replace(/\.$/, '')
}

function onDragStart(e: DragEvent, plan: MealPlan) {
    draggedPlan.value = plan
    if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'copyMove'
        e.dataTransfer.setData('text/plain', String(plan.id))
    }
}

function onDragOver(e: DragEvent, dayKey: string, mealTypeId: number | undefined) {
    if (!draggedPlan.value) return
    e.preventDefault()
    if (e.dataTransfer) {
        e.dataTransfer.dropEffect = e.ctrlKey ? 'copy' : 'move'
    }
    dropTarget.value = cellKey(dayKey, mealTypeId)
}

function onDragLeave(e: DragEvent) {
    const cell = e.currentTarget as HTMLElement
    if (!e.relatedTarget || !cell.contains(e.relatedTarget as Node)) {
        dropTarget.value = ''
    }
}

function onDrop(e: DragEvent, dayKey: string, mealType: MealType) {
    e.preventDefault()
    const plan = draggedPlan.value
    onDragEnd()
    if (plan) {
        emit('move', plan, dayKey, mealType, e.ctrlKey)
    }
}

function onDragEnd() {
    draggedPlan.value = null
    dropTarget.value = ''
}
</script>

<style scoped>
.rd-plan-grid-scroll {
    min-width: 0;
    overflow-x: auto;
    scrollbar-width: thin;
}

.rd-plan-grid {
    min-width: 820px;
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.rd-plan-grid__row {
    display: grid;
    grid-template-columns: 120px repeat(7, minmax(0, 1fr));
    gap: 8px;
}

.rd-plan-grid__day {
    height: 56px;
    border-radius: 16px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background: var(--surface);
    color: var(--ink);
    border: 1px solid var(--line);
}

.rd-plan-grid__day--today {
    background: var(--inverse);
    color: var(--on-inverse);
    border-color: var(--inverse);
}

.rd-plan-grid__day-short {
    font-size: 12px;
    font-weight: 500;
    opacity: .8;
}

.rd-plan-grid__day-num {
    font-size: 18px;
    font-weight: 700;
}

.rd-plan-grid__meal {
    padding-top: 16px;
    overflow-wrap: break-word;
    hyphens: auto;
}

.rd-plan-grid__cell {
    min-height: 112px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    border-radius: 16px;
    min-width: 0;
}

.rd-plan-grid__cell--drop {
    outline: 2px dashed var(--accent-ink);
    outline-offset: 2px;
    background: var(--accent-soft);
}

.rd-plan-grid__item {
    flex: 1;
    display: flex;
    min-width: 0;
}

.rd-plan-grid__empty {
    flex: 1;
    border-radius: 16px;
    border: 2px dashed var(--line-strong);
    background: transparent;
    color: var(--ink3);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    font-family: inherit;
}

.rd-plan-grid__empty:hover {
    color: var(--accent-ink);
    border-color: var(--accent-line);
}

.rd-plan-grid__hint {
    margin: 12px 0 0;
    font-size: 12px;
    color: var(--ink3);
}
</style>
