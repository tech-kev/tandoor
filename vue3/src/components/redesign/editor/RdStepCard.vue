<template>
    <article class="rd-step" :class="{'rd-step--desktop': desktop, 'rd-step--open': open}">
        <div class="rd-step__head">
            <span class="rd-step__grip rd-step-grip d-print-none" aria-hidden="true" :title="$t('rd_MoveStep')">
                <rd-icon name="grip" :size="18"></rd-icon>
            </span>
            <span class="rd-step__num rd-num" aria-hidden="true">{{ stepIndex + 1 }}</span>

            <template v-if="desktop">
                <input v-model="step.name" class="rd-input rd-step__name" :aria-label="$t('rd_StepName')"
                       :placeholder="$t('rd_StepFallback', {n: stepIndex + 1})">
                <rd-time-chip v-model="step.time"></rd-time-chip>
            </template>
            <button v-else type="button" class="rd-step__toggle rd-focus" :aria-expanded="open ? 'true' : 'false'" @click="open = !open">
                <span class="rd-step__title">
                    <span class="rd-step__title-name">{{ step.name || $t('rd_StepFallback', {n: stepIndex + 1}) }}</span>
                    <span class="rd-step__summary">{{ summary }}</span>
                </span>
                <rd-icon name="chevron-down" :size="20" class="rd-step__chevron"></rd-icon>
            </button>

            <button type="button" class="rd-step__icon-btn rd-focus" :aria-label="$t('rd_StepMenu')" :title="$t('rd_StepMenu')">
                <rd-icon name="more-vertical" :size="20"></rd-icon>
                <v-menu activator="parent" :close-on-content-click="false" v-model="menu">
                    <v-list density="comfortable">
                        <v-list-item v-if="!showFile && step.file == null" @click="showFile = true; open = true; menu = false">
                            <template #prepend><rd-icon name="paperclip" :size="18" class="me-4"></rd-icon></template>
                            {{ $t('rd_AddField', {field: $t('File')}) }}
                        </v-list-item>
                        <v-list-item v-if="!showRecipe && step.stepRecipe == null" @click="showRecipe = true; open = true; menu = false">
                            <template #prepend><rd-icon name="book" :size="18" class="me-4"></rd-icon></template>
                            {{ $t('rd_AddField', {field: $t('rd_SubRecipe')}) }}
                        </v-list-item>
                        <v-list-item>
                            <v-switch v-model="step.showIngredientsTable" :label="$t('ShowIngredients')" hide-details density="compact"></v-switch>
                        </v-list-item>
                        <v-list-item>
                            <v-switch v-model="step.showAsHeader" :label="$t('Show_as_header')" hide-details density="compact"></v-switch>
                        </v-list-item>
                        <v-list-item @click="dialogPaste = true; menu = false">
                            <template #prepend><rd-icon name="clipboard" :size="18" class="me-4"></rd-icon></template>
                            {{ $t('rd_PasteIngredients') }}
                        </v-list-item>
                        <v-divider></v-divider>
                        <v-list-item @click="emit('insertAfter'); menu = false">
                            <template #prepend><rd-icon name="plus" :size="18" class="me-4"></rd-icon></template>
                            {{ $t('rd_InsertStepAfter') }}
                        </v-list-item>
                        <v-list-item v-if="!isLast" @click="emit('mergeNext'); menu = false">
                            <template #prepend><rd-icon name="merge" :size="18" class="me-4"></rd-icon></template>
                            {{ $t('rd_MergeWithNext') }}
                        </v-list-item>
                        <v-list-item @click="emit('split'); menu = false" :disabled="!step.instruction">
                            <template #prepend><rd-icon name="scissors" :size="18" class="me-4"></rd-icon></template>
                            {{ $t('rd_SplitStep') }}
                        </v-list-item>
                        <v-list-item @click="emit('order'); menu = false">
                            <template #prepend><rd-icon name="arrow-up-down" :size="18" class="me-4"></rd-icon></template>
                            {{ $t('rd_ChangeOrder') }}
                        </v-list-item>
                        <v-divider></v-divider>
                        <v-list-item class="rd-step__danger" @click="emit('delete'); menu = false">
                            <template #prepend><rd-icon name="trash" :size="18" class="me-4"></rd-icon></template>
                            {{ $t('Delete') }}
                        </v-list-item>
                    </v-list>
                </v-menu>
            </button>
            <button v-if="desktop" type="button" class="rd-step__icon-btn rd-focus" :aria-expanded="open ? 'true' : 'false'"
                    :aria-label="step.name || $t('rd_StepFallback', {n: stepIndex + 1})" @click="open = !open">
                <rd-icon name="chevron-down" :size="20" class="rd-step__chevron"></rd-icon>
            </button>
        </div>

        <div v-if="open" class="rd-step__body">
            <div v-if="!desktop" class="rd-step__row">
                <input v-model="step.name" class="rd-input rd-step__name" :aria-label="$t('rd_StepName')"
                       :placeholder="$t('rd_StepFallback', {n: stepIndex + 1})">
                <rd-time-chip v-model="step.time"></rd-time-chip>
            </div>

            <v-defaults-provider :defaults="fieldDefaults">
                <div v-if="showRecipe || step.stepRecipe != null || showFile || step.file != null" class="rd-step__extras">
                    <v-model-select v-if="showRecipe || step.stepRecipe != null" model="Recipe" v-model="stepRecipe" :label="$t('rd_SubRecipe')" clearable hide-details> </v-model-select>
                    <v-model-select v-if="showFile || step.file != null" model="UserFile" v-model="step.file" :label="$t('File')" clearable hide-details></v-model-select>
                </div>

                <!-- ingredients: desktop as table with inline inputs -->
                <div v-if="desktop" class="rd-ings-table">
                    <div class="rd-ings-table__head" aria-hidden="true">
                        <span></span><span>{{ $t('Amount') }}</span><span>{{ $t('Unit') }}</span><span>{{ $t('Food') }}</span><span>{{ $t('Note') }}</span>
                    </div>
                    <vue-draggable v-model="step.ingredients" handle=".rd-ing-grip" group="ingredients" :on-sort="sortIngredients" :empty-insert-threshold="25"
                                   class="rd-ings-table__body">
                        <div v-for="(ingredient, index) in step.ingredients" :key="objectKey(ingredient)" class="rd-ings-table__item">
                            <div v-if="ingredient.originalText" class="rd-ings-table__original">
                                <rd-icon name="download" :size="12"></rd-icon>
                                {{ ingredient.originalText }}
                            </div>
                            <div class="rd-ings-table__row" :class="{'rd-ings-table__row--header': ingredient.isHeader}">
                                <span class="rd-ing-grip" aria-hidden="true" :title="$t('Move')">
                                    <rd-icon name="grip" :size="16"></rd-icon>
                                </span>
                                <template v-if="!ingredient.isHeader">
                                    <v-number-input :id="`rd_amount_${stepIndex}_${index}`" v-model="ingredient.amount" :label="$t('Amount')" control-variant="hidden"
                                                    :disabled="ingredient.noAmount" :precision="useUserPreferenceStore().userSettings.ingredientDecimals"></v-number-input>
                                    <v-model-select model="Unit" v-model="ingredient.unit" create hide-details density="compact" :disabled="ingredient.noAmount"></v-model-select>
                                    <v-model-select model="Food" v-model="ingredient.food" create hide-details density="compact"></v-model-select>
                                </template>
                                <div class="rd-ings-table__note" :class="{'rd-ings-table__note--wide': ingredient.isHeader}"
                                     @keydown.tab="(e: KeyboardEvent) => handleNoteTab(e, index)">
                                    <v-text-field v-model="ingredient.note" :label="ingredient.isHeader ? $t('Headline') : $t('Note')"></v-text-field>
                                </div>
                                <button type="button" class="rd-step__icon-btn rd-step__icon-btn--sm rd-hit rd-focus" tabindex="-1" :aria-label="$t('Options')">
                                    <rd-icon name="more-vertical" :size="18"></rd-icon>
                                    <v-menu activator="parent" :close-on-content-click="false">
                                        <v-list density="comfortable">
                                            <v-list-item>
                                                <v-switch v-model="ingredient.isHeader" :label="$t('Headline')" hide-details density="compact"></v-switch>
                                            </v-list-item>
                                            <v-list-item>
                                                <v-switch v-model="ingredient.noAmount" :label="$t('Disable_Amount')" hide-details density="compact"></v-switch>
                                            </v-list-item>
                                            <v-list-item @click="editingIngredientIndex = index; dialogSorter = true">
                                                <template #prepend><rd-icon name="arrow-up-down" :size="18" class="me-4"></rd-icon></template>
                                                {{ $t('Move') }}
                                            </v-list-item>
                                            <v-list-item class="rd-step__danger" @click="step.ingredients.splice(index, 1)">
                                                <template #prepend><rd-icon name="trash" :size="18" class="me-4"></rd-icon></template>
                                                {{ $t('Delete') }}
                                            </v-list-item>
                                        </v-list>
                                    </v-menu>
                                </button>
                                <button type="button" class="rd-step__icon-btn rd-step__icon-btn--sm rd-hit rd-focus" tabindex="-1" :aria-label="$t('rd_RemoveIngredient')"
                                        @click="step.ingredients.splice(index, 1)">
                                    <rd-icon name="x" :size="16"></rd-icon>
                                </button>
                            </div>
                        </div>
                    </vue-draggable>
                    <div class="rd-ings-table__foot">
                        <button type="button" class="rd-step__soft-btn rd-focus" @click="insertAndFocusIngredient()">+ {{ $t('Ingredient') }}</button>
                    </div>
                </div>
            </v-defaults-provider>

            <!-- ingredients: mobile as list, tap opens the editor sheet -->
            <vue-draggable v-if="!desktop" v-model="step.ingredients" handle=".rd-ing-grip" group="ingredients" :on-sort="sortIngredients" :empty-insert-threshold="25"
                           class="rd-ings">
                <div v-for="(ingredient, index) in step.ingredients" :key="objectKey(ingredient)" class="rd-ings__row">
                    <span class="rd-ing-grip" aria-hidden="true" :title="$t('Move')">
                        <rd-icon name="grip" :size="16"></rd-icon>
                    </span>
                    <button type="button" class="rd-ings__content rd-focus" @click="openIngredient(index)">
                        <template v-if="ingredient.isHeader">
                            <span class="rd-ings__header">{{ ingredient.note || $t('Headline') }}</span>
                        </template>
                        <template v-else>
                            <span class="rd-ings__amount rd-num">{{ ingredientAmountText(ingredient, n) }}</span>
                            <span class="rd-ings__food">{{ ingredient.food?.name ?? '' }}<span v-if="ingredient.note" class="rd-ings__note">{{ ingredient.food ? ', ' : '' }}{{ ingredient.note }}</span>
                                <span v-if="!ingredient.food && !ingredient.note" class="rd-ings__note">{{ $t('rd_EmptyIngredient') }}</span></span>
                        </template>
                    </button>
                    <button type="button" class="rd-step__icon-btn rd-step__icon-btn--sm rd-hit rd-focus" :aria-label="$t('rd_RemoveIngredient')"
                            @click="step.ingredients.splice(index, 1)">
                        <rd-icon name="x" :size="16"></rd-icon>
                    </button>
                </div>
            </vue-draggable>

            <rd-ingredient-quick-add ref="quickAdd" @add="addParsedIngredients"></rd-ingredient-quick-add>
            <div class="rd-step__links">
                <button v-if="!desktop" type="button" class="rd-step__link rd-hit rd-focus" @click="insertAndFocusIngredient()">+ {{ $t('rd_EmptyRow') }}</button>
                <button type="button" class="rd-step__link rd-hit rd-focus" @click="dialogPaste = true">{{ $t('rd_PasteIngredients') }}</button>
            </div>

            <div class="rd-step__instr">
                <span v-if="desktop" class="rd-field-label">{{ $t('rd_InstructionsMarkdown') }}</span>
                <rd-instruction-editor v-model="step"></rd-instruction-editor>
            </div>
        </div>
    </article>

    <!-- paste several ingredients at once -->
    <v-dialog v-model="dialogPaste" :max-width="mobile ? '100vw' : '640px'" :fullscreen="mobile">
        <v-card :loading="pasteLoading">
            <v-closable-card-title :title="$t('rd_PasteIngredients')" v-model="dialogPaste"></v-closable-card-title>
            <v-card-text>
                <v-textarea v-model="pasteText" :placeholder="$t('paste_ingredients_placeholder')" auto-grow rows="6" autofocus></v-textarea>
            </v-card-text>
            <v-card-actions>
                <v-btn @click="dialogPaste = false">{{ $t('Cancel') }}</v-btn>
                <v-btn color="primary" variant="flat" :loading="pasteLoading" :disabled="pasteText.trim() == ''" @click="submitPaste()">{{ $t('Add') }}</v-btn>
            </v-card-actions>
        </v-card>
    </v-dialog>

    <step-ingredient-sorter-dialog :step-index="stepIndex" v-model:step="step" v-model:recipe="recipe" v-model="dialogSorter"
                                   :ingredient-index="editingIngredientIndex"></step-ingredient-sorter-dialog>

    <!-- mobile ingredient editor -->
    <v-bottom-sheet v-model="dialogIngredient">
        <v-card v-if="editingIngredient" class="rd-root">
            <v-closable-card-title :title="$t('Ingredient Editor')" v-model="dialogIngredient"></v-closable-card-title>
            <v-card-text>
                <v-text-field :label="$t('Original_Text')" readonly v-model="editingIngredient.originalText" v-if="editingIngredient.originalText"></v-text-field>
                <template v-if="!editingIngredient.isHeader">
                    <v-number-input v-model="editingIngredient.amount" inset control-variant="stacked" :label="$t('Amount')" :min="0"
                                    :precision="useUserPreferenceStore().userSettings.ingredientDecimals" :disabled="editingIngredient.noAmount"></v-number-input>
                    <v-model-select model="Unit" v-model="editingIngredient.unit" :disabled="editingIngredient.noAmount" create></v-model-select>
                    <v-model-select model="Food" v-model="editingIngredient.food" create></v-model-select>
                </template>
                <v-text-field :label="editingIngredient.isHeader ? $t('Headline') : $t('Note')" v-model="editingIngredient.note"></v-text-field>
                <v-checkbox v-model="editingIngredient.isHeader" :label="$t('Headline')" :hint="$t('HeaderWarning')" persistent-hint
                            @update:model-value="editingIngredient.unit = null; editingIngredient.food = null; editingIngredient.amount = 0"></v-checkbox>
                <v-checkbox v-model="editingIngredient.noAmount" :label="$t('Disable_Amount')" v-if="!editingIngredient.isHeader" hide-details></v-checkbox>
                <button type="button" class="rd-btn rd-btn--outline mt-2" @click="dialogIngredient = false; dialogSorter = true">
                    <rd-icon name="arrow-up-down" :size="18"></rd-icon>
                    {{ $t('Move') }}
                </button>
            </v-card-text>
            <v-card-actions>
                <v-btn color="delete" prepend-icon="$delete" @click="dialogIngredient = false; step.ingredients.splice(editingIngredientIndex, 1)">{{ $t('Delete') }}</v-btn>
                <v-btn color="primary" variant="flat" @click="dialogIngredient = false">{{ $t('Done') }}</v-btn>
            </v-card-actions>
        </v-card>
    </v-bottom-sheet>
