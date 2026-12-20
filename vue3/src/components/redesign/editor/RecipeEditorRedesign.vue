<template>
    <model-editor-base
        chromeless
        :loading="busy"
        @save="saveObject"
        @delete="deleteObject"
        :is-update="isUpdate()"
        :is-changed="editingObjChanged"
        :model-class="modelClass"
        :object-name="editingObjName()"
        :editing-object="editingObj">

        <div class="rd-root rd-edit" :class="{'rd-edit--desktop': desktop}">
            <!-- mobile: own header with cancel / save -->
            <header v-if="!desktop" class="rd-edit__mhead d-print-none">
                <button type="button" class="rd-edit__cancel rd-focus" @click="cancel()">{{ $t('Cancel') }}</button>
                <div class="rd-edit__mtitle">
                    <span class="rd-edit__mtitle-main">{{ isUpdate() ? $t('Edit_Recipe') : $t('rd_NewRecipe') }}</span>
                    <span v-if="editingObjChanged" class="rd-edit__mtitle-sub">{{ $t('rd_UnsavedChanges') }}</span>
                </div>
                <button type="button" class="rd-edit__save rd-hit rd-focus" :disabled="busy || spaceLimit" @click="saveObject()">
                    <v-progress-circular v-if="busy" indeterminate size="16" width="2"></v-progress-circular>
                    {{ $t('Save') }}
                </button>
            </header>

            <div class="rd-edit__page">
                <!-- desktop: breadcrumb, title and actions -->
                <div v-if="desktop" class="rd-edit__dhead">
                    <div class="rd-edit__dtitle">
                        <nav class="rd-edit__crumbs" :aria-label="$t('rd_Breadcrumb')">
                            <router-link :to="{name: 'StartPage'}" class="rd-edit__crumb">{{ $t('rd_NavRecipes') }}</router-link>
                            <span aria-hidden="true">/</span>
                            <template v-if="isUpdate()">
                                <router-link :to="{name: 'RecipeViewPage', params: {id: editingObj.id}}" class="rd-edit__crumb">{{ editingObj.name }}</router-link>
                                <span aria-hidden="true">/</span>
                            </template>
                            <span aria-current="page">{{ isUpdate() ? $t('Edit') : $t('New') }}</span>
                        </nav>
                        <h1 class="rd-edit__h1">{{ isUpdate() ? $t('Edit_Recipe') : $t('rd_NewRecipe') }}</h1>
                    </div>
                    <div class="rd-edit__dactions d-print-none">
                        <router-link v-if="isUpdate()" :to="{name: 'RecipeViewPage', params: {id: editingObj.id}}" class="rd-btn rd-btn--outline rd-focus">
                            <rd-icon name="eye" :size="18"></rd-icon>
                            {{ $t('View') }}
                        </router-link>
                        <button type="button" class="rd-btn rd-btn--outline rd-edit__more-d rd-focus" :aria-label="$t('rd_MoreActions')">
                            <rd-icon name="more" :size="20"></rd-icon>
                            <v-menu activator="parent">
                                <v-list>
                                    <v-list-item v-for="a in moreActions.filter(a => a.key != 'view')" :key="a.key" :to="a.to" @click="a.click?.()"
                                                 :class="{'rd-edit__danger': a.danger}">
                                        <template #prepend><rd-icon :name="a.icon" :size="18" class="me-4"></rd-icon></template>
                                        {{ a.title }}
                                        <delete-confirm-dialog v-if="a.confirmDelete" :object-name="editingObjName()" :model-name="$t(modelClass.model.localizationKey)"
                                                               @delete="deleteObject()"></delete-confirm-dialog>
                                    </v-list-item>
                                </v-list>
                            </v-menu>
                        </button>
                    </div>
                </div>

                <v-progress-linear v-if="busy" indeterminate color="primary" class="rd-edit__progress" aria-hidden="true"></v-progress-linear>

                <!-- space limit reached: no form -->
                <div v-if="spaceLimit" class="rd-card rd-edit__limit" role="alert">
                    <rd-icon name="alert" :size="22"></rd-icon>
                    <p>{{ $t('SpaceLimitReached') }}</p>
                    <router-link :to="{name: 'SpaceSettings'}" class="rd-btn rd-btn--primary">{{ $t('SpaceSettings') }}</router-link>
                </div>

                <div v-else-if="editingObj.steps" class="rd-edit__layout">
                    <!-- base data -->
                    <aside class="rd-edit__aside">
                        <rd-recipe-image-input v-model="file" :existing-image="editingObj.image ?? undefined" :aspect-ratio="desktop ? '4 / 3' : '16 / 9'" :desktop="desktop"
                                               @delete="deleteImage()"></rd-recipe-image-input>

                        <section class="rd-card rd-edit__card">
                            <label class="rd-edit__field">
                                <span class="rd-edit__label">{{ $t('Name') }}*</span>
                                <input v-model="editingObj.name" class="rd-edit__input rd-edit__input--name" maxlength="128" required>
                            </label>
                            <label class="rd-edit__field">
                                <span class="rd-edit__label rd-edit__label--row">{{ $t('Description') }}
                                    <span class="rd-edit__counter rd-num" :class="{'rd-edit__counter--full': (editingObj.description?.length ?? 0) >= 512}">{{ editingObj.description?.length ?? 0 }}/512</span>
                                </span>
                                <textarea v-model="editingObj.description" class="rd-edit__input rd-edit__textarea" maxlength="512" :rows="desktop ? 3 : 2"></textarea>
                            </label>
                            <div class="rd-edit__field">
                                <span class="rd-edit__label">{{ $t('rd_Keywords') }}</span>
                                <rd-keyword-chips v-model="editingObj.keywords"></rd-keyword-chips>
                            </div>

                            <template v-if="desktop">
                                <div class="rd-edit__grid2">
                                    <label class="rd-edit__field">
                                        <span class="rd-edit__label">{{ $t('rd_WorkingTimeMin') }}</span>
                                        <input v-model.number="editingObj.workingTime" type="number" min="0" step="5" inputmode="numeric" class="rd-edit__input rd-num">
                                    </label>
                                    <label class="rd-edit__field">
                                        <span class="rd-edit__label">{{ $t('rd_WaitingTimeMin') }}</span>
                                        <input v-model.number="editingObj.waitingTime" type="number" min="0" step="5" inputmode="numeric" class="rd-edit__input rd-num">
                                    </label>
                                </div>
                                <div class="rd-edit__servings-row">
                                    <span class="rd-edit__servings-label">{{ $t('Servings') }}</span>
                                    <div class="rd-edit__stepper">
                                        <button type="button" class="rd-edit__step-btn rd-hit rd-focus" :aria-label="$t('rd_LessServings')" :disabled="(editingObj.servings ?? 1) <= 1"
                                                @click="changeServings(-1)">–</button>
                                        <span class="rd-edit__step-val rd-num" aria-live="polite">{{ editingObj.servings }}</span>
                                        <button type="button" class="rd-edit__step-btn rd-hit rd-edit__step-btn--plus rd-focus" :aria-label="$t('rd_MoreServings')"
                                                @click="changeServings(1)">+</button>
                                    </div>
                                </div>
                                <div class="rd-edit__servings-extra">
                                    <input v-model="editingObj.servingsText" class="rd-edit__input rd-edit__input--sm" :placeholder="$t('ServingsText')" :aria-label="$t('ServingsText')">
                                    <button type="button" class="rd-edit__link rd-focus">
                                        <rd-icon name="calculator" :size="16"></rd-icon>
                                        {{ $t('rd_ScaleIngredients') }}
                                        <number-scaler-dialog :number="editingObj.servings" @confirm="scaleRecipe" :text="$t('ScaleRecipeHelp')"></number-scaler-dialog>
                                    </button>
                                </div>
                                <div class="rd-edit__field">
                                    <span class="rd-edit__label">{{ $t('Visibility') }}</span>
                                    <rd-segment v-model="visibility" :items="visibilityItems" :label="$t('Visibility')"></rd-segment>
                                    <span class="rd-edit__hint">{{ visibility == 'private' ? $t('rd_VisibilityPrivateHint') : $t('rd_VisibilitySharedHint') }}</span>
                                    <v-model-select v-if="editingObj._private" chips multiple model="User" :label="$t('Share')" v-model="editingObj.shared"
                                                    class="mt-2"></v-model-select>
                                </div>
                            </template>
                        </section>

                        <!-- mobile: time and servings tiles -->
                        <template v-if="!desktop">
                            <section class="rd-edit__tiles">
                                <label class="rd-edit__tile">
                                    <span class="rd-edit__label">{{ $t('WorkingTime') }}</span>
                                    <span class="rd-edit__tile-val"><input v-model.number="editingObj.workingTime" type="number" min="0" step="5" inputmode="numeric"
                                                                         class="rd-edit__tile-input rd-num"> min</span>
                                </label>
                                <label class="rd-edit__tile">
                                    <span class="rd-edit__label">{{ $t('WaitingTime') }}</span>
                                    <span class="rd-edit__tile-val"><input v-model.number="editingObj.waitingTime" type="number" min="0" step="5" inputmode="numeric"
                                                                         class="rd-edit__tile-input rd-num"> min</span>
                                </label>
                                <div class="rd-edit__tile rd-edit__tile--center">
                                    <span class="rd-edit__label">{{ $t('Servings') }}</span>
                                    <div class="rd-edit__stepper rd-edit__stepper--tile">
                                        <button type="button" class="rd-edit__step-btn rd-hit rd-focus" :aria-label="$t('rd_LessServings')" :disabled="(editingObj.servings ?? 1) <= 1"
                                                @click="changeServings(-1)">–</button>
                                        <span class="rd-edit__step-val rd-num" aria-live="polite">{{ editingObj.servings }}</span>
                                        <button type="button" class="rd-edit__step-btn rd-hit rd-edit__step-btn--plus rd-focus" :aria-label="$t('rd_MoreServings')"
                                                @click="changeServings(1)">+</button>
                                    </div>
                                </div>
                            </section>
                            <div class="rd-edit__servings-extra">
                                <input v-model="editingObj.servingsText" class="rd-edit__input rd-edit__input--sm" :placeholder="$t('ServingsText')" :aria-label="$t('ServingsText')">
                                <button type="button" class="rd-edit__link rd-focus">
                                    <rd-icon name="calculator" :size="16"></rd-icon>
                                    {{ $t('rd_ScaleIngredients') }}
                                    <number-scaler-dialog :number="editingObj.servings" @confirm="scaleRecipe" :text="$t('ScaleRecipeHelp')"></number-scaler-dialog>
                                </button>
                            </div>
                        </template>

                        <!-- desktop: misc settings below the base card -->
                        <rd-edit-fold v-if="desktop" :title="$t('Miscellaneous')" icon="settings">
                            <rd-recipe-misc-fields v-model="editingObj" :loading="busy" @delete-external-file="deleteExternalFile()"></rd-recipe-misc-fields>
                        </rd-edit-fold>
                    </aside>

                    <!-- steps -->
                    <section class="rd-edit__main" :aria-label="$t('Steps')">
                        <div class="rd-edit__steps-head">
                            <h2 class="rd-edit__h2">{{ $t('Steps') }}</h2>
                            <span class="rd-edit__steps-meta">{{ desktop ? $t('rd_QuickAddHint') : $t('rd_StepCount', editingObj.steps.length) }}</span>
                        </div>
                        <div class="rd-edit__tools d-print-none">
                            <button type="button" class="rd-edit__tool rd-hit rd-focus" :disabled="editingObj.steps.length < 1" @click="handleSplitAllSteps()">
                                <rd-icon name="scissors" :size="16"></rd-icon>
                                {{ $t('rd_SplitAll') }}
                            </button>
                            <button type="button" class="rd-edit__tool rd-hit rd-focus" :disabled="editingObj.steps.length < 2" @click="editingObj.steps = handleMergeAllSteps()">
                                <rd-icon name="merge" :size="16"></rd-icon>
                                {{ $t('rd_MergeAll') }}
                            </button>
                            <button type="button" class="rd-edit__tool rd-hit rd-focus" :disabled="editingObj.steps.length < 2" @click="dialogStepManager = true">
                                <rd-icon name="arrow-up-down" :size="16"></rd-icon>
                                {{ $t('rd_ChangeOrder') }}
                            </button>
                            <ai-action-button :text="$t('Auto_Sort')" prepend-icon="$ai" class="rd-edit__ai"
                                              :loading="aiStepSortLoading" @selected="aiStepSort"></ai-action-button>
                        </div>

                        <vue-draggable v-model="editingObj.steps" handle=".rd-step-grip" :on-sort="sortSteps" :animation="150" class="rd-edit__steps">
                            <rd-step-card v-for="(s, i) in editingObj.steps" :key="objectKey(s)" v-model="editingObj.steps[i]" v-model:recipe="editingObj"
                                          :step-index="i" :is-last="i == editingObj.steps.length - 1" :desktop="desktop"
                                          :default-open="desktop || i == 0 || openSteps.has(toRaw(s))"
                                          @delete="deleteStepAtIndex(i)" @insert-after="addStep(i + 1)" @merge-next="mergeWithNext(i)"
                                          @split="splitStep(editingObj.steps, s, '\n')" @order="dialogStepManager = true"></rd-step-card>
                        </vue-draggable>

                        <button type="button" class="rd-edit__add-step rd-focus d-print-none" @click="addStep()">+ {{ $t('rd_AddStep') }}</button>

                        <rd-edit-fold :title="$t('Properties')" icon="sliders">
                            <template v-if="isUpdate()">
                                <closable-help-alert :text="$t('PropertiesFoodHelp')"></closable-help-alert>
                                <properties-editor v-model="editingObj" :amount-for="$t('Serving')"></properties-editor>
                            </template>
                            <p v-else class="rd-edit__hint">{{ $t('rd_AvailableAfterSave') }}</p>
                        </rd-edit-fold>

                        <rd-edit-fold v-if="!desktop" :title="$t('Miscellaneous')" icon="settings">
                            <div class="rd-edit__field">
                                <span class="rd-edit__label">{{ $t('Visibility') }}</span>
                                <rd-segment v-model="visibility" :items="visibilityItems" :label="$t('Visibility')"></rd-segment>
                                <span class="rd-edit__hint">{{ visibility == 'private' ? $t('rd_VisibilityPrivateHint') : $t('rd_VisibilitySharedHint') }}</span>
                                <v-model-select v-if="editingObj._private" chips multiple model="User" :label="$t('Share')" v-model="editingObj.shared"
                                                class="mt-2"></v-model-select>
                            </div>
                            <rd-recipe-misc-fields v-model="editingObj" :loading="busy" @delete-external-file="deleteExternalFile()"></rd-recipe-misc-fields>
                        </rd-edit-fold>

                        <!-- mobile: further actions (desktop has them in the title row) -->
                        <div v-if="!desktop" class="rd-edit__mactions d-print-none">
                            <template v-for="a in moreActions" :key="a.key">
                                <router-link v-if="a.to" :to="a.to" class="rd-btn rd-btn--outline rd-focus" :class="{'rd-edit__danger': a.danger}">
                                    <rd-icon :name="a.icon" :size="18"></rd-icon>
                                    {{ a.title }}
                                </router-link>
                                <button v-else type="button" class="rd-btn rd-btn--outline rd-focus" :class="{'rd-edit__danger': a.danger}" @click="a.click?.()">
                                    <rd-icon :name="a.icon" :size="18"></rd-icon>
                                    {{ a.title }}
                                    <delete-confirm-dialog v-if="a.confirmDelete" :object-name="editingObjName()" :model-name="$t(modelClass.model.localizationKey)"
                                                           @delete="deleteObject()"></delete-confirm-dialog>
                                </button>
                            </template>
                        </div>
                    </section>
                </div>

                <!-- desktop: sticky save bar -->
                <div v-if="desktop" class="rd-edit__bar d-print-none">
                    <span class="rd-edit__bar-status" role="status">{{ statusText }}</span>
                    <button type="button" class="rd-btn rd-btn--outline rd-edit__bar-btn rd-focus" @click="cancel()">{{ $t('Cancel') }}</button>
                    <button type="button" class="rd-btn rd-btn--primary rd-edit__bar-btn rd-focus" :disabled="busy || spaceLimit" title="Ctrl+S" @click="saveObject()">
                        <v-progress-circular v-if="busy" indeterminate size="16" width="2"></v-progress-circular>
                        {{ isUpdate() ? $t('Save') : $t('Create') }}
                    </button>
                </div>
            </div>
        </div>
    </model-editor-base>

    <!-- step order dialog (drag & drop) -->
    <v-dialog max-width="600px" v-model="dialogStepManager">
        <v-card class="rd-root">
            <v-closable-card-title :title="$t('rd_ChangeOrder')" v-model="dialogStepManager"></v-closable-card-title>
            <v-list>
                <vue-draggable handle=".drag-handle" v-model="editingObj.steps" :on-sort="sortSteps">
                    <v-list-item v-for="(s, i) in editingObj.steps" :key="objectKey(s)">
                        <span class="rd-edit__order-num rd-num">{{ i + 1 }}</span>
                        <span class="ms-2">{{ s.name || $t('rd_StepFallback', {n: i + 1}) }}</span>
                        <template #append>
                            <v-icon class="drag-handle cursor-grab" icon="$dragHandle"></v-icon>
                        </template>
                    </v-list-item>
                </vue-draggable>
            </v-list>
            <v-card-actions>
                <v-btn @click="dialogStepManager = false">{{ $t('Close') }}</v-btn>
            </v-card-actions>
        </v-card>
    </v-dialog>
