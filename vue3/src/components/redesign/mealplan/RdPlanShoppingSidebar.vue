<template>
    <aside class="rd-plan-shop rd-card-lg" :aria-label="title">
        <div class="rd-plan-shop__head">
            <h2 class="rd-section-title">{{ title }}</h2>
            <span class="rd-plan-shop__count rd-num" v-if="shoppingStore.initialized">{{ $t('rd_OpenCount', {n: openCount}) }}</span>
        </div>

        <v-progress-linear v-if="!shoppingStore.initialized" indeterminate color="primary" rounded></v-progress-linear>

        <template v-else>
            <p v-if="!hasWeekEntries && lines.length == 0" class="rd-meta rd-plan-shop__empty">{{ $t('rd_ShoppingListEmpty') }}</p>
            <p v-else-if="!hasWeekEntries" class="rd-meta rd-plan-shop__empty">{{ $t('rd_WeekShoppingEmpty') }}</p>

            <ul class="rd-plan-shop__list" v-if="lines.length > 0">
                <li v-for="l in visibleLines" :key="l.key">
                    <button type="button" role="checkbox" :aria-checked="l.checked" class="rd-plan-shop__row rd-focus"
                            :class="{'rd-plan-shop__row--done': l.checked}" @click="toggle(l)">
                        <span class="rd-plan-shop__box" :class="{'rd-plan-shop__box--on': l.checked}">
                            <rd-icon v-if="l.checked" name="check" :size="12" :stroke-width="3.5"></rd-icon>
                        </span>
                        <span class="rd-plan-shop__amount rd-num">{{ l.amount }}</span>
                        <span class="rd-plan-shop__name">{{ l.name }}</span>
                    </button>
                </li>
            </ul>
            <p v-if="lines.length > visibleLines.length" class="rd-meta rd-plan-shop__more">{{ $t('rd_MoreItems', {n: lines.length - visibleLines.length}) }}</p>
        </template>

        <button v-if="canAddWeek" type="button" class="rd-btn rd-btn--outline rd-plan-shop__btn d-print-none" @click="emit('addWeek')">
            <rd-icon name="cart" :size="18"></rd-icon>
            {{ $t('rd_WeekToShoppingShort') }}
        </button>
        <router-link :to="{name: 'ShoppingListPage'}" class="rd-btn rd-btn--soft rd-plan-shop__btn">{{ $t('rd_FullShoppingList') }}</router-link>
    </aside>
</template>

<script setup lang="ts">
import {computed, onMounted, PropType} from "vue";
import {useI18n} from "vue-i18n";
import {ShoppingListEntry} from "@/openapi";
import RdIcon from "@/components/redesign/RdIcon.vue";
import {useShoppingStore} from "@/stores/ShoppingStore";
import {isDelayed} from "@/utils/logic_utils";
import {pluralString} from "@/utils/model_utils";

/**
 * Desktop-Seitenleiste des Wochenplans: Einkaufslisten-Einträge der Rezepte dieser Woche (abhakbar).
 * Steht aus dieser Woche nichts auf der Liste, zeigt sie die übrigen offenen Einträge.
 * Daten und Abhaken kommen unverändert aus dem ShoppingStore.
 */
const props = defineProps({
    /** IDs der Wochenplan-Einträge der angezeigten Woche */
    planIds: {type: Array as PropType<number[]>, required: true},
    /** es gibt Rezepte in der Woche, die noch nicht auf der Einkaufsliste stehen */
    canAddWeek: {type: Boolean, default: false},
})

const emit = defineEmits<{ addWeek: [] }>()

const {t, locale} = useI18n()
const shoppingStore = useShoppingStore()

const MAX_LINES = 12

interface ShoppingLine {
    key: string,
    name: string,
    amount: string,
    checked: boolean,
    entries: ShoppingListEntry[],
}

onMounted(() => {
    // the mobile tab bar loads the shopping list, on desktop it might not be loaded yet
    if (!shoppingStore.initialized && !shoppingStore.currentlyUpdating) {
        shoppingStore.refreshFromAPI()
    }
})

