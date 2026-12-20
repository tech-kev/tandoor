<template>
    <div class="rd-ings" :class="`rd-ings--${variant}`">
        <div v-for="group in groups" :key="group.key" class="rd-ings__group">
            <div class="rd-ings__group-title" v-if="group.title">
                <span class="rd-label">{{ group.title }}</span>
                <router-link v-if="group.recipeId" :to="{name: 'RecipeViewPage', params: {id: group.recipeId}}" target="_blank"
                             class="rd-ings__group-link rd-focus" :aria-label="$t('rd_OpenInNewTab')" :title="$t('rd_OpenInNewTab')">
                    <rd-icon name="external" :size="14"></rd-icon>
                </router-link>
            </div>
            <div class="rd-ings__list">
                <template v-for="row in group.rows" :key="row.key">
                    <div v-if="row.isHeader" class="rd-ings__header">{{ row.ingredient.note }}</div>
                    <div v-else class="rd-ings__row" :class="{'rd-ings__row--checked': checked[row.key]}">
                        <button type="button" role="checkbox" class="rd-ings__toggle rd-focus" :aria-checked="!!checked[row.key]"
                                @click="toggle(row.key)" v-if="selectable">
                            <span class="rd-ings__box" aria-hidden="true"><rd-icon name="check" :size="variant == 'mobile' ? 14 : 12" :stroke-width="3.5"></rd-icon></span>
                            <span class="rd-ings__amount rd-num" v-html="amountUnitHtml(row.ingredient, factor)"></span>
                            <span class="rd-ings__name">
                                <span>{{ foodName(row.ingredient, factor) || row.ingredient.note }}</span>
                                <span class="rd-ings__note" v-if="row.ingredient.note && row.ingredient.food">{{ row.ingredient.note }}</span>
                            </span>
                            <span class="rd-ings__onhand" v-if="isOnHand(row.ingredient)">{{ $t('rd_OnHand') }}</span>
                        </button>
                        <div v-else class="rd-ings__toggle rd-ings__toggle--static">
                            <span class="rd-ings__amount rd-num" v-html="amountUnitHtml(row.ingredient, factor)"></span>
                            <span class="rd-ings__name">
                                <span>{{ foodName(row.ingredient, factor) || row.ingredient.note }}</span>
                                <span class="rd-ings__note" v-if="row.ingredient.note && row.ingredient.food">{{ row.ingredient.note }}</span>
                            </span>
                            <span class="rd-ings__onhand" v-if="isOnHand(row.ingredient)">{{ $t('rd_OnHand') }}</span>
                        </div>

                        <!-- Lebensmittel verlinkt auf sein Rezept oder seine URL -->
                        <router-link v-if="row.ingredient.food?.recipe" :to="{name: 'RecipeViewPage', params: {id: row.ingredient.food.recipe.id}}"
                                     class="rd-ings__icon rd-focus" :aria-label="$t('rd_OpenLinkedRecipe', {name: row.ingredient.food.name})"
                                     :title="$t('rd_OpenLinkedRecipe', {name: row.ingredient.food.name})">
                            <rd-icon name="book" :size="16"></rd-icon>
                        </router-link>
                        <a v-else-if="row.ingredient.food?.url" :href="row.ingredient.food.url" target="_blank" rel="noopener"
                           class="rd-ings__icon rd-focus" :aria-label="$t('rd_OpenFoodUrl', {name: row.ingredient.food.name})"
                           :title="$t('rd_OpenFoodUrl', {name: row.ingredient.food.name})">
                            <rd-icon name="external" :size="16"></rd-icon>
                        </a>

                        <!-- Menü pro Zutat: Skalieren, Einkauf, Lebensmittel/Einheit bearbeiten (wie StepsOverview) -->
                        <button type="button" class="rd-ings__icon rd-focus d-print-none" v-if="showActions"
                                :aria-label="$t('rd_IngredientActions', {name: foodName(row.ingredient, factor)})">
                            <rd-icon name="more-vertical" :size="18"></rd-icon>
                            <v-menu activator="parent" location="bottom end">
                                <v-list density="compact">
                                    <v-list-item prepend-icon="fa-solid fa-sort-numeric-up" v-if="row.ingredient.amount">
                                        {{ $t('Scale') }}
                                        <number-scaler-dialog :number="row.ingredient.amount * factor"
                                                              @confirm="(target: number) => emit('scale', target / row.ingredient.amount)"></number-scaler-dialog>
                                    </v-list-item>
                                    <v-list-item prepend-icon="$shopping" @click="addToShopping(row.ingredient)">
                                        {{ $t('Shopping') }}
                                    </v-list-item>
                                    <v-list-item link v-if="row.ingredient.food" :to="{name: 'ModelEditPage', params: {model: 'Food', id: row.ingredient.food.id}}"
                                                 :prepend-icon="TFood.icon">
                                        {{ $t('Food') }}
                                    </v-list-item>
                                    <v-list-item link v-if="row.ingredient.unit" :to="{name: 'ModelEditPage', params: {model: 'Unit', id: row.ingredient.unit.id}}"
                                                 :prepend-icon="TUnit.icon">
                                        {{ $t('Unit') }}
                                    </v-list-item>
                                </v-list>
                            </v-menu>
                        </button>
                    </div>
                </template>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import {PropType} from "vue";