</template>

<script setup lang="ts">
import {computed, nextTick, ref, useTemplateRef} from "vue";
import {useDisplay} from "vuetify";
import {useI18n} from "vue-i18n";
import {VueDraggable} from "vue-draggable-plus";
import {ApiApi, Ingredient, Recipe, Step} from "@/openapi";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import {ErrorMessageType, useMessageStore} from "@/stores/MessageStore";
import RdIcon from "@/components/redesign/RdIcon.vue";
import RdTimeChip from "@/components/redesign/editor/RdTimeChip.vue";
import RdIngredientQuickAdd from "@/components/redesign/editor/RdIngredientQuickAdd.vue";
import RdInstructionEditor from "@/components/redesign/editor/RdInstructionEditor.vue";
import VModelSelect from "@/components/inputs/VModelSelect.vue";
import VClosableCardTitle from "@/components/dialogs/VClosableCardTitle.vue";
import StepIngredientSorterDialog from "@/components/dialogs/StepIngredientSorterDialog.vue";
import {ingredientAmountText, isEmptyIngredient, objectKey} from "@/components/redesign/editor/editor_utils";

/**
 * Schritt als einklappbare Karte im Redesign-Rezepteditor (ersetzt optisch StepEditor, gleiche Funktionen):
 * Name, Zeit, Unterrezept, Datei, Zutaten (Desktop als Tabelle, mobil als Liste mit Bottom-Sheet), Schnelleingabe, Anleitung.
 */
