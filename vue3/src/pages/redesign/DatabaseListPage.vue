<template>
    <div class="rd-root rd-dbl" :class="{'rd-dbl--desk': lgAndUp}">
        <!-- ===== Desktop: Seitenleiste ===== -->
        <aside v-if="lgAndUp" class="rd-dbl__side">
            <h1 class="rd-h1 rd-dbl__side-title">{{ $t('Database') }}</h1>
            <rd-database-nav variant="sidebar" :current="genericModel.model.name" :count="loading ? null : itemCount"></rd-database-nav>
        </aside>

        <section class="rd-dbl__main">
            <!-- Kopf -->
            <header v-if="!lgAndUp" class="rd-dbl__head">
                <div class="rd-dbl__titles">
                    <span class="rd-dbl__eyebrow">{{ $t('rd_DbAdmin') }}</span>
                    <h1 class="rd-h1">{{ $t('Database') }}</h1>
                </div>
                <button v-if="selectable" type="button" class="rd-dbl__select-btn rd-focus" :class="{'rd-dbl__select-btn--on': selectMode}"
                        :aria-pressed="selectMode" @click="toggleSelectMode()">
                    {{ selectMode ? $t('rd_DbDone') : $t('Select') }}
                </button>
            </header>

            <rd-database-nav v-if="!lgAndUp" variant="chips" :current="genericModel.model.name"></rd-database-nav>

            <div class="rd-dbl__toolbar">
                <div class="rd-dbl__model">
                    <h2 class="rd-dbl__h2">
                        <span class="rd-dbl__model-icon" aria-hidden="true"><v-icon :icon="genericModel.model.icon" size="16"></v-icon></span>
                        {{ $t(genericModel.model.localizationKey) }}
                    </h2>
                    <p v-if="!lgAndUp && genericModel.model.localizationKeyDescription" class="rd-dbl__desc">{{ $t(genericModel.model.localizationKeyDescription) }}</p>
                </div>
                <label v-if="!genericModel.model.disableSearch && lgAndUp" class="rd-dbl__search rd-dbl__search--desk">
                    <rd-icon name="search" :size="18" style="color: var(--ink2)"></rd-icon>
                    <span class="rd-sr-only">{{ $t('rd_DbSearchModel', {model: $t(genericModel.model.localizationKey)}) }}</span>
                    <input v-model="query" type="search" :placeholder="$t('rd_DbFilter')">
                </label>
                <button v-if="!genericModel.model.disableCreate && lgAndUp" type="button" class="rd-btn rd-btn--primary rd-dbl__new" @click="createDialog = true">
                    <rd-icon name="plus" :size="18" :stroke-width="2.5"></rd-icon>{{ $t('New') }}
                </button>
            </div>

            <!-- modellspezifische Sonderfälle -->
            <div v-if="genericModel.model.name == 'RecipeImport' || genericModel.model.name == 'UserSpace'" class="rd-dbl__special">
                <button v-if="genericModel.model.name == 'RecipeImport'" type="button" class="rd-btn rd-btn--soft" @click="importAllRecipes()">
                    <rd-icon name="refresh" :size="18"></rd-icon>{{ $t('ImportAll') }}
                </button>
                <router-link v-if="genericModel.model.name == 'UserSpace'" :to="{name: 'ModelListPage', params: {model: 'InviteLink'}}" class="rd-btn rd-btn--outline">
                    <rd-icon name="link" :size="18"></rd-icon>{{ $t('Invites') }}
                </router-link>
            </div>
            <div v-if="genericModel.model.name == 'AiLog'" class="rd-card rd-dbl__credits">
                <div class="rd-dbl__credits-row">
                    <span>{{ $t('MonthlyCreditsUsed') }}</span>
                    <b class="rd-num">{{ useUserPreferenceStore().activeSpace.aiMonthlyCreditsUsed }} / {{ useUserPreferenceStore().activeSpace.aiCreditsMonthly }}</b>
                </div>
                <span class="rd-dbl__credits-bar" role="progressbar" :aria-valuenow="useUserPreferenceStore().activeSpace.aiMonthlyCreditsUsed" aria-valuemin="0"
                      :aria-valuemax="useUserPreferenceStore().activeSpace.aiCreditsMonthly" :aria-label="$t('MonthlyCreditsUsed')">
                    <span :style="{width: creditsPercent + '%'}"></span>
                </span>
                <div class="rd-dbl__credits-row">
                    <span>{{ $t('AiCreditsBalance') }}</span>
                    <b class="rd-num">{{ useUserPreferenceStore().activeSpace.aiCreditsBalance }}</b>
                </div>
            </div>

            <!-- Suche mobil -->
            <label v-if="!genericModel.model.disableSearch && !lgAndUp" class="rd-dbl__search">
                <rd-icon name="search" :size="18" style="color: var(--ink2)"></rd-icon>
                <span class="rd-sr-only">{{ $t('rd_DbSearchModel', {model: $t(genericModel.model.localizationKey)}) }}</span>
                <input v-model="query" type="search" :placeholder="$t('rd_DbSearchModel', {model: $t(genericModel.model.localizationKey)})">
            </label>

            <!-- Sammelaktionen Desktop -->
            <div v-if="lgAndUp && selectedItems.length > 0" class="rd-dbl__bulk" role="toolbar" :aria-label="$t('rd_DbBulkActions')">
                <button type="button" class="rd-dbl__bulk-x rd-focus" :aria-label="$t('rd_DbClearSelection')" @click="selectedItems = []">
                    <rd-icon name="x" :size="18"></rd-icon>
                </button>
                <span class="rd-dbl__bulk-text rd-num">{{ $t('rd_DbSelectedCount', {count: selectedItems.length}) }}</span>
                <button v-if="canBatchEdit" type="button" class="rd-dbl__bulk-btn" @click="batchEditDialog = true">
                    <rd-icon name="list-checks" :size="16"></rd-icon>{{ $t('BatchEdit') }}
                </button>
                <button v-if="!genericModel.model.disableDelete" type="button" class="rd-dbl__bulk-btn rd-dbl__bulk-btn--icon" :aria-label="$t('Delete_All')"
                        :title="$t('Delete_All')" @click="batchDeleteDialog = true">
                    <rd-icon name="trash" :size="16"></rd-icon>
                </button>
                <button v-if="genericModel.model.isMerge" type="button" class="rd-dbl__bulk-btn rd-dbl__bulk-btn--accent" @click="batchMergeDialog = true">
                    <rd-icon name="merge" :size="16"></rd-icon>{{ $t('Merge') }}
                </button>
            </div>

            <!-- Zähler -->
            <div v-if="!lgAndUp" class="rd-dbl__count">
                <span class="rd-label rd-num">{{ $t('rd_DbEntries', {count: itemCount}, itemCount) }}</span>
                <button v-if="selectMode && items.length > 0" type="button" class="rd-dbl__count-btn rd-focus" @click="toggleAllOnPage()">
                    {{ allOnPageSelected ? $t('SelectNone') : $t('SelectAll') }}
                </button>
            </div>

            <!-- ===== Desktop: Tabelle ===== -->
            <div v-if="lgAndUp" class="rd-card rd-dbl__table-wrap" :aria-busy="loading">
                <v-progress-linear v-if="loading" indeterminate color="primary" height="2" class="rd-dbl__progress"></v-progress-linear>
                <table class="rd-dbl__table">
                    <thead>
                    <tr>
                        <th v-if="selectable" class="rd-dbl__th-check">
                            <button type="button" class="rd-dbl__check rd-focus" :aria-label="allOnPageSelected ? $t('SelectNone') : $t('rd_DbSelectAllPage')"
                                    :aria-pressed="allOnPageSelected" @click="toggleAllOnPage()" :disabled="items.length == 0">
                                <span class="rd-dbl__box rd-dbl__box--sm" :class="{'rd-dbl__box--on': allOnPageSelected}">
                                    <rd-icon name="check" :size="12" :stroke-width="3.5"></rd-icon>
                                </span>
                            </button>
                        </th>
                        <th v-for="h in headers" :key="h.key" :class="{'rd-dbl__th--end': h.align == 'end'}">{{ h.title }}</th>
                        <th class="rd-dbl__th-menu"><span class="rd-sr-only">{{ $t('Actions') }}</span></th>
                    </tr>
                    </thead>
                    <tbody>
                    <tr v-for="item in items" :key="item.id" class="rd-dbl__tr" :class="{'rd-dbl__tr--current': current?.id == item.id}"
                        @click="selectCurrent(item)">
                        <td v-if="selectable" class="rd-dbl__td-check">
                            <button type="button" class="rd-dbl__check rd-focus" :aria-pressed="isSelected(item)"
                                    :aria-label="(isSelected(item) ? $t('rd_DbDeselectRow', {name: itemLabel(item)}) : $t('rd_DbSelectRow', {name: itemLabel(item)}))"
                                    @click.stop="toggleSelected(item)">
                                <span class="rd-dbl__box rd-dbl__box--sm" :class="{'rd-dbl__box--on': isSelected(item)}">
                                    <rd-icon name="check" :size="12" :stroke-width="3.5"></rd-icon>
                                </span>
                            </button>
                        </td>
                        <td v-for="(h, hi) in headers" :key="h.key" :class="{'rd-dbl__td--name': hi == 0, 'rd-dbl__th--end': h.align == 'end'}">
                            <button v-if="hi == 0" type="button" class="rd-dbl__name-btn rd-focus" @click.stop="selectCurrent(item)"
                                    :aria-current="current?.id == item.id ? 'true' : undefined">
                                <rd-model-cell :item="item" :header-key="h.key" :generic-model="genericModel"></rd-model-cell>
                            </button>
                            <rd-model-cell v-else :item="item" :header-key="h.key" :generic-model="genericModel"></rd-model-cell>
                            <span v-if="hi == 0 && genericModel.model.name == 'Food' && item.foodOnhand" class="rd-chip rd-chip--green rd-dbl__onhand">{{ $t('rd_DbOnHand') }}</span>
                        </td>
                        <td class="rd-dbl__td-menu" @click.stop>
                            <rd-model-row-menu :item="item" :generic-model="genericModel" :label="itemLabel(item)" small
                                               @reload="reload()" @import-recipe="importRecipe" @leave-space="leaveSpace"></rd-model-row-menu>
                        </td>
                    </tr>
                    </tbody>
                </table>
                <div v-if="!loading && items.length == 0" class="rd-dbl__empty">
                    <span class="rd-dbl__empty-title">{{ debouncedQuery ? $t('rd_DbNoResults') : $t('rd_DbEmpty') }}</span>
                    <button v-if="!genericModel.model.disableCreate" type="button" class="rd-btn rd-btn--soft" @click="createDialog = true">
                        <rd-icon name="plus" :size="18"></rd-icon>{{ $t('Create') }}
                    </button>
                </div>
            </div>

            <!-- ===== mobil: Liste ===== -->
            <div v-else class="rd-card rd-dbl__list" :aria-busy="loading">
                <template v-if="loading && items.length == 0">
                    <v-skeleton-loader v-for="i in 5" :key="i" type="list-item-two-line" class="rd-dbl__skel"></v-skeleton-loader>
                </template>
                <v-progress-linear v-else-if="loading" indeterminate color="primary" height="2" class="rd-dbl__progress"></v-progress-linear>
                <div v-for="(item, i) in items" :key="item.id" class="rd-dbl__row" :class="{'rd-dbl__row--div': i > 0}">
                    <button v-if="selectMode" type="button" class="rd-dbl__check rd-dbl__check--row rd-focus" :aria-pressed="isSelected(item)"
                            :aria-label="(isSelected(item) ? $t('rd_DbDeselectRow', {name: itemLabel(item)}) : $t('rd_DbSelectRow', {name: itemLabel(item)}))"
                            @click="toggleSelected(item)">
                        <span class="rd-dbl__box" :class="{'rd-dbl__box--on': isSelected(item)}"><rd-icon name="check" :size="14" :stroke-width="3.5"></rd-icon></span>
                    </button>
                    <component :is="canOpen ? 'router-link' : 'div'" :to="canOpen ? {name: 'ModelEditPage', params: {model: genericModel.model.name, id: item.id}} : undefined"
                               class="rd-dbl__row-main rd-focus" @click="onRowClick($event, item)">
                        <span class="rd-dbl__row-text">
                            <span class="rd-dbl__row-title">{{ rowTitle(item) }}</span>
                            <span class="rd-dbl__row-sub" v-if="rowSub(item)">{{ rowSub(item) }}</span>
                            <span class="rd-dbl__row-special" v-if="specialHeader">
                                <rd-model-cell :item="item" :header-key="specialHeader" :generic-model="genericModel"></rd-model-cell>
                            </span>
                        </span>
                        <span v-if="genericModel.model.name == 'Food' && item.foodOnhand" class="rd-chip rd-chip--green">{{ $t('rd_DbOnHand') }}</span>
                        <rd-icon v-if="canOpen" name="chevron-right" :size="18" class="rd-dbl__chev"></rd-icon>
                    </component>
                    <rd-model-row-menu :item="item" :generic-model="genericModel" :label="itemLabel(item)"
                                       @reload="reload()" @import-recipe="importRecipe" @leave-space="leaveSpace"></rd-model-row-menu>
                </div>
                <div v-if="!loading && items.length == 0" class="rd-dbl__empty">
                    <span class="rd-dbl__empty-title">{{ debouncedQuery ? $t('rd_DbNoResults') : $t('rd_DbEmpty') }}</span>
                    <button v-if="!genericModel.model.disableCreate" type="button" class="rd-btn rd-btn--soft" @click="createDialog = true">
                        <rd-icon name="plus" :size="18"></rd-icon>{{ $t('Create') }}
                    </button>
                </div>
            </div>

            <rd-pager v-if="itemCount > 0" :page="page" :page-size="pageSize" :count="itemCount" :shown="items.length" @update="loadItems"></rd-pager>
        </section>

        <!-- ===== Desktop: Detail-Panel mit eingebettetem Editor ===== -->
        <rd-database-detail-panel v-if="lgAndUp" :key="genericModel.model.name" :generic-model="genericModel" :item="current"
                                  @saved="onPanelSaved" @deleted="onPanelGone" @merged="onPanelGone" @changed-state="(s: boolean) => panelChanged = s">
            <template #empty-actions>
                <button v-if="!genericModel.model.disableCreate" type="button" class="rd-btn rd-btn--outline" @click="createDialog = true">
                    <rd-icon name="plus" :size="18"></rd-icon>{{ $t('Create') }}
                </button>
            </template>
        </rd-database-detail-panel>

        <!-- ===== mobil: Sammelleiste bzw. „Neu“ ===== -->
        <div v-if="!lgAndUp && selectMode && selectedItems.length > 0" class="rd-dbl__mbulk d-print-none" role="toolbar" :aria-label="$t('rd_DbBulkActions')">
            <span class="rd-dbl__mbulk-text rd-num">{{ $t('rd_DbSelectedCount', {count: selectedItems.length}) }}</span>
            <button v-if="canBatchEdit" type="button" class="rd-dbl__mbulk-icon rd-focus" :aria-label="$t('BatchEdit')" :title="$t('BatchEdit')" @click="batchEditDialog = true">
                <rd-icon name="list-checks" :size="18"></rd-icon>
            </button>
            <button v-if="genericModel.model.isMerge" type="button" class="rd-dbl__mbulk-merge rd-focus" @click="batchMergeDialog = true">{{ $t('Merge') }}</button>
            <button v-if="!genericModel.model.disableDelete" type="button" class="rd-dbl__mbulk-icon rd-focus" :aria-label="$t('Delete_All')" :title="$t('Delete_All')"
                    @click="batchDeleteDialog = true">
                <rd-icon name="trash" :size="18"></rd-icon>
            </button>
        </div>
        <button v-else-if="!lgAndUp && !genericModel.model.disableCreate" type="button" class="rd-dbl__fab rd-focus d-print-none" @click="createDialog = true">
            <rd-icon name="plus" :size="20" :stroke-width="2.5"></rd-icon>{{ $t('New') }}
        </button>

        <!-- bestehende Dialoge -->
        <model-edit-dialog :key="'create-' + genericModel.model.name" :model="genericModel.model.name" v-model="createDialog" :close-after-create="false"
                           @create="reload()" @save="reload()" @delete="reload()"></model-edit-dialog>

        <batch-delete-dialog :key="'del-' + genericModel.model.name" :items="selectedItems" :model="genericModel.model.name" v-model="batchDeleteDialog" activator="model"
                             @change="reload()"></batch-delete-dialog>

        <model-merge-dialog v-if="genericModel.model.isMerge" :key="'merge-' + genericModel.model.name" :model="genericModel.model.name" :source="selectedItems"
                            v-model="batchMergeDialog" activator="model" @change="reload()"></model-merge-dialog>

        <batch-edit-food-dialog :items="(selectedItems as any[])" v-model="batchEditDialog" v-if="genericModel.model.name == 'Food'" activator="model"
                                @change="reload()"></batch-edit-food-dialog>

        <batch-edit-user-space-dialog :items="(selectedItems as any[])" v-model="batchEditDialog" v-if="genericModel.model.name == 'UserSpace'" activator="model"
                                      @change="reload()"></batch-edit-user-space-dialog>

        <!-- ungespeicherte Änderungen im Detail-Panel -->
        <v-dialog v-model="switchConfirmDialog" max-width="480">
            <div class="rd-root rd-dbl__confirm">
                <h3 class="rd-section-title">{{ $t('Confirm') }}</h3>
                <p class="rd-meta">{{ $t('WarnPageLeave') }}</p>
                <div class="rd-dbl__confirm-actions">
                    <button type="button" class="rd-btn rd-btn--outline" @click="switchConfirmDialog = false; pendingItem = null">{{ $t('Cancel') }}</button>
                    <button type="button" class="rd-btn rd-btn--primary" @click="confirmSwitch()">{{ $t('Confirm') }}</button>
                </div>
            </div>
        </v-dialog>
    </div>
