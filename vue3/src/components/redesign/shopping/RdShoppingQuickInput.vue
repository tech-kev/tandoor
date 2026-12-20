<template>
    <div class="rd-shop-input d-print-none">
        <div class="rd-shop-input__wrap">
            <label class="rd-shop-input__field" :for="inputId">
                <rd-icon name="plus" :size="20" class="rd-shop-input__icon"></rd-icon>
                <span class="rd-sr-only">{{ $t('rd_ShoppingAddItem') }}</span>
                <input :id="inputId" ref="inputEl" v-model="text" type="text" autocomplete="off" enterkeyhint="done"
                       :placeholder="$t('rd_ShoppingInputPlaceholder')"
                       :role="autocomplete ? 'combobox' : undefined"
                       :aria-expanded="autocomplete ? showSuggestions : undefined"
                       :aria-controls="autocomplete ? listId : undefined"
                       :aria-autocomplete="autocomplete ? 'list' : undefined"
                       :aria-activedescendant="activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined"
                       @keydown="onKeydown" @input="onInput" @blur="onBlur" @focus="onInput">
                <v-progress-circular v-if="loading" indeterminate :size="18" :width="2" class="rd-shop-input__spinner"></v-progress-circular>
            </label>

            <ul v-if="showSuggestions" :id="listId" class="rd-shop-input__list" role="listbox" :aria-label="$t('rd_ShoppingSuggestions')">
                <li v-for="(f, i) in suggestions" :key="f.id" :id="`${listId}-${i}`" role="option" :aria-selected="i == activeIndex"
                    class="rd-shop-input__option" :class="{'rd-shop-input__option--active': i == activeIndex}"
                    @mousedown.prevent="selectFood(f)">
                    {{ f.name }}
                    <span v-if="f.supermarketCategory" class="rd-shop-input__cat">{{ f.supermarketCategory.name }}</span>
                </li>
            </ul>
        </div>

        <button type="button" class="rd-shop-input__btn" :aria-label="$t('Add')" @click="addFromText(); inputEl?.focus()">
            <rd-icon name="check" :size="22" :stroke-width="2.5"></rd-icon>
        </button>
    </div>
</template>

<script setup lang="ts">
import {computed, PropType, ref} from "vue";
import {ApiApi, Food, FoodSimple, ShoppingListEntry, Unit} from "@/openapi";
import RdIcon from "@/components/redesign/RdIcon.vue";
import {useShoppingStore} from "@/stores/ShoppingStore";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import {ErrorMessageType, useMessageStore} from "@/stores/MessageStore";

/**
 * Schnelleingabe der Einkaufsliste.
 * Gleiche Logik wie ShoppingListEntryInput: Freitext geht über den Zutaten-Parser (apiIngredientParserPostCreate),
 * im Autocomplete-Modus (Einstellung „New Input“) kann zusätzlich ein Lebensmittel aus der Suche (apiFoodList) gewählt werden (Menge 1).
 * Neue Einträge landen in den gerade gefilterten Einkaufslisten.
 * Anders als die alte klassische Eingabe wird der Text auch ohne Autocomplete geparst.
 */
const props = defineProps({
    mealPlanId: {type: Number as PropType<number | undefined>, required: false},
})

const uid = Math.floor(Math.random() * 100000)
const inputId = `rd-shop-input-${uid}`
const listId = `rd-shop-suggest-${uid}`

const inputEl = ref<HTMLInputElement | null>(null)
const text = ref('')
const loading = ref(false)

const suggestions = ref([] as Food[])
const suggestOpen = ref(false)
const activeIndex = ref(-1)
let searchTimeout = 0
let searchCounter = 0

const autocomplete = computed(() => useUserPreferenceStore().deviceSettings.shopping_input_autocomplete)
const showSuggestions = computed(() => autocomplete.value && suggestOpen.value && suggestions.value.length > 0 && text.value.trim() != '')

/**
 * Eintrag anlegen (wie ShoppingListEntryInput.addIngredient)
 */
function addIngredient(amount: number, unit: Unit | null, food: Food | FoodSimple | null) {
    const sle = {
        amount: amount > 0 ? amount : 1,
        unit: unit,
        food: food,
        shoppingLists: useShoppingStore().shoppingLists.filter(sl => useUserPreferenceStore().deviceSettings.shopping_selected_shopping_lists.includes(sl.id!))
    } as ShoppingListEntry

    if (props.mealPlanId) {
        sle.mealplanId = props.mealPlanId
    }

    loading.value = true
    useShoppingStore().createObject(sle, true).finally(() => {
        loading.value = false
    })
    text.value = ''
    closeSuggestions()
}