const step = defineModel<Step>({required: true})
const recipe = defineModel<Recipe>('recipe', {required: true})
const props = defineProps({
    stepIndex: {type: Number, required: true},
    isLast: {type: Boolean, default: false},
    desktop: {type: Boolean, default: false},
    defaultOpen: {type: Boolean, default: false},
})
const emit = defineEmits(['delete', 'insertAfter', 'mergeNext', 'split', 'order'])

const {mobile} = useDisplay()
const {t, n} = useI18n()

const open = ref(props.defaultOpen)
const menu = ref(false)
const showFile = ref(false)
const showRecipe = ref(false)

const dialogPaste = ref(false)
const pasteText = ref('')
const pasteLoading = ref(false)
const dialogSorter = ref(false)
const dialogIngredient = ref(false)
const editingIngredientIndex = ref(0)
const quickAdd = useTemplateRef<InstanceType<typeof RdIngredientQuickAdd>>('quickAdd')

/** fields inside the card use a compact filled look */
const fieldDefaults = {
    global: {hideDetails: true},
    VTextField: {variant: 'solo-filled', flat: true, density: 'compact', rounded: 'lg', hideDetails: true, singleLine: true},
    VNumberInput: {variant: 'solo-filled', flat: true, density: 'compact', rounded: 'lg', hideDetails: true, singleLine: true},
    VAutocomplete: {variant: 'solo-filled', flat: true, density: 'compact', rounded: 'lg', hideDetails: true, singleLine: true},
}

