<template>
    <div class="rd-shop-row" :class="{'rd-shop-row--done': done, 'rd-shop-row--mirror': mirrored}">
        <span v-if="lists.length > 0" class="rd-shop-row__lists" aria-hidden="true">
            <span v-for="l in lists" :key="l.id" :style="{background: l.color ?? undefined}"></span>
        </span>

        <button type="button" class="rd-shop-row__main" :role="'checkbox'" :aria-checked="selectEnabled ? selected : checked"
                @click="onMainClick">
            <span v-if="selectEnabled" class="rd-shop-row__box" :class="{'rd-shop-row__box--on': selected}" aria-hidden="true">
                <rd-icon v-if="selected" name="check" :size="14" :stroke-width="3.5"></rd-icon>
            </span>
            <span v-else class="rd-shop-row__circle" :class="{'rd-shop-row__circle--on': checked}" aria-hidden="true">
                <rd-icon v-if="checked" name="check" :size="14" :stroke-width="3.5"></rd-icon>
            </span>

            <span class="rd-shop-row__text">
                <span class="rd-shop-row__title">
                    <template v-for="(a, i) in amounts" :key="a.key">
                        <span v-if="i > 0" class="rd-shop-row__plus"> + </span>
                        <rd-icon v-if="a.checked && !done" name="check" :size="14" class="rd-shop-row__state rd-shop-row__state--checked"></rd-icon>
                        <rd-icon v-if="a.delayed" name="history" :size="14" class="rd-shop-row__state rd-shop-row__state--delayed"></rd-icon>
                        <b class="rd-num" :class="{'rd-shop-row__amount--muted': (a.checked && !done) || a.delayed}">{{ $n(a.amount) }}<template
                            v-if="a.unit">&nbsp;{{ pluralString(a.unit, a.amount) }}</template></b>
                    </template>
                    {{ ' ' + foodName }}
                </span>
                <span v-if="!done && (recipeChips.length > 0 || metaText)" class="rd-shop-row__info">
                    <span v-for="r in recipeChips" :key="r" class="rd-shop-row__src">{{ r }}</span>
                    <span v-if="metaText" class="rd-shop-row__meta">{{ metaText }}</span>
                </span>
            </span>
        </button>

        <button type="button" class="rd-shop-row__more d-print-none" :aria-label="$t('rd_ShoppingDetails', {food: foodName})" @click="dialog = true">
            <rd-icon name="more-vertical" :size="20"></rd-icon>
        </button>

        <shopping-line-item-dialog v-if="dialog" v-model="dialog" v-model:shopping-list-food="food"></shopping-line-item-dialog>
    </div>
</template>

<script setup lang="ts">
import {computed, PropType, ref} from "vue";
import RdIcon from "@/components/redesign/RdIcon.vue";
import ShoppingLineItemDialog from "@/components/dialogs/ShoppingLineItemDialog.vue";
import {IShoppingListFood} from "@/types/Shopping";
import {useShoppingStore} from "@/stores/ShoppingStore";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import {pluralString} from "@/utils/model_utils";
import {allChecked, lineAmounts, lineShoppingLists, lineSources} from "@/components/redesign/shopping/shoppingLine";

/**
 * Eine Zeile der Einkaufsliste (ein Lebensmittel mit 1..n Einträgen).
 * Klick auf die Zeile hakt ab (bzw. wählt im Auswahlmodus aus), der Punkte-Button öffnet den bestehenden ShoppingLineItemDialog.
 * Linkshänder-Modus spiegelt die Zeile: Detail-Button links, Abhak-Kreis rechts.
 */
const props = defineProps({
    shoppingListFood: {type: Object as PropType<IShoppingListFood>, required: true},
    done: {type: Boolean, default: false},
    selectEnabled: {type: Boolean, default: false},
    selected: {type: Boolean, default: false},
})
const emit = defineEmits<{ (e: 'select', value: boolean): void }>()

const dialog = ref(false)
const food = computed({
    get: () => props.shoppingListFood,
    set: () => {/* der Dialog ändert das Objekt direkt */},
})

const entries = computed(() => Array.from(props.shoppingListFood.entries.values()))
const checked = computed(() => allChecked(entries.value))
const amounts = computed(() => lineAmounts(entries.value))
const lists = computed(() => lineShoppingLists(entries.value))
const mirrored = computed(() => !!useUserPreferenceStore().userSettings.leftHanded)