</template>

<script setup lang="ts">
/**
 * Redesign der Datenbank-Listen (/list/:model). Logik aus pages/ModelListPage.vue übernommen
 * (Laden, Suche mit Debounce und URL-State, Blättern, Rezept-Import, Space verlassen),
 * Dialoge und Spaltendefinition (types/Models.ts) werden wiederverwendet.
 */
import {computed, onBeforeMount, onMounted, PropType, provide, ref, watch} from "vue";
import {useDisplay} from "vuetify";
import {useI18n} from "vue-i18n";
import {useRouter} from "vue-router";
import {useTitle} from "@vueuse/core";
import {useRouteQuery} from "@vueuse/router";
import {ErrorMessageType, useMessageStore} from "@/stores/MessageStore";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import {EditorSupportedModels, EditorSupportedTypes, GenericModel, getGenericModelFromString} from "@/types/Models";
import {ApiApi, RecipeImport, Space, UserSpace} from "@/openapi";
import {VDataTableUpdateOptions} from "@/vuetify";
import {useDebouncedSearch} from "@/composables/useDebouncedSearch";
import ModelEditDialog from "@/components/dialogs/ModelEditDialog.vue";
import ModelMergeDialog from "@/components/dialogs/ModelMergeDialog.vue";
import BatchDeleteDialog from "@/components/dialogs/BatchDeleteDialog.vue";
import BatchEditFoodDialog from "@/components/dialogs/BatchEditFoodDialog.vue";
import BatchEditUserSpaceDialog from "@/components/dialogs/BatchEditUserSpaceDialog.vue";
import RdIcon from "@/components/redesign/RdIcon.vue";
import RdDatabaseNav from "@/components/redesign/database/RdDatabaseNav.vue";
import RdModelCell from "@/components/redesign/database/RdModelCell.vue";
import RdModelRowMenu from "@/components/redesign/database/RdModelRowMenu.vue";
import RdPager from "@/components/redesign/database/RdPager.vue";
import RdDatabaseDetailPanel from "@/components/redesign/database/RdDatabaseDetailPanel.vue";
import {cellText, dataHeaders, RD_EDITOR_SHELL} from "@/components/redesign/database/databaseModels";

