<template>
    <div class="rd-shop-recipes">
        <div class="rd-shop-recipes__add">
            <v-model-select model="Recipe" v-model="manualAddRecipe" density="comfortable" hide-details :placeholder="$t('rd_ShoppingAddRecipe')"
                            class="rd-shop-recipes__select"></v-model-select>
            <button type="button" class="rd-shop-recipes__add-btn" :aria-label="$t('rd_ShoppingAddRecipe')" :disabled="manualAddRecipe == undefined">
                <rd-icon name="plus" :size="22" :stroke-width="2.5"></rd-icon>
                <add-to-shopping-dialog v-if="manualAddRecipe != undefined" :recipe="manualAddRecipe"
                                        @created="useShoppingStore().refreshFromAPI(); manualAddRecipe = undefined"></add-to-shopping-dialog>
            </button>
        </div>

        <p v-if="recipes.length == 0" class="rd-meta rd-shop-recipes__empty">{{ $t('rd_ShoppingNoRecipes') }}</p>

        <ul v-else class="rd-shop-recipes__list">
            <li v-for="r in recipes" :key="r.id" class="rd-shop-recipes__item">
                <button type="button" class="rd-shop-recipes__servings rd-num" :aria-label="$t('rd_ShoppingServingsChange', {count: $n(r.servings)})">
                    {{ $n(r.servings) }}
                    <number-scaler-dialog v-if="r.mealplan == undefined" :number="r.servings" :title="$t('Servings')"
                                          @confirm="(servings: number) => updateRecipeServings(r, servings)"></number-scaler-dialog>
                    <model-edit-dialog v-else model="MealPlan" :item-id="r.mealplan" activator="parent"></model-edit-dialog>
                </button>

                <span class="rd-shop-recipes__text">
                    <router-link v-if="r.recipe" :to="{name: 'RecipeViewPage', params: {id: r.recipe}}" class="rd-shop-recipes__name">{{ r.recipeData?.name }}</router-link>
                    <span v-if="r.mealplan && r.mealPlanData" class="rd-shop-recipes__meta">
                        {{ r.mealPlanData.mealType?.name }} · {{ DateTime.fromJSDate(r.mealPlanData.fromDate).toLocaleString(DateTime.DATE_MED) }} · #{{ r.id }}
                    </span>
                </span>

                <button type="button" class="rd-shop-recipes__delete" :aria-label="$t('Delete') + ': ' + (r.recipeData?.name ?? r.name)">
                    <rd-icon name="trash" :size="20"></rd-icon>
                    <delete-confirm-dialog :object-name="r.name" :model-name="$t('ShoppingListRecipe')" @delete="deleteListRecipe(r)"></delete-confirm-dialog>
                </button>
            </li>
        </ul>
    </div>
</template>

<script setup lang="ts">
import {computed, ref} from "vue";
import {DateTime} from "luxon";
import {ApiApi, Recipe, ShoppingListRecipe} from "@/openapi";
import RdIcon from "@/components/redesign/RdIcon.vue";
import VModelSelect from "@/components/inputs/VModelSelect.vue";
import AddToShoppingDialog from "@/components/dialogs/AddToShoppingDialog.vue";
import NumberScalerDialog from "@/components/inputs/NumberScalerDialog.vue";
import ModelEditDialog from "@/components/dialogs/ModelEditDialog.vue";
import DeleteConfirmDialog from "@/components/dialogs/DeleteConfirmDialog.vue";
import {useShoppingStore} from "@/stores/ShoppingStore";
import {ErrorMessageType, PreparedMessage, useMessageStore} from "@/stores/MessageStore";

/**
 * Rezepte auf der Einkaufsliste (ehemals Reiter „Rezepte“ der ShoppingListView):
 * Rezept hinzufügen (AddToShoppingDialog), Portionen ändern (NumberScalerDialog bzw. MealPlan-Editor), löschen mit Bestätigung.
 */
const manualAddRecipe = ref<undefined | Recipe>(undefined)

const recipes = computed(() => useShoppingStore().getAssociatedRecipes())

/**
 * Portionen eines Einkaufsrezepts ändern (wie ShoppingListView.updateRecipeServings)
 */
function updateRecipeServings(recipe: ShoppingListRecipe, servings: number) {
    useShoppingStore().currentlyUpdating = true

    recipe.servings = servings
    new ApiApi().apiShoppingListRecipeUpdate({id: recipe.id!, shoppingListRecipe: recipe}).then(() => {
        useShoppingStore().currentlyUpdating = false
        useShoppingStore().refreshFromAPI()
        useMessageStore().addPreparedMessage(PreparedMessage.UPDATE_SUCCESS)
    }).catch(err => {
        useMessageStore().addError(ErrorMessageType.UPDATE_ERROR, err)
        useShoppingStore().currentlyUpdating = false
    })
}

/**
 * Einkaufsrezept löschen (wie ShoppingListView.deleteListRecipe)
 */
function deleteListRecipe(slr: ShoppingListRecipe) {
    new ApiApi().apiShoppingListRecipeDestroy({id: slr.id!}).then(() => {
        useShoppingStore().refreshFromAPI()
        useMessageStore().addPreparedMessage(PreparedMessage.DELETE_SUCCESS)
    }).catch(err => {
        useMessageStore().addError(ErrorMessageType.DELETE_ERROR, err)
    })
}
</script>

<style scoped>
.rd-shop-recipes {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.rd-shop-recipes__add {
    display: flex;
    gap: 8px;
    align-items: center;
}

.rd-shop-recipes__select {
    flex: 1;
    min-width: 0;
}

.rd-shop-recipes__add-btn {
    width: 48px;
    height: 48px;
    border-radius: 14px;
    border: 0;
    background: var(--accent);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex: none;
}

.rd-shop-recipes__add-btn:disabled {
    background: var(--surface2);
    color: var(--ink3);
    cursor: default;
}

.rd-shop-recipes__empty {
    margin: 4px 0;
}

.rd-shop-recipes__list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
}

.rd-shop-recipes__item {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 56px;
    border-top: 1px solid var(--line);
}

.rd-shop-recipes__item:first-child {
    border-top: 0;
}

.rd-shop-recipes__servings {
    min-width: 44px;
    height: 44px;
    padding: 0 10px;
    border-radius: 14px;
    border: 1px solid var(--accent-line);
    background: var(--accent-soft);
    color: var(--accent-ink);
    font-size: 16px;
    font-weight: 700;
    cursor: pointer;
    flex: none;
}

.rd-shop-recipes__text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.rd-shop-recipes__name {
    font-size: 16px;
    font-weight: 700;
    color: var(--ink) !important;
    text-decoration: none;
}

.rd-shop-recipes__name:hover {
    text-decoration: underline;
}

.rd-shop-recipes__meta {
    font-size: 12px;
    font-weight: 500;
    color: var(--ink3);
}

.rd-shop-recipes__delete {
    width: 44px;
    height: 44px;
    border: 0;
    border-radius: 14px;
    background: none;
    color: var(--ink3);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex: none;
}

.rd-shop-recipes__delete:hover {
    background: var(--red-soft);
    color: var(--red-ink);
}
</style>