</template>

<script setup lang="ts">
import {computed, onMounted, PropType, ref, shallowRef, toRaw} from "vue";
import {useDisplay} from "vuetify";
import {useI18n} from "vue-i18n";
import {useRouter} from "vue-router";
import {VueDraggable} from "vue-draggable-plus";
import {ApiApi, Ingredient, Recipe, Step} from "@/openapi";
import ModelEditorBase from "@/components/model_editors/ModelEditorBase.vue";
import {useModelEditorFunctions} from "@/composables/useModelEditorFunctions";
import {useFileApi} from "@/composables/useFileApi";
import {isSpaceAtRecipeLimit} from "@/utils/logic_utils";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import {mergeAllSteps, mergeStep, splitAllSteps, splitStep} from "@/utils/step_utils";
import {ErrorMessageType, MessageType, StructuredMessage, useMessageStore} from "@/stores/MessageStore";
import DeleteConfirmDialog from "@/components/dialogs/DeleteConfirmDialog.vue";
import VClosableCardTitle from "@/components/dialogs/VClosableCardTitle.vue";
import AiActionButton from "@/components/buttons/AiActionButton.vue";
import NumberScalerDialog from "@/components/inputs/NumberScalerDialog.vue";
import PropertiesEditor from "@/components/inputs/PropertiesEditor.vue";
import ClosableHelpAlert from "@/components/display/ClosableHelpAlert.vue";
import VModelSelect from "@/components/inputs/VModelSelect.vue";
import RdIcon from "@/components/redesign/RdIcon.vue";
import RdSegment from "@/components/redesign/RdSegment.vue";
import RdStepCard from "@/components/redesign/editor/RdStepCard.vue";
import RdKeywordChips from "@/components/redesign/editor/RdKeywordChips.vue";
import RdRecipeImageInput from "@/components/redesign/editor/RdRecipeImageInput.vue";
import RdEditFold from "@/components/redesign/editor/RdEditFold.vue";
import RdRecipeMiscFields from "@/components/redesign/editor/RdRecipeMiscFields.vue";
import {objectKey} from "@/components/redesign/editor/editor_utils";