const {t} = useI18n()
const router = useRouter()
const title = useTitle()
const {lgAndUp} = useDisplay()

const props = defineProps({
    model: {
        type: String as PropType<EditorSupportedModels>,
        default: 'food'
    },
})

// Editoren in Dialogen dieser Seite (Neu, Umrechnungen …) bekommen die neue Hülle
provide(RD_EDITOR_SHELL, {variant: 'dialog'})

const {inputValue: query, debouncedValue: debouncedQuery, signal} = useDebouncedSearch({routeQueryKey: 'query'})
const page = useRouteQuery('page', 1, {transform: Number})
const pageSize = useRouteQuery('pageSize', useUserPreferenceStore().deviceSettings.general_tableItemsPerPage, {transform: Number})

const selectedItems = ref([] as EditorSupportedTypes[])
const selectMode = ref(false)

const createDialog = ref(false)
const batchDeleteDialog = ref(false)
const batchMergeDialog = ref(false)
const batchEditDialog = ref(false)

// Detail-Panel (Desktop)
const current = ref<any | null>(null)
const panelChanged = ref(false)
const pendingItem = ref<any | null>(null)
const switchConfirmDialog = ref(false)

// data
const loading = ref(false)
const items = ref([] as Array<any>)
const itemCount = ref(0)