/** sub recipe: select works with the (read only) stepRecipeData object, the API needs the id in stepRecipe */
const stepRecipe = computed({
    get: () => step.value.stepRecipeData,
    set: (value: any) => {
        (step.value as any).stepRecipeData = value
        step.value.stepRecipe = (value != null) ? value.id : null
    }
})

const editingIngredient = computed(() => step.value.ingredients[editingIngredientIndex.value])

const summary = computed(() => {
    const parts = [t('rd_IngredientCount', step.value.ingredients.filter(i => !i.isHeader).length)]
    if (step.value.time) {
        parts.push(t('rd_Minutes', {n: step.value.time}))
    }
    return parts.join(' · ')
})

/**
 * sort function called by draggable when ingredient list is sorted
 */
function sortIngredients() {
    step.value.ingredients.forEach((value, index) => {
        value.order = index
    })
}

/**
 * add ingredients returned by the parser, empty placeholder ingredients are removed first (same as the old paste dialog)
 */
function addParsedIngredients(ingredients: Ingredient[]) {
    step.value.ingredients = step.value.ingredients.filter(i => !isEmptyIngredient(i)).concat(ingredients)
    sortIngredients()
    open.value = true
}

function submitPaste() {
    pasteLoading.value = true
    const lines = pasteText.value.split(/\r?\n/).filter(l => l.trim() != '')
    new ApiApi().apiIngredientParserPostCreate({ingredientParserRequest: {ingredients: lines}}).then(r => {
        addParsedIngredients(r.ingredients as unknown as Ingredient[])
        pasteText.value = ''
        dialogPaste.value = false
    }).catch(err => {
        useMessageStore().addError(ErrorMessageType.FETCH_ERROR, err)
    }).finally(() => {
        pasteLoading.value = false
    })
}