/**
 * Rezept-Editor im Redesign (mobil + Desktop). Logik wie model_editors/RecipeEditor.vue (gleiche Composables,
 * Speichern/Löschen/Ungespeichert-Warnung/Strg+S über useModelEditorFunctions + ModelEditorBase), nur neue Oberfläche:
 * Basisdaten mit Bild, Zeiten, Portionen, Stichwörter; Schritte als Karten; Eigenschaften und Sonstiges einklappbar.
 */
const props = defineProps({
    item: {type: {} as PropType<Recipe>, required: false, default: null},
    itemId: {type: [Number, String], required: false, default: undefined},
    itemDefaults: {type: {} as PropType<Recipe>, required: false, default: {} as Recipe},
})

const emit = defineEmits(['create', 'save', 'delete', 'close', 'changedState'])
const modelEditorFunctions = useModelEditorFunctions<Recipe>('Recipe', emit)
const {setupState, deleteObject, saveObject, isUpdate, editingObjName, loading, editingObj, editingObjChanged, modelClass} = modelEditorFunctions

const {lgAndUp} = useDisplay()
const desktop = computed(() => lgAndUp.value)
const {t} = useI18n()
const router = useRouter()

const {fileApiLoading, updateRecipeImage} = useFileApi()
const file = shallowRef<File | null>(null)