const foodName = computed(() => pluralString(props.shoppingListFood.food, amounts.value.length > 1 ? 2 : amounts.value[0]?.amount ?? 1))

const sources = computed(() => lineSources(entries.value))
const recipeChips = computed(() => useUserPreferenceStore().deviceSettings.shopping_item_info_recipe ? sources.value.recipes : [])
const metaText = computed(() => {
    const parts: string[] = []
    const ds = useUserPreferenceStore().deviceSettings
    if (ds.shopping_item_info_mealplan && sources.value.mealPlans.length > 0) parts.push(sources.value.mealPlans.join(', '))
    if (ds.shopping_item_info_created_by && sources.value.authors.length > 0) parts.push(sources.value.authors.join(', '))
    return parts.join(' · ')
})

function onMainClick() {
    if (props.selectEnabled) {
        emit('select', !props.selected)
    } else {
        useShoppingStore().setEntriesCheckedState(entries.value, !checked.value, true)
    }
}
</script>

<style scoped>
.rd-shop-row {
    position: relative;
    display: flex;
    align-items: stretch;
}

.rd-shop-row--mirror, .rd-shop-row--mirror .rd-shop-row__main {
    flex-direction: row-reverse;
}

.rd-shop-row__lists {
    position: absolute;
    left: 0;
    top: 8px;
    bottom: 8px;
    width: 4px;
    display: flex;
    flex-direction: column;
    border-radius: 0 4px 4px 0;
    overflow: hidden;
}

.rd-shop-row__lists span {
    flex: 1;
}

.rd-shop-row__main {
    flex: 1;
    min-width: 0;
    min-height: 56px;
    border: 0;
    background: none;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 4px 8px 16px;
    cursor: pointer;
    color: var(--ink);
    text-align: left;
    border-radius: 16px;
}

.rd-shop-row--mirror .rd-shop-row__main {
    padding: 8px 16px 8px 4px;
}

.rd-shop-row--done .rd-shop-row__main {
    min-height: 48px;
}

.rd-shop-row__circle {
    width: 24px;
    height: 24px;
    border-radius: 12px;
    flex-shrink: 0;
    box-sizing: border-box;
    border: 2px solid var(--line-strong);
    background: var(--surface);
    display: flex;
    align-items: center;
    justify-content: center;
    color: #fff;
}

.rd-shop-row__circle--on {
    border: 0;
    background: var(--green-fill);
}

.rd-shop-row__box {
    width: 24px;
    height: 24px;
    border-radius: 7px;
    flex-shrink: 0;
    box-sizing: border-box;
    border: 2px solid var(--ink3);
    display: flex;
    align-items: center;
    justify-content: center;
    color: #fff;
}

.rd-shop-row__box--on {
    border: 0;
    background: var(--accent);
}

.rd-shop-row__text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.rd-shop-row__title {
    font-size: 16px;
    line-height: 22px;
    font-weight: 500;
    overflow-wrap: anywhere;
}

.rd-shop-row__title b {
    font-weight: 700;
}

.rd-shop-row--done .rd-shop-row__title {
    font-size: 15px;
    text-decoration: line-through;
}

.rd-shop-row__plus {
    color: var(--ink3);
}

.rd-shop-row__state {
    vertical-align: -2px;
    margin-right: 2px;
}

.rd-shop-row__state--checked {
    color: var(--green-ink);
}

.rd-shop-row__state--delayed {
    color: var(--blue-ink);
}

.rd-shop-row__amount--muted {
    color: var(--ink3);
}

.rd-shop-row__info {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 8px;
}

.rd-shop-row__src {
    font-size: 12px;
    line-height: 16px;
    font-weight: 700;
    color: var(--accent-ink);
    background: var(--accent-soft);
    padding: 2px 8px;
    border-radius: 999px;
}

.rd-shop-row__meta {
    font-size: 12px;
    font-weight: 500;
    color: var(--ink3);
}

.rd-shop-row__more {
    flex: none;
    width: 44px;
    min-height: 44px;
    border: 0;
    background: none;
    color: var(--ink3);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    border-radius: 14px;
    margin: 6px 4px;
}

.rd-shop-row__more:hover, .rd-shop-row__main:hover {
    background: var(--surface2);
}

.rd-shop-row--done .rd-shop-row__main:hover {
    background: none;
}

@media (hover: none) {
    .rd-shop-row__more:hover, .rd-shop-row__main:hover {
        background: none;
    }
}
</style>