function openIngredient(index: number) {
    editingIngredientIndex.value = index
    dialogIngredient.value = true
}

/**
 * insert a new empty ingredient and focus it (desktop: amount input, mobile: editor sheet)
 */
function insertAndFocusIngredient() {
    step.value.ingredients.push({
        amount: 0,
        unit: useUserPreferenceStore().defaultUnitObj,
        food: null,
    } as Ingredient)
    open.value = true
    nextTick(() => {
        sortIngredients()
        const index = step.value.ingredients.length - 1
        if (props.desktop) {
            (document.getElementById(`rd_amount_${props.stepIndex}_${index}`) as HTMLInputElement | null)?.select()
        } else {
            openIngredient(index)
        }
    })
}

/**
 * tab on the note field of the last ingredient inserts a new ingredient
 */
function handleNoteTab(event: KeyboardEvent, index: number) {
    if (step.value.ingredients.length == (index + 1) && !event.shiftKey && !event.altKey && !event.ctrlKey) {
        event.preventDefault()
        insertAndFocusIngredient()
    }
}

defineExpose({open: () => open.value = true, focusQuickAdd: () => quickAdd.value?.focus()})
</script>

<style scoped>
.rd-step {
    background: var(--surface);
    border-radius: 20px;
    box-shadow: var(--shadow-sm);
    flex-shrink: 0;
}