const dialogStepManager = ref(false)
const aiStepSortLoading = ref(false)
/** steps added in this session start expanded */
const openSteps = new WeakSet<Step>()

const busy = computed(() => loading.value || fileApiLoading.value)
const spaceLimit = computed(() => isSpaceAtRecipeLimit(useUserPreferenceStore().activeSpace))

const statusText = computed(() => {
    if (!isUpdate()) return t('rd_NotSavedYet')
    return editingObjChanged.value ? t('rd_UnsavedChanges') : t('rd_AllSaved')
})

const visibility = computed({
    get: () => editingObj.value._private ? 'private' : 'shared',
    set: (value: string) => {
        editingObj.value._private = value == 'private'
    }
})
const visibilityItems = computed(() => [{title: t('Private'), value: 'private'}, {title: t('rd_VisibilityShared'), value: 'shared'}])

type MoreAction = { key: string, title: string, icon: string, to?: any, click?: () => void, danger?: boolean, confirmDelete?: boolean }
const moreActions = computed(() => {
    const actions: MoreAction[] = []
    if (isUpdate()) {
        actions.push({key: 'view', title: t('View'), icon: 'eye', to: {name: 'RecipeViewPage', params: {id: editingObj.value.id}}})
    }
    actions.push({key: 'save-view', title: t('rd_SaveAndView'), icon: 'check', click: saveAndView})
    if (isUpdate() && !modelClass.value.model?.disableDelete) {
        if (modelClass.value.model.isAdvancedDelete) {
            actions.push({key: 'delete', title: t('Delete'), icon: 'trash', danger: true, to: {name: 'ModelDeletePage', params: {model: modelClass.value.model.name, id: editingObj.value.id}}})
        } else {
            actions.push({key: 'delete', title: t('Delete'), icon: 'trash', danger: true, confirmDelete: true})
        }
    }
    return actions
})