const genericModel = ref({} as GenericModel)

// when navigating to ModelListPage from ModelListPage with a different model lifecycle hooks are not called so watch for change here
watch(() => props.model, (newValue, oldValue) => {
    if (newValue != oldValue) {
        setModel()
        current.value = null
        panelChanged.value = false
        selectMode.value = false
        loadItems({page: 1, itemsPerPage: pageSize.value})
    }
})

/**
 * select model class before mount because template renders before onMounted is called
 */
onBeforeMount(() => {
    setModel()
})

onMounted(() => {
    loadItems({page: page.value, itemsPerPage: pageSize.value})
})

// new search term → first page (like the old data table did through its search prop)
watch(debouncedQuery, () => {
    loadItems({page: 1, itemsPerPage: pageSize.value})
})

function setModel() {
    const gm = getGenericModelFromString(props.model, t)
    if (gm) {
        genericModel.value = gm
    } else {
        console.error('Invalid model passed to ModelListPage, loading Food instead')
        genericModel.value = getGenericModelFromString('Food', t) as GenericModel
    }
    title.value = t(genericModel.value.model.localizationKey)
}

const headers = computed(() => dataHeaders(genericModel.value))

/** selection checkboxes like the old table (`show-select`) */
const selectable = computed(() => !genericModel.value.model.disableDelete || !!genericModel.value.model.isMerge)
const canBatchEdit = computed(() => genericModel.value.model.name == 'Food' || genericModel.value.model.name == 'UserSpace')
const canOpen = computed(() => !!genericModel.value.model.editorComponent
    && !(genericModel.value.model.disableCreate && genericModel.value.model.disableUpdate && genericModel.value.model.disableDelete))