const weekEntries = computed(() => {
    const ids = new Set(props.planIds)
    return Array.from(shoppingStore.entries.values()).filter(e => e.listRecipeData?.mealplan != null && ids.has(e.listRecipeData.mealplan))
})

const hasWeekEntries = computed(() => weekEntries.value.length > 0)

const title = computed(() => hasWeekEntries.value ? t('rd_WeekShoppingList') : t('Shopping_list'))

/**
 * entries grouped by food, amounts summed per unit. Without week entries: all open (not delayed) entries
 */
const lines = computed(() => {
    const source = hasWeekEntries.value ? weekEntries.value
        : Array.from(shoppingStore.entries.values()).filter(e => !e.checked && !isDelayed(e))

    const byFood = new Map<string, ShoppingListEntry[]>()
    source.forEach(e => {
        const key = e.food?.id != undefined ? `f${e.food.id}` : `e${e.id}`
        byFood.set(key, [...(byFood.get(key) ?? []), e])
    })

    const fmt = new Intl.NumberFormat(locale.value, {maximumFractionDigits: 2})
    const result = [] as ShoppingLine[]
    byFood.forEach((entries, key) => {
        const perUnit = new Map<string, { amount: number, unit: ShoppingListEntry['unit'] }>()
        entries.forEach(e => {
            const unitKey = e.unit?.id != undefined ? String(e.unit.id) : '-'
            const ua = perUnit.get(unitKey) ?? {amount: 0, unit: e.unit}
            ua.amount += e.amount ?? 0
            perUnit.set(unitKey, ua)
        })
        const amount = Array.from(perUnit.values()).filter(ua => ua.amount > 0)
            .map(ua => fmt.format(ua.amount) + (ua.unit ? ' ' + pluralString(ua.unit, ua.amount) : '')).join(' + ')
        const total = Array.from(perUnit.values()).reduce((s, ua) => s + ua.amount, 0)

        result.push({
            key: key,
            name: entries[0].food ? pluralString(entries[0].food as any, perUnit.size > 1 ? 2 : total || 1) : '',
            amount: amount,
            checked: entries.every(e => e.checked),
            entries: entries,
        })
    })

    return result.sort((a, b) => Number(a.checked) - Number(b.checked) || a.name.localeCompare(b.name, locale.value))
})

const visibleLines = computed(() => lines.value.slice(0, MAX_LINES))

const openCount = computed(() => lines.value.filter(l => !l.checked).length)

function toggle(line: ShoppingLine) {
    shoppingStore.setEntriesCheckedState(line.entries, !line.checked, true)
}
</script>

<style scoped>
.rd-plan-shop {
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.rd-plan-shop__head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
}

.rd-plan-shop__count {
    font-size: 13px;
    font-weight: 700;
    color: var(--ink2);
    white-space: nowrap;
}

.rd-plan-shop__empty, .rd-plan-shop__more {
    margin: 0;
}

.rd-plan-shop__list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
}

.rd-plan-shop__row {
    font-family: inherit;
    width: 100%;
    min-height: 44px;
    border: 0;
    background: none;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 4px 0;
    cursor: pointer;
    color: var(--ink);
    text-align: left;
    border-radius: 8px;
}

.rd-plan-shop__row--done {
    opacity: .45;
    text-decoration: line-through;
}

.rd-plan-shop__box {
    width: 22px;
    height: 22px;
    border-radius: 11px;
    flex-shrink: 0;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--surface);
    border: 2px solid var(--line-strong);
    color: #fff;
}

.rd-plan-shop__box--on {
    background: var(--green-fill);
    border-color: var(--green-fill);
}

.rd-plan-shop__amount {
    width: 72px;
    flex-shrink: 0;
    font-size: 14px;
    font-weight: 700;
    overflow-wrap: anywhere;
}

.rd-plan-shop__name {
    flex: 1;
    min-width: 0;
    font-size: 14px;
    font-weight: 500;
}

.rd-plan-shop__btn {
    width: 100%;
    min-height: 48px;
    padding: 0 12px;
    font-size: 14px;
}
</style>