onMounted(() => {
    initializeEditor()
})

/**
 * component specific state setup logic (same as RecipeEditor.vue)
 */
function initializeEditor() {
    setupState(props.item, props.itemId, {
        newItemFunction: () => {
            editingObj.value.steps = [] as Step[]
            addStep()
            editingObj.value.steps[0].ingredients.push({
                food: null,
                unit: useUserPreferenceStore().defaultUnitObj,
                amount: 0,
            } as Ingredient)
            editingObj.value.internal = true //TODO make database default after v2
            if (editingObj.value.keywords == undefined) editingObj.value.keywords = []
            if (editingObj.value.servings == undefined) editingObj.value.servings = 1
            Object.keys(props.itemDefaults).forEach(k => {
                (editingObj.value as any)[k] = (props.itemDefaults as any)[k]
            })
        },
        itemDefaults: props.itemDefaults,
        onAfterSave: () => {
            saveRecipeImage()
        },
        onBeforeSave: () => {
            if (editingObj.value.diameter == null) {
                editingObj.value.diameter = 0
            }
            editingObj.value.steps.forEach(step => {
                step.ingredients.forEach(ingredient => {
                    if (!ingredient.amount) {
                        ingredient.amount = 0
                    }
                })
            })
        }
    })
}

/**
 * checks if a file has been selected and upload it
 */