.rd-step--desktop {
    border-radius: 24px;
    padding: 12px 20px 20px 12px;
}

.rd-step__head {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 8px 8px 4px;
}

.rd-step--desktop .rd-step__head {
    gap: 12px;
    padding: 4px 0;
}

.rd-step__grip {
    width: 32px;
    height: 44px;
    border: 0;
    background: none;
    color: var(--ink3);
    cursor: grab;
    display: flex;
    align-items: center;
    justify-content: center;
    flex: none;
    border-radius: 8px;
}

.rd-step__num {
    width: 28px;
    height: 28px;
    border-radius: 14px;
    background: var(--inverse);
    color: var(--on-inverse);
    font-size: 13px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.rd-step--desktop .rd-step__num {
    width: 32px;
    height: 32px;
    border-radius: 16px;
    font-size: 14px;
}

.rd-step__toggle {
    flex: 1;
    min-width: 0;
    min-height: 44px;
    border: 0;
    background: none;
    color: var(--ink);
    display: flex;
    align-items: center;
    gap: 8px;
    text-align: left;
    cursor: pointer;
    padding: 0;
    border-radius: 8px;
}

.rd-step__title {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.rd-step__title-name {
    font-size: 16px;
    font-weight: 700;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.rd-step__summary {
    font-size: 12px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-step__chevron {
    flex-shrink: 0;
    color: var(--ink3);
    transition: transform .15s;
}

.rd-step--open .rd-step__chevron {
    transform: rotate(180deg);
}

.rd-step__icon-btn {
    width: 44px;
    height: 44px;
    flex: none;
    border: 0;
    border-radius: 12px;
    background: none;
    color: var(--ink2);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
}

.rd-step__icon-btn:hover {
    background: var(--surface2);
}

.rd-step__icon-btn--sm {
    width: 36px;
    height: 36px;
    color: var(--ink3);
}

.rd-step__body {
    padding: 12px 16px 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    border-top: 1px solid var(--line);
}

.rd-step--desktop .rd-step__body {
    border-top: 0;
    padding: 12px 0 0 8px;
    gap: 16px;
}

.rd-step__row {
    display: flex;
    gap: 8px;
}

.rd-input {
    height: 44px;
    border-radius: 12px;
    border: 1px solid var(--line-strong);
    background: var(--bg);
    color: var(--ink);
    padding: 0 12px;
    font-size: 16px;
    font-weight: 700;
    outline: 0;
    min-width: 0;
}

.rd-input:focus-visible {
    outline: 2px solid var(--accent-ink);
    outline-offset: 1px;
}

.rd-step__name {
    flex: 1 1 200px;
}

.rd-step__extras {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 8px;
}

/* desktop ingredient table */
.rd-ings-table {
    border: 1px solid var(--line);
    border-radius: 16px;
    overflow: hidden;
}

.rd-ings-table__head,
.rd-ings-table__row {
    display: grid;
    grid-template-columns: 28px 104px minmax(120px, 160px) minmax(160px, 1fr) minmax(140px, 1fr) 36px 36px;
    gap: 8px;
    align-items: center;
}

.rd-ings-table__head {
    background: var(--bg);
    padding: 10px 8px;
    font-size: 12px;
    font-weight: 700;
    color: var(--ink3);
}

.rd-ings-table__item {
    border-top: 1px solid var(--line);
    padding: 6px 8px;
}

.rd-ings-table__original {
    font-size: 12px;
    font-weight: 500;
    color: var(--ink3);
    padding: 0 0 4px 36px;
    display: flex;
    align-items: center;
    gap: 6px;
}

.rd-ings-table__note--wide {
    grid-column: 2 / span 4;
}

.rd-ings-table__row--header :deep(input) {
    font-weight: 700;
}

.rd-ings-table__foot {
    border-top: 1px solid var(--line);
    padding: 8px;
}

.rd-ing-grip {
    width: 28px;
    height: 36px;
    border: 0;
    background: none;
    color: var(--ink3);
    cursor: grab;
    display: flex;
    align-items: center;
    justify-content: center;
    flex: none;
}

.rd-step__soft-btn {
    height: 36px;
    padding: 0 12px;
    border: 0;
    border-radius: 10px;
    background: var(--accent-soft);
    color: var(--accent-ink);
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
}

/* mobile ingredient list */
.rd-ings {
    display: flex;
    flex-direction: column;
}

.rd-ings__row {
    display: flex;
    align-items: center;
    gap: 4px;
    min-height: 44px;
    border-bottom: 1px solid var(--line);
}

.rd-ings__content {
    flex: 1;
    min-width: 0;
    min-height: 44px;
    border: 0;
    background: none;
    color: var(--ink);
    display: flex;
    align-items: center;
    gap: 8px;
    text-align: left;
    cursor: pointer;
    padding: 0;
    font-size: 14px;
}

.rd-ings__amount {
    width: 64px;
    flex: none;
    font-weight: 700;
}

.rd-ings__food {
    flex: 1;
    min-width: 0;
    font-weight: 500;
}

.rd-ings__note {
    color: var(--ink2);
}

.rd-ings__header {
    font-weight: 700;
    font-size: 15px;
}

.rd-step__links {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 16px;
    margin-top: -4px;
}

.rd-step__link {
    min-height: 32px;
    border: 0;
    background: none;
    color: var(--accent-ink);
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    padding: 0;
}

.rd-step__instr {
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.rd-field-label {
    font-size: 12px;
    font-weight: 700;
    color: var(--ink3);
}

.rd-step__danger {
    color: var(--red-ink);
}
</style>