/** special column shown as its own line in the mobile list */
const specialHeader = computed(() => {
    switch (genericModel.value.model.name) {
        case 'Space':
            return 'active'
        case 'AiProvider':
            return 'space'
        default:
            return ''
    }
})

const creditsPercent = computed(() => {
    const space = useUserPreferenceStore().activeSpace
    if (!space.aiCreditsMonthly) {
        return 0
    }
    return Math.min(100, Math.round(100 * (space.aiMonthlyCreditsUsed ?? 0) / space.aiCreditsMonthly))
})

/**
 * load items from API
 * @param options page and page size
 * @param keepScroll do not scroll to the top (reload after saving in the detail panel)
 */
function loadItems(options: VDataTableUpdateOptions | { page: number, itemsPerPage: number }, keepScroll = false) {
    loading.value = true
    selectedItems.value = []
    if (!keepScroll) {
        window.scrollTo({top: 0, behavior: 'smooth'})
    }

    page.value = options.page
    pageSize.value = options.itemsPerPage

    let request = {query: debouncedQuery.value, page: options.page, pageSize: pageSize.value}

    genericModel.value.list(request, {signal: signal.value}).then((r: any) => {
        items.value = r.results
        itemCount.value = r.count
        if (current.value != null) {
            const updated = items.value.find(i => i.id == current.value.id)
            if (updated) {
                current.value = updated
            }
        }
    }).catch((err: any) => {
        if (err.name !== 'AbortError') {
            useMessageStore().addError(ErrorMessageType.FETCH_ERROR, err)
        }
    }).finally(() => {
        loading.value = false
    })
}