function saveRecipeImage() {
    if (file.value != null && editingObj.value.id) {
        loading.value = true
        updateRecipeImage(editingObj.value.id, file.value).then(r => {
            file.value = null
            setupState(null, editingObj.value.id)
        }).catch(err => {
            useMessageStore().addMessage(MessageType.ERROR, {title: t('UPDATE_ERROR'), text: t('ErrorUpdatingImage')} as StructuredMessage, 8000)
        }).finally(() => {
            loading.value = false
        })
    }
}

/**
 * remove image if delete was manually triggered
 */
function deleteImage() {
    updateRecipeImage(editingObj.value.id!, null).then(r => {
        setupState(null, editingObj.value.id)
    })
}

function saveAndView() {
    Promise.resolve(saveObject()).then((r: any) => {
        if (r && r.id) {
            router.push({name: 'RecipeViewPage', params: {id: r.id}})
        }
    })
}

/**
 * cancel: go back if there is history, otherwise to the recipe or start page (unsaved changes trigger the leave dialog)
 */
function cancel() {
    if (window.history.state?.back) {
        router.back()
    } else if (isUpdate()) {
        router.push({name: 'RecipeViewPage', params: {id: editingObj.value.id}})
    } else {
        router.push({name: 'StartPage'})
    }
}

/**
 * add a new step to the recipe
 * @param index index to add at, -1 for end
 */
function addStep(index: number = -1) {
    let newStep = {
        ingredients: [] as Ingredient[],
        time: 0,
        showIngredientsTable: useUserPreferenceStore().userSettings.showStepIngredients
    } as Step
    openSteps.add(newStep)

    if (index >= 0) {
        editingObj.value.steps.splice(index, 0, newStep)
    } else {
        editingObj.value.steps.push(newStep)
    }
}

/**
 * called by draggable when steps are sorted
 */
function sortSteps() {
    editingObj.value.steps.forEach((value, index) => {
        value.order = index
    })
}

function deleteStepAtIndex(index: number) {
    editingObj.value.steps.splice(index, 1)
}

function mergeWithNext(index: number) {
    if (editingObj.value.steps.length > index + 1) {
        mergeStep(editingObj.value.steps[index], editingObj.value.steps[index + 1])
        editingObj.value.steps.splice(index + 1, 1)
    }
}

function handleMergeAllSteps() {
    if (editingObj.value.steps) {
        return mergeAllSteps(editingObj.value.steps) as Step[]
    }
    return []
}

function handleSplitAllSteps(): void {
    if (editingObj.value.steps) {
        splitAllSteps(editingObj.value.steps, '\n')
    }
}

/**
 * sort steps and ingredients using AI and update recipe with result
 * @param providerId provider to use for request
 */
function aiStepSort(providerId: number) {
    let api = new ApiApi()
    aiStepSortLoading.value = true
    api.apiAiStepSortCreate({recipe: editingObj.value, provider: providerId}).then(r => {
        editingObj.value = r
    }).catch(err => {
        useMessageStore().addError(ErrorMessageType.FETCH_ERROR, err)
    }).finally(() => {
        aiStepSortLoading.value = false
    })
}

function changeServings(delta: number) {
    editingObj.value.servings = Math.max(1, (editingObj.value.servings ?? 1) + delta)
}

/**
 * change all ingredient amounts of a recipe to the given number of servings based on the current servings
 */
function scaleRecipe(targetServings: number) {
    if (!editingObj.value.servings) {
        editingObj.value.servings = 1
    }

    let scalingFactor = targetServings / editingObj.value.servings
    editingObj.value.steps.forEach(s => {
        s.ingredients.forEach(i => {
            i.amount *= scalingFactor
        })
    })
    editingObj.value.servings = targetServings
}

/**
 * deletes the external file for the recipe
 */
function deleteExternalFile() {
    let api = new ApiApi()
    loading.value = true
    api.apiRecipeDeleteExternalPartialUpdate({id: editingObj.value.id!, patchedRecipe: editingObj.value}).then(r => {
        editingObj.value = r
    }).catch(err => {
        useMessageStore().addError(ErrorMessageType.DELETE_ERROR, err)
    }).finally(() => {
        loading.value = false
    })
}
</script>