/**
 * Freitext über den Zutaten-Parser zerlegen und anlegen
 */
function addFromText() {
    const value = text.value.trim()
    if (value == '' || loading.value) return

    loading.value = true
    new ApiApi().apiIngredientParserPostCreate({ingredientParserRequest: {ingredient: value}}).then(r => {
        if (r.ingredient && r.ingredient.food) {
            addIngredient(r.ingredient.amount, r.ingredient.unit, r.ingredient.food)
        } else {
            loading.value = false
        }
    }).catch(err => {
        useMessageStore().addError(ErrorMessageType.CREATE_ERROR, err)
        loading.value = false
    })
}

function selectFood(food: Food) {
    addIngredient(1, null, food)
    inputEl.value?.focus()
}

/**
 * Lebensmittelsuche (verzögert) für die Vorschlagsliste
 */
function onInput() {
    if (!autocomplete.value) return
    const query = text.value.trim()
    clearTimeout(searchTimeout)
    activeIndex.value = -1
    if (query == '') {
        suggestions.value = []
        return
    }
    suggestOpen.value = true
    searchTimeout = window.setTimeout(() => {
        const current = ++searchCounter
        new ApiApi().apiFoodList({query: query, page: 1, pageSize: 6}).then(r => {
            if (current == searchCounter) suggestions.value = r.results
        }).catch(err => {
            useMessageStore().addError(ErrorMessageType.FETCH_ERROR, err)
        })
    }, 250)
}

function closeSuggestions() {
    suggestOpen.value = false
    activeIndex.value = -1
    suggestions.value = []
    clearTimeout(searchTimeout)
    searchCounter++
}

function onBlur() {
    suggestOpen.value = false
    activeIndex.value = -1
}

function onKeydown(e: KeyboardEvent) {
    if (e.key == 'Enter') {
        e.preventDefault()
        if (showSuggestions.value && activeIndex.value >= 0) {
            selectFood(suggestions.value[activeIndex.value])
        } else {
            addFromText()
        }
    } else if (showSuggestions.value && (e.key == 'ArrowDown' || e.key == 'ArrowUp')) {
        e.preventDefault()
        const n = suggestions.value.length
        activeIndex.value = e.key == 'ArrowDown' ? Math.min(activeIndex.value + 1, n - 1) : Math.max(activeIndex.value - 1, -1)
    } else if (e.key == 'Escape') {
        closeSuggestions()
    }
}
</script>

<style scoped>
.rd-shop-input {
    display: flex;
    gap: 8px;
}

.rd-shop-input__wrap {
    position: relative;
    flex: 1;
    min-width: 0;
}

.rd-shop-input__field {
    height: 52px;
    border-radius: 16px;
    background: var(--surface);
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 0 16px;
    box-shadow: var(--shadow);
    cursor: text;
}

.rd-shop-input__field:focus-within {
    outline: 2px solid var(--accent-ink);
    outline-offset: 0;
}

.rd-shop-input__field input:focus-visible {
    outline: none;
}

.rd-shop-input__icon {
    color: var(--ink2);
    flex: none;
}

.rd-shop-input__field input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: none;
    font-size: 16px;
    font-weight: 500;
    color: var(--ink);
}

.rd-shop-input__field input::placeholder {
    color: var(--ink3);
}

.rd-shop-input__spinner {
    color: var(--ink3);
    flex: none;
}

.rd-shop-input__btn {
    width: 52px;
    height: 52px;
    border-radius: 16px;
    border: 0;
    background: var(--accent);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
}

.rd-shop-input__list {
    position: absolute;
    z-index: 20;
    top: 58px;
    left: 0;
    right: 0;
    margin: 0;
    padding: 6px;
    list-style: none;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 16px;
    box-shadow: var(--shadow);
}

.rd-shop-input__option {
    min-height: 44px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 0 12px;
    border-radius: 12px;
    font-size: 16px;
    font-weight: 500;
    cursor: pointer;
}

.rd-shop-input__option--active, .rd-shop-input__option:hover {
    background: var(--surface2);
}

.rd-shop-input__cat {
    font-size: 12px;
    font-weight: 500;
    color: var(--ink3);
}
</style>