function reload(keepScroll = false) {
    loadItems({page: page.value, itemsPerPage: pageSize.value}, keepScroll)
}

// selection

function isSelected(item: any) {
    return selectedItems.value.some((i: any) => i.id == item.id)
}

function toggleSelected(item: any) {
    if (isSelected(item)) {
        selectedItems.value = selectedItems.value.filter((i: any) => i.id != item.id)
    } else {
        selectedItems.value = [...selectedItems.value, item]
    }
}

const allOnPageSelected = computed(() => items.value.length > 0 && items.value.every(i => isSelected(i)))

function toggleAllOnPage() {
    selectedItems.value = allOnPageSelected.value ? [] : [...items.value]
}

function toggleSelectMode() {
    selectMode.value = !selectMode.value
    selectedItems.value = []
}

// rows

function itemLabel(item: any) {
    return genericModel.value.getLabel(item).trim() || cellText(item, headers.value[0]?.key ?? 'name', t)
}

function rowTitle(item: any) {
    const key = headers.value[0]?.key
    const text = key ? cellText(item, key, t) : ''
    return text || itemLabel(item)
}

function rowSub(item: any) {
    const parts: string[] = []
    if (item.pluralName && item.pluralName != item.name) {
        parts.push(`${t('Plural')}: ${item.pluralName}`)
    }
    headers.value.slice(1).forEach(h => {
        if (h.key != specialHeader.value) {
            const text = cellText(item, h.key, t)
            if (text) {
                parts.push(text)
            }
        }
    })
    return parts.join(' · ')
}

/** in selection mode a tap on the row toggles the selection instead of opening the editor */
function onRowClick(event: MouseEvent, item: any) {
    if (selectMode.value) {
        event.preventDefault()
        toggleSelected(item)
    }
}

// detail panel (desktop)

function selectCurrent(item: any) {
    if (current.value?.id == item.id) {
        return
    }
    if (panelChanged.value) {
        pendingItem.value = item
        switchConfirmDialog.value = true
    } else {
        current.value = item
    }
}

function confirmSwitch() {
    switchConfirmDialog.value = false
    panelChanged.value = false
    current.value = pendingItem.value
    pendingItem.value = null
}

function onPanelSaved() {
    panelChanged.value = false
    reload(true)
}

function onPanelGone() {
    panelChanged.value = false
    current.value = null
    reload(true)
}

// model specific functions (from ModelListPage)

/**
 * convert a RecipeImport to a "real" external recipes and reload the table
 * @param item
 */
function importRecipe(item: RecipeImport) {
    let api = new ApiApi()
    api.apiRecipeImportImportRecipeCreate({id: item.id!, recipeImport: item}).then(r => {
        loadItems({page: 1, itemsPerPage: pageSize.value})
    }).catch(err => {
        useMessageStore().addError(ErrorMessageType.CREATE_ERROR, err)
    })
}

/**
 * convert all RecipeImports to "real" external recipes and reload the table (should be empty afterwards)
 */
function importAllRecipes() {
    let api = new ApiApi()

    api.apiRecipeImportImportAllCreate({recipeImport: {} as RecipeImport}).then(r => {
        loadItems({page: 1, itemsPerPage: pageSize.value})
    }).catch(err => {
        useMessageStore().addError(ErrorMessageType.CREATE_ERROR, err)
    })
}

/**
 * leave the selected space as a user
 * @param space to leave
 */
function leaveSpace(space: Space) {
    let api = new ApiApi()
    useUserPreferenceStore().userSpaces.forEach((us: UserSpace) => {
        if (us.space == space.id!) {
            loading.value = true
            api.apiUserSpaceDestroy({id: us.id!}).then(r => {

            }).catch(err => {
                useMessageStore().addError(ErrorMessageType.DELETE_ERROR, err)
            }).finally(() => {
                loading.value = false
            })
        }
    })
}
</script>