<style scoped>
.rd-edit {
    min-height: 100%;
}

.rd-edit__page {
    padding: 16px 16px 48px;
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.rd-edit--desktop .rd-edit__page {
    max-width: 1280px;
    margin: 0 auto;
    padding: 24px 32px 0;
    gap: 24px;
}

/* mobile header */
.rd-edit__mhead {
    position: sticky;
    top: 0;
    z-index: 5;
    display: flex;
    align-items: center;
    gap: 4px;
    padding: calc(8px + env(safe-area-inset-top)) 8px 8px;
    background: var(--nav-bg);
    backdrop-filter: blur(16px);
    border-bottom: 1px solid var(--line);
}

.rd-edit__cancel {
    height: 44px;
    padding: 0 8px;
    border: 0;
    background: none;
    color: var(--ink2);
    font-size: 15px;
    font-weight: 700;
    cursor: pointer;
    border-radius: 12px;
    flex: none;
}

.rd-edit__mtitle {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
}

.rd-edit__mtitle-main {
    font-size: 16px;
    font-weight: 700;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.rd-edit__mtitle-sub {
    font-size: 12px;
    font-weight: 500;
    color: var(--accent-ink);
}

.rd-edit__save {
    height: 40px;
    padding: 0 16px;
    border-radius: 14px;
    border: 0;
    background: var(--accent);
    color: #fff;
    font-size: 14px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
    flex: none;
}

.rd-edit__save:disabled {
    opacity: .6;
    cursor: default;
}

.rd-edit__more {
    width: 40px;
    height: 44px;
    border: 0;
    background: none;
    color: var(--ink2);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 12px;
    cursor: pointer;
    flex: none;
}

.rd-edit__danger {
    color: var(--red-ink) !important;
}

/* desktop title */
.rd-edit__dhead {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
}

.rd-edit__dtitle {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
}

.rd-edit__crumbs {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    font-size: 14px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-edit__crumb {
    color: var(--ink2) !important;
    text-decoration: none !important;
}

.rd-edit__crumb:hover {
    color: var(--ink) !important;
}

.rd-edit__h1 {
    margin: 0;
    font-size: 32px;
    line-height: 40px;
    font-weight: 700;
    letter-spacing: -0.02em;
}

.rd-edit__dactions {
    display: flex;
    gap: 8px;
}

.rd-edit__more-d {
    width: 44px;
    padding: 0;
}

.rd-edit__progress {
    border-radius: 4px;
}

.rd-edit__limit {
    padding: 20px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
    color: var(--yellow-ink);
    background: var(--yellow-soft);
}

.rd-edit__limit p {
    margin: 0;
    color: var(--ink);
    font-size: 15px;
    font-weight: 500;
}

/* layout */
.rd-edit__layout {
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.rd-edit--desktop .rd-edit__layout {
    flex-direction: row;
    align-items: flex-start;
    gap: 32px;
}

.rd-edit__aside {
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.rd-edit--desktop .rd-edit__aside {
    flex: 0 0 400px;
    width: 400px;
}

.rd-edit__main {
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0;
}

.rd-edit--desktop .rd-edit__main {
    flex: 1 1 auto;
}

.rd-edit__card {
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.rd-edit--desktop .rd-edit__card {
    border-radius: 24px;
    padding: 20px;
    gap: 16px;
}

.rd-edit__field {
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.rd-edit__label {
    font-size: 12px;
    font-weight: 700;
    color: var(--ink3);
}

.rd-edit__label--row {
    display: flex;
    justify-content: space-between;
}

.rd-edit__counter {
    font-weight: 500;
}

.rd-edit__counter--full {
    color: var(--red-ink);
}

.rd-edit__input {
    height: 44px;
    border-radius: 12px;
    border: 1px solid var(--line-strong);
    background: var(--bg);
    color: var(--ink);
    padding: 0 12px;
    font-size: 15px;
    font-weight: 700;
    outline: 0;
    min-width: 0;
    width: 100%;
}

.rd-edit__input:focus-visible {
    outline: 2px solid var(--accent-ink);
    outline-offset: 1px;
}

.rd-edit__input--name {
    font-size: 16px;
}

.rd-edit__input--sm {
    font-size: 14px;
    font-weight: 500;
}

.rd-edit__textarea {
    height: auto;
    padding: 10px 12px;
    font-size: 14px;
    font-weight: 500;
    line-height: 20px;
    resize: vertical;
}

.rd-edit__hint {
    font-size: 12px;
    font-weight: 500;
    color: var(--ink2);
    margin: 0;
}

.rd-edit__grid2 {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
}

/* servings */
.rd-edit__servings-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.rd-edit__servings-label {
    font-size: 14px;
    font-weight: 700;
}

.rd-edit__stepper {
    display: flex;
    align-items: center;
    gap: 4px;
    background: var(--bg);
    border-radius: 14px;
    padding: 4px;
}

.rd-edit__stepper--tile {
    background: none;
    padding: 0;
    gap: 2px;
}

.rd-edit__step-btn {
    width: 36px;
    height: 36px;
    border-radius: 10px;
    border: 0;
    background: var(--surface);
    color: var(--ink);
    font-size: 18px;
    font-weight: 700;
    cursor: pointer;
}

.rd-edit__stepper--tile .rd-edit__step-btn {
    background: var(--surface2);
}

.rd-edit__step-btn:disabled {
    opacity: .45;
    cursor: default;
}

.rd-edit__step-btn--plus,
.rd-edit__stepper--tile .rd-edit__step-btn--plus {
    background: var(--accent);
    color: #fff;
}

.rd-edit__step-val {
    min-width: 28px;
    text-align: center;
    font-size: 18px;
    font-weight: 700;
}

.rd-edit__servings-extra {
    display: flex;
    gap: 12px;
    align-items: center;
}

.rd-edit__servings-extra .rd-edit__input {
    flex: 1;
}

.rd-edit__link {
    min-height: 44px;
    border: 0;
    background: none;
    color: var(--accent-ink);
    font-size: 13px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
    flex: none;
    padding: 0 4px;
}

/* mobile tiles */
.rd-edit__tiles {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
}

.rd-edit__tile {
    background: var(--surface);
    border-radius: 16px;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    box-shadow: var(--shadow-sm);
    min-width: 0;
}

.rd-edit__tile--center {
    align-items: center;
    padding: 12px 6px;
}

.rd-edit__tile-val {
    display: flex;
    align-items: baseline;
    gap: 4px;
    font-size: 18px;
    font-weight: 700;
}

.rd-edit__tile-input {
    width: 100%;
    min-width: 0;
    max-width: 56px;
    border: 0;
    border-bottom: 1px dashed var(--line-strong);
    background: none;
    color: var(--ink);
    font-size: 18px;
    font-weight: 700;
    padding: 0;
    outline: 0;
    -moz-appearance: textfield;
}

.rd-edit__tile-input::-webkit-outer-spin-button,
.rd-edit__tile-input::-webkit-inner-spin-button {
    -webkit-appearance: none;
    margin: 0;
}

.rd-edit__tile-input:focus-visible {
    border-bottom: 2px solid var(--accent-ink);
}

/* steps */
.rd-edit__steps-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    padding: 8px 4px 0;
}

.rd-edit--desktop .rd-edit__steps-head {
    padding: 0;
}

.rd-edit__h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 700;
}

.rd-edit--desktop .rd-edit__h2 {
    font-size: 20px;
}

.rd-edit__steps-meta {
    font-size: 13px;
    font-weight: 500;
    color: var(--ink2);
    text-align: right;
}

.rd-edit__tools {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: -4px;
}

.rd-edit__tool {
    height: 36px;
    padding: 0 12px;
    border-radius: 999px;
    border: 1px solid var(--line-strong);
    background: var(--surface);
    color: var(--ink2);
    font-size: 13px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
}

.rd-edit__tool:disabled {
    opacity: .45;
    cursor: default;
}

.rd-edit__ai {
    border-radius: 999px !important;
    height: 36px !important;
    border: 1px solid var(--line-strong) !important;
    background: var(--surface) !important;
    color: var(--ink2) !important;
    box-shadow: none !important;
    font-size: 13px !important;
    letter-spacing: normal !important;
}

.rd-edit__mactions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.rd-edit__mactions > * {
    flex: 1 1 140px;
}

.rd-edit__steps {
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.rd-edit__add-step {
    height: 52px;
    border-radius: 16px;
    border: 2px dashed var(--line-strong);
    background: transparent;
    color: var(--ink2);
    font-size: 15px;
    font-weight: 700;
    cursor: pointer;
    flex-shrink: 0;
}

.rd-edit--desktop .rd-edit__add-step {
    height: 56px;
    border-radius: 18px;
}

.rd-edit__order-num {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 14px;
    background: var(--inverse);
    color: var(--on-inverse);
    font-size: 13px;
    font-weight: 700;
}

/* desktop save bar */
.rd-edit__bar {
    position: sticky;
    bottom: 0;
    z-index: 4;
    margin: 0 -32px;
    padding: 16px 32px;
    background: var(--nav-bg);
    backdrop-filter: blur(16px);
    border-top: 1px solid var(--line);
    display: flex;
    align-items: center;
    gap: 12px;
}

.rd-edit__bar-status {
    flex: 1 1 200px;
    font-size: 14px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-edit__bar-btn {
    min-height: 48px;
    padding: 0 22px;
}
</style>