import {ApiApi, Ingredient, ShoppingListEntry} from "@/openapi";
import RdIcon from "@/components/redesign/RdIcon.vue";
import NumberScalerDialog from "@/components/inputs/NumberScalerDialog.vue";
import {TFood, TUnit} from "@/types/Models";
import {ErrorMessageType, PreparedMessage, useMessageStore} from "@/stores/MessageStore";
import {amountUnitHtml, foodName, isOnHand, RdIngredientGroup} from "@/components/redesign/recipe/recipe_utils";

/**
 * Zutatenliste der neuen Rezeptansicht: gruppiert, abhakbar, „vorrätig“, Menü pro Zutat
 */
const props = defineProps({
    groups: {type: Array as PropType<RdIngredientGroup[]>, required: true},
    factor: {type: Number, required: true},
    variant: {type: String as PropType<'mobile' | 'desktop'>, default: 'mobile'},
    showActions: {type: Boolean, default: false},
    selectable: {type: Boolean, default: true},
})

const emit = defineEmits<{ scale: [factor: number] }>()

const checked = defineModel<Record<string, boolean>>('checked', {default: () => ({})})

function toggle(key: string) {
    checked.value = {...checked.value, [key]: !checked.value[key]}
}

/**
 * eine Zutat auf die Einkaufsliste (wie IngredientsTable.addToShopping)
 */
function addToShopping(ingredient: Ingredient) {
    const api = new ApiApi()
    const entry = {
        amount: ingredient.amount * props.factor,
        unit: ingredient.unit,
        food: ingredient.food,
    } as ShoppingListEntry
    api.apiShoppingListEntryCreate({shoppingListEntry: entry}).then(() => {
        useMessageStore().addPreparedMessage(PreparedMessage.CREATE_SUCCESS)
    }).catch(err => {
        useMessageStore().addError(ErrorMessageType.CREATE_ERROR, err)
    })
}
</script>

<style scoped>
.rd-ings {
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.rd-ings__group {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.rd-ings--desktop .rd-ings__group {
    gap: 4px;
}

.rd-ings__group-title {
    display: flex;
    align-items: center;
    gap: 6px;
}

.rd-ings__group-link {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 8px;
    color: var(--ink3) !important;
}

.rd-ings--mobile .rd-ings__list {
    background: var(--surface);
    border-radius: 20px;
    padding: 4px 0;
    box-shadow: var(--shadow-sm);
}

.rd-ings__header {
    padding: 12px 16px 4px;
    font-size: 14px;
    font-weight: 700;
    color: var(--ink);
}

.rd-ings--desktop .rd-ings__header {
    padding: 8px 8px 2px;
}

.rd-ings__row {
    display: flex;
    align-items: center;
    color: var(--ink);
}

.rd-ings--mobile .rd-ings__row {
    padding-right: 8px;
}

.rd-ings__toggle {
    flex: 1;
    min-width: 0;
    border: 0;
    background: none;
    display: flex;
    align-items: center;
    gap: 12px;
    cursor: pointer;
    color: inherit;
    text-align: left;
    font: inherit;
}

.rd-ings__toggle--static {
    cursor: default;
}

.rd-ings--mobile .rd-ings__toggle {
    min-height: 56px;
    padding: 8px 8px 8px 16px;
}

.rd-ings--desktop .rd-ings__toggle {
    min-height: 44px;
    padding: 6px 8px;
    border-radius: 12px;
}

.rd-ings--desktop .rd-ings__toggle:hover {
    background: var(--bg);
}

.rd-ings__row--checked .rd-ings__toggle {
    opacity: .45;
    text-decoration: line-through;
}

.rd-ings__box {
    width: 24px;
    height: 24px;
    border-radius: 12px;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    color: transparent;
    background: var(--surface);
    border: 2px solid var(--line-strong);
    box-sizing: border-box;
}

.rd-ings--desktop .rd-ings__box {
    width: 22px;
    height: 22px;
    border-radius: 11px;
}

.rd-ings__row--checked .rd-ings__box {
    background: var(--green-fill);
    border-color: var(--green-fill);
    color: #fff;
}

.rd-ings__amount {
    width: 72px;
    flex-shrink: 0;
    font-size: 16px;
    font-weight: 700;
    overflow-wrap: anywhere;
}

.rd-ings--desktop .rd-ings__amount {
    width: 76px;
    font-size: 15px;
}

.rd-ings__name {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 16px;
    font-weight: 500;
}

.rd-ings--desktop .rd-ings__name {
    font-size: 15px;
}

.rd-ings__note {
    font-size: 12px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-ings__onhand {
    font-size: 12px;
    font-weight: 700;
    color: var(--green-ink);
    flex-shrink: 0;
}

.rd-ings__icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 44px;
    border: 0;
    border-radius: 10px;
    background: none;
    color: var(--ink3) !important;
    cursor: pointer;
    flex-shrink: 0;
}

.rd-ings__icon:hover {
    color: var(--ink) !important;
}
</style>
