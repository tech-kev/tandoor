<template>
    <div class="rd-plan-mobile">
        <!-- Wochenleiste: Tag wählen -->
        <div role="tablist" :aria-label="$t('rd_Weekdays')" class="rd-plan-mobile__strip" @keydown="onStripKeydown">
            <button v-for="(d, i) in days" :key="d.key" ref="dayButtons" type="button" role="tab" class="rd-plan-mobile__day rd-focus"
                    :class="{'rd-plan-mobile__day--on': d.key == selected}" :aria-selected="d.key == selected" :tabindex="d.key == selected ? 0 : -1"
                    :aria-label="d.date.setLocale(locale).toLocaleString({weekday: 'long', day: 'numeric', month: 'long'}) + (dayHasPlans(d.key) ? ', ' + $t('rd_HasEntries') : '')"
                    @click="selected = d.key">
                <span class="rd-plan-mobile__day-short">{{ weekdayShort(d) }}</span>
                <span class="rd-plan-mobile__day-num rd-num">{{ d.date.day }}</span>
                <span class="rd-plan-mobile__dot" :class="{'rd-plan-mobile__dot--on': dayHasPlans(d.key)}"></span>
            </button>
        </div>

        <!-- gewählter Tag -->
        <section v-if="selectedDay" role="tabpanel" class="rd-plan-mobile__dayview" :aria-label="dayTitle">
            <div class="rd-plan-mobile__dayhead">
                <h2 class="rd-section-title">{{ dayTitle }}</h2>
                <span class="rd-meta">{{ $t('rd_RecipeCount', recipeCount) }}</span>
            </div>

            <div class="rd-plan-mobile__slots">
                <div v-for="mt in mealTypes" :key="mt.id" class="rd-plan-mobile__slot">
                    <h3 class="rd-label rd-plan-mobile__slot-label">
                        {{ mt.name }}
                    </h3>
                    <rd-plan-entry-card v-for="p in slotPlans(mt.id)" :key="p.id" :plan="p" variant="row" @edit="emit('edit', p)"></rd-plan-entry-card>
                    <button v-if="slotPlans(mt.id).length == 0" type="button" class="rd-plan-mobile__empty rd-focus d-print-none"
                            :aria-label="$t('rd_PlanSlotLabel', {meal: mt.name, day: dayTitle})" @click="emit('create', selectedDay.key, mt)">
                        <rd-icon name="plus" :size="18" :stroke-width="2.5"></rd-icon>
                        {{ $t('rd_PlanRecipeOrNote') }}
                    </button>
                </div>

                <!-- Einträge mit einem Mahlzeittyp ohne Slot gibt es nicht, aber weitere Einträge pro Tag schon -->
                <button type="button" class="rd-btn rd-btn--ghost rd-plan-mobile__more d-print-none" @click="emit('create', selectedDay.key, undefined)">
                    <rd-icon name="plus" :size="18"></rd-icon>
                    {{ $t('rd_PlanEntry') }}
                </button>
            </div>
        </section>
    </div>
</template>

<script setup lang="ts">
import {computed, PropType, ref} from "vue";
import {useI18n} from "vue-i18n";
import {MealPlan, MealType} from "@/openapi";
import RdIcon from "@/components/redesign/RdIcon.vue";
import RdPlanEntryCard from "@/components/redesign/mealplan/RdPlanEntryCard.vue";
import {PlanDay, planCoversDay, plansForSlot} from "@/components/redesign/mealplan/mealPlanUtils";

/**
 * mobile Wochenansicht: Wochenleiste mit 7 Tagen, darunter der gewählte Tag mit einem Slot je Mahlzeittyp
 */
const props = defineProps({
    days: {type: Array as PropType<PlanDay[]>, required: true},
    mealTypes: {type: Array as PropType<MealType[]>, required: true},
    plans: {type: Array as PropType<MealPlan[]>, required: true},
})

const emit = defineEmits<{
    edit: [plan: MealPlan],
    create: [dayKey: string, mealType: MealType | undefined],
}>()

const selected = defineModel<string>({required: true})

const {t, locale} = useI18n()
const dayButtons = ref<HTMLButtonElement[]>([])

const selectedDay = computed(() => props.days.find(d => d.key == selected.value))

const dayTitle = computed(() => {
    if (!selectedDay.value) return ''
    const label = selectedDay.value.date.setLocale(locale.value).toLocaleString({weekday: 'long', day: 'numeric', month: 'short'})
    return selectedDay.value.isToday ? `${label} · ${t('Today')}` : label
})

const recipeCount = computed(() => {
    if (!selectedDay.value) return 0
    return props.plans.filter(p => p.recipe && planCoversDay(p, selectedDay.value!.key)).length
})

function slotPlans(mealTypeId: number | undefined) {
    return plansForSlot(props.plans, selected.value, mealTypeId)
}

function dayHasPlans(key: string) {
    return props.plans.some(p => planCoversDay(p, key))
}

function weekdayShort(d: PlanDay) {
    return d.date.setLocale(locale.value).toLocaleString({weekday: 'short'}).replace(/\.$/, '')
}

/**
 * Pfeiltasten wechseln den Tag (Tablist-Muster)
 */
function onStripKeydown(e: KeyboardEvent) {
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!dir) return
    e.preventDefault()
    const idx = props.days.findIndex(d => d.key == selected.value)
    const next = Math.min(Math.max(idx + dir, 0), props.days.length - 1)
    selected.value = props.days[next].key
    dayButtons.value[next]?.focus()
}
</script>

<style scoped>
.rd-plan-mobile__strip {
    margin: 20px 16px 0;
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 4px;
}

.rd-plan-mobile__day {
    height: 72px;
    border-radius: 16px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    cursor: pointer;
    background: var(--surface);
    color: var(--ink);
    border: 1px solid var(--line);
    font-family: inherit;
    padding: 0;
}

.rd-plan-mobile__day--on {
    background: var(--inverse);
    color: var(--on-inverse);
    border-color: var(--inverse);
}

.rd-plan-mobile__day-short {
    font-size: 12px;
    font-weight: 500;
    opacity: .8;
}

.rd-plan-mobile__day-num {
    font-size: 18px;
    font-weight: 700;
}

.rd-plan-mobile__dot {
    width: 6px;
    height: 6px;
    border-radius: 3px;
    background: transparent;
}

.rd-plan-mobile__dot--on {
    background: var(--accent);
}

.rd-plan-mobile__day--on .rd-plan-mobile__dot--on {
    background: var(--accent-ink);
}

.rd-plan-mobile__dayhead {
    padding: 24px 24px 0;
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
}

.rd-plan-mobile__dayhead .rd-meta {
    white-space: nowrap;
}

.rd-plan-mobile__slots {
    padding: 12px 24px 0;
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.rd-plan-mobile__slot {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.rd-plan-mobile__slot-label {
    margin: 0;
}

.rd-plan-mobile__empty {
    font-family: inherit;
    height: 64px;
    border-radius: 20px;
    border: 2px dashed var(--line-strong);
    background: transparent;
    color: var(--ink2);
    font-size: 15px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    cursor: pointer;
}

.rd-plan-mobile__more {
    align-self: center;
}
</style>