<style scoped>
.rd-dbl {
    padding: 24px 24px 112px;
    display: flex;
    flex-direction: column;
}

.rd-dbl--desk {
    max-width: 1280px;
    margin: 0 auto;
    padding: 24px 32px 64px;
    display: grid;
    grid-template-columns: 220px minmax(0, 1fr) 380px;
    gap: 24px;
    align-items: start;
}

.rd-dbl__side-title {
    margin: 0 0 4px 12px;
}

.rd-dbl__main {
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0;
}

/* Kopf mobil */
.rd-dbl__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
}

.rd-dbl__titles {
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.rd-dbl__eyebrow {
    font-size: 14px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-dbl__select-btn {
    height: 44px;
    padding: 0 16px;
    border-radius: 14px;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    border: 1px solid var(--line-strong);
    background: var(--surface);
    color: var(--ink);
}

.rd-dbl__select-btn--on {
    border-color: var(--accent);
    background: var(--accent);
    color: #fff;
}

/* Modell-Kopf + Werkzeuge */
.rd-dbl__toolbar {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
    align-items: center;
}

.rd-dbl__model {
    flex: 1 1 160px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.rd-dbl__h2 {
    margin: 0;
    font-size: 18px;
    line-height: 24px;
    font-weight: 700;
    display: flex;
    align-items: center;
    gap: 10px;
}

.rd-dbl--desk .rd-dbl__h2 {
    font-size: 22px;
    line-height: 28px;
}

.rd-dbl__model-icon {
    width: 32px;
    height: 32px;
    border-radius: 10px;
    background: var(--accent-soft);
    color: var(--accent-ink);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
}

.rd-dbl__desc {
    margin: 0;
    font-size: 13px;
    line-height: 19px;
    font-weight: 500;
    color: var(--ink2);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
}

.rd-dbl__search {
    height: 48px;
    border-radius: 16px;
    background: var(--surface);
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 0 16px;
    box-shadow: var(--shadow-sm);
    border: 1px solid var(--line);
}

.rd-dbl__search--desk {
    flex: 1 1 240px;
    max-width: 320px;
    height: 44px;
    border-radius: 14px;
    border-color: var(--line-strong);
    box-shadow: none;
    padding: 0 14px;
    gap: 10px;
}

.rd-dbl__search input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: none;
    color: var(--ink);
    font-size: 16px;
    font-weight: 500;
}

.rd-dbl__search--desk input {
    font-size: 14px;
}

.rd-dbl__search:focus-within {
    border-color: var(--accent-ink);
}

.rd-dbl__new {
    height: 44px;
    font-size: 14px;
}

.rd-dbl__special {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
}

.rd-dbl__special .rd-btn {
    font-size: 14px;
}

.rd-dbl__credits {
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.rd-dbl__credits-row {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    font-size: 14px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-dbl__credits-row b {
    color: var(--ink);
}

.rd-dbl__credits-bar {
    display: block;
    height: 8px;
    border-radius: 4px;
    background: var(--surface2);
    overflow: hidden;
}

.rd-dbl__credits-bar span {
    display: block;
    height: 8px;
    border-radius: 4px;
    background: var(--accent);
}

/* Sammelleiste Desktop */
.rd-dbl__bulk {
    background: var(--inverse);
    color: var(--on-inverse);
    border-radius: 16px;
    padding: 8px;
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
}

.rd-dbl__bulk-x {
    width: 40px;
    height: 40px;
    border: 0;
    border-radius: 12px;
    background: none;
    color: var(--on-inverse);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
}

.rd-dbl__bulk-text {
    flex: 1;
    white-space: nowrap;
    font-size: 14px;
    font-weight: 700;
}

.rd-dbl__bulk-btn {
    height: 40px;
    padding: 0 14px;
    border-radius: 12px;
    border: 0;
    background: rgba(127, 127, 127, .22);
    color: var(--on-inverse);
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 6px;
}

.rd-dbl__bulk-btn--icon {
    width: 40px;
    padding: 0;
    justify-content: center;
}

.rd-dbl__bulk-btn--accent {
    background: var(--accent);
    color: #fff;
}

/* Zähler mobil */
.rd-dbl__count {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin: 4px 0 -8px;
    min-height: 32px;
}

.rd-dbl__count-btn {
    border: 0;
    background: none;
    color: var(--accent-ink);
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    min-height: 32px;
}

/* Tabelle Desktop */
.rd-dbl__table-wrap {
    overflow-x: auto;
    position: relative;
}

.rd-dbl__progress {
    position: absolute !important;
    top: 0;
    left: 0;
    right: 0;
    z-index: 1;
}

.rd-dbl__table {
    width: 100%;
    border-collapse: collapse;
    font-size: 14px;
}

.rd-dbl__table th {
    text-align: left;
    color: var(--ink3);
    font-size: 12px;
    font-weight: 700;
    letter-spacing: .06em;
    text-transform: uppercase;
    padding: 14px 12px;
    white-space: nowrap;
}

.rd-dbl__table th.rd-dbl__th--end, .rd-dbl__table td.rd-dbl__th--end {
    text-align: right;
}

.rd-dbl__th-check, .rd-dbl__td-check {
    width: 48px;
    padding: 0 0 0 8px !important;
}

.rd-dbl__th-menu, .rd-dbl__td-menu {
    width: 52px;
    padding: 0 8px 0 0 !important;
    text-align: right;
}

.rd-dbl__tr {
    border-top: 1px solid var(--line);
    cursor: pointer;
}

.rd-dbl__tr:hover {
    background: var(--bg);
}

.rd-dbl__tr--current, .rd-dbl__tr--current:hover {
    background: var(--accent-soft);
}

.rd-dbl__table td {
    padding: 8px 12px;
    font-weight: 500;
    color: var(--ink2);
    vertical-align: middle;
}

.rd-dbl__table td.rd-dbl__td--name {
    color: var(--ink);
    font-weight: 700;
}

.rd-dbl__name-btn {
    border: 0;
    background: none;
    padding: 4px 0;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
    min-height: 36px;
}

.rd-dbl__onhand {
    margin-left: 8px;
}

/* Auswahlkästchen */
.rd-dbl__check {
    width: 40px;
    height: 44px;
    border: 0;
    background: none;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex: none;
}

.rd-dbl__check:disabled {
    cursor: default;
    opacity: .5;
}

.rd-dbl__check--row {
    width: 44px;
    margin-left: -10px;
}

.rd-dbl__box {
    width: 24px;
    height: 24px;
    border-radius: 8px;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 2px solid var(--line-strong);
    background: var(--surface);
    color: transparent;
}

.rd-dbl__box--sm {
    width: 20px;
    height: 20px;
    border-radius: 6px;
}

.rd-dbl__box--on {
    background: var(--accent);
    border-color: var(--accent);
    color: #fff;
}

/* Liste mobil */
.rd-dbl__list {
    padding: 4px 0;
    position: relative;
    overflow: hidden;
}

.rd-dbl__skel {
    background: transparent !important;
}

.rd-dbl__row {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 0 4px 0 16px;
    min-height: 64px;
}

.rd-dbl__row--div {
    border-top: 1px solid var(--line);
}

.rd-dbl__row-main {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 0;
    color: inherit !important;
    text-decoration: none !important;
}

.rd-dbl__row-main:hover {
    opacity: 1 !important;
}

.rd-dbl__row-text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.rd-dbl__row-title {
    font-size: 16px;
    font-weight: 700;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--ink);
}

.rd-dbl__row-sub {
    font-size: 13px;
    font-weight: 500;
    color: var(--ink2);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.rd-dbl__row-special {
    display: flex;
    margin-top: 4px;
}

.rd-dbl__chev {
    color: var(--ink3);
}

.rd-dbl__empty {
    padding: 32px 24px;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
}

.rd-dbl__empty-title {
    font-size: 16px;
    font-weight: 700;
}

/* mobil: Sammelleiste + Neu */
.rd-dbl__mbulk {
    position: fixed;
    left: 16px;
    right: 16px;
    bottom: calc(80px + env(safe-area-inset-bottom));
    z-index: 5;
    background: var(--inverse);
    color: var(--on-inverse);
    border-radius: 20px;
    padding: 8px 8px 8px 16px;
    display: flex;
    align-items: center;
    gap: 6px;
    box-shadow: 0 12px 32px rgba(0, 0, 0, .25);
}

.rd-dbl__mbulk-text {
    flex: 1;
    white-space: nowrap;
    font-size: 14px;
    font-weight: 700;
}

.rd-dbl__mbulk-merge {
    height: 44px;
    padding: 0 14px;
    border-radius: 14px;
    border: 0;
    background: var(--accent);
    color: #fff;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
}

.rd-dbl__mbulk-icon {
    width: 44px;
    height: 44px;
    border-radius: 14px;
    border: 0;
    background: rgba(127, 127, 127, .22);
    color: var(--on-inverse);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
}

.rd-dbl__fab {
    position: fixed;
    right: 20px;
    bottom: calc(84px + env(safe-area-inset-bottom));
    z-index: 5;
    height: 56px;
    padding: 0 20px 0 16px;
    border-radius: 18px;
    border: 0;
    background: var(--accent);
    color: #fff;
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 700;
    cursor: pointer;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .25), 0 8px 20px rgba(194, 65, 12, .35);
}

.rd-dbl__confirm {
    background: var(--surface);
    border-radius: 24px;
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.rd-dbl__confirm .rd-meta {
    margin: 0;
}

.rd-dbl__confirm-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 8px;
}
</style>
