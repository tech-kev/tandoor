<template>
    <div class="rd-root rd-shop" :class="{'rd-shop--desk': lgAndUp}">
        <!-- Kopf: Fortschritt, Titel, Aktionen -->
        <header class="rd-shop__head">
            <div class="rd-shop__title">
                <span class="rd-shop__progress-text" role="status">
                    {{ $t('rd_ShoppingProgress', {done: progress.done, total: progress.total}) }}
                    <v-progress-circular v-if="useShoppingStore().currentlyUpdating" indeterminate :size="14" :width="2" class="rd-shop__sync"
                                         :aria-label="$t('rd_ShoppingSyncing')"></v-progress-circular>
                </span>
                <h1 :class="lgAndUp ? 'rd-h1-desktop' : 'rd-h1'">{{ $t('Shopping_list') }}</h1>
            </div>
            <div class="rd-shop__actions d-print-none">
                <button v-if="useShoppingStore().undoStack.length > 0" type="button" class="rd-shop__round" :aria-label="$t('rd_ShoppingUndo')"
                        :title="$t('Undo')" @click="useShoppingStore().undoChange()">
                    <rd-icon name="undo" :size="20"></rd-icon>
                </button>
                <v-menu location="bottom end">
                    <template #activator="{props: menuProps}">
                        <button type="button" class="rd-shop__round" :aria-label="$t('rd_ShoppingMoreActions')" v-bind="menuProps">
                            <rd-icon name="more" :size="20" :stroke-width="2.5"></rd-icon>
                        </button>
                    </template>
                    <v-list density="comfortable" class="rd-root">
                        <v-list-item @click="startSelect()" :disabled="selectEnabled">
                            <template #prepend><rd-icon name="list-checks" :size="20" class="me-3"></rd-icon></template>
                            {{ $t('rd_ShoppingSelectMode') }}
                        </v-list-item>
                        <v-list-item v-if="!lgAndUp" @click="recipesSheet = true">
                            <template #prepend><rd-icon name="book" :size="20" class="me-3"></rd-icon></template>
                            {{ $t('Recipes') }} ({{ associatedRecipeCount }})
                        </v-list-item>
                        <v-list-item v-if="selectedSupermarket != null" @click="supermarketDialog = true">
                            <template #prepend><rd-icon name="store" :size="20" class="me-3"></rd-icon></template>
                            {{ $t('rd_ShoppingEditOrder') }}
                        </v-list-item>
                        <v-list-item @click="exportDialog = true">
                            <template #prepend><rd-icon name="download" :size="20" class="me-3"></rd-icon></template>
                            {{ $t('Export') }}
                        </v-list-item>
                        <v-list-item @click="settingsSheet = true">
                            <template #prepend><rd-icon name="sliders" :size="20" class="me-3"></rd-icon></template>
                            {{ $t('rd_ShoppingListSettings') }}
                        </v-list-item>
                    </v-list>
                </v-menu>
            </div>
        </header>

        <span class="rd-shop__bar" role="progressbar" :aria-valuemin="0" :aria-valuemax="progress.total" :aria-valuenow="progress.done"
              :aria-label="$t('rd_ShoppingProgress', {done: progress.done, total: progress.total})">
            <span :style="{width: progress.percent + '%'}"></span>
        </span>

        <div class="rd-shop__layout">
            <div class="rd-shop__main">
                <!-- Supermarkt-Chips + Listen-Filter -->
                <div class="rd-shop__chips rd-scroll-x d-print-none">
                    <button v-for="s in marketChips" :key="s.id" type="button" class="rd-shop__chip" :class="{'rd-shop__chip--on': s.id == selectedSupermarket?.id}"
                            :aria-pressed="s.id == selectedSupermarket?.id" @click="selectSupermarket(s)">
                        {{ s.name }}
                    </button>
                    <button type="button" class="rd-shop__chip" :class="{'rd-shop__chip--on': selectedSupermarket == null}" :aria-pressed="selectedSupermarket == null"
                            @click="selectSupermarket(null)">
                        {{ $t('All') }}
                    </button>
                    <v-menu location="bottom start" max-height="420">
                        <template #activator="{props: menuProps}">
                            <button type="button" class="rd-shop__chip rd-shop__chip--icon" :aria-label="$t('rd_ShoppingMoreMarkets')" v-bind="menuProps">
                                <rd-icon name="store" :size="18"></rd-icon>
                                <rd-icon name="chevron-down" :size="16"></rd-icon>
                            </button>
                        </template>
                        <v-list density="compact">
                            <v-list-item @click="selectSupermarket(null)">{{ $t('SelectNone') }}</v-list-item>
                            <v-list-item v-for="s in supermarkets" :key="s.id" :active="s.id == selectedSupermarket?.id" @click="selectSupermarket(s)">
                                {{ s.name }}
                            </v-list-item>
                            <v-list-item prepend-icon="$create" :to="{name: 'ModelEditPage', params: {model: 'Supermarket'}}">{{ $t('Create') }}</v-list-item>
                        </v-list>
                    </v-menu>
                    <span class="rd-shop__chips-sep" aria-hidden="true"></span>
                    <shopping-list-select-chip class="rd-shop__listchip"
                                               v-model:ids="useUserPreferenceStore().deviceSettings.shopping_selected_shopping_lists"
                                               :shopping-lists="useShoppingStore().shoppingLists"
                                               @refresh="useShoppingStore().loadShoppingLists()"></shopping-list-select-chip>
                </div>

                <rd-shopping-quick-input></rd-shopping-quick-input>

                <div v-if="useShoppingStore().hasFailedItems()" class="rd-shop__warn" role="alert">
                    <rd-icon name="cloud-off" :size="20"></rd-icon>
                    <span>{{ $t('ShoppingBackgroundSyncWarning') }}</span>
                    <b class="rd-num">{{ useShoppingStore().itemCheckSyncQueue.length }}</b>
                </div>

                <!-- Auswahlmodus: Sammelaktionen -->
                <div v-if="selectEnabled" class="rd-shop__selectbar d-print-none" role="toolbar" :aria-label="$t('rd_ShoppingSelectMode')">
                    <div class="rd-shop__selectrow">
                        <button type="button" class="rd-shop__tool" :aria-label="$t('rd_ShoppingEndSelect')" :title="$t('rd_ShoppingEndSelect')" @click="endSelect()">
                            <rd-icon name="x" :size="20"></rd-icon>
                        </button>
                        <span class="rd-shop__selectcount rd-num">{{ $t('rd_ShoppingSelectedCount', {count: selectedLines.length}) }}</span>
                        <button type="button" class="rd-shop__tool" :aria-label="isAllSelected() ? $t('SelectNone') : $t('SelectAll')" :title="isAllSelected() ? $t('SelectNone') : $t('SelectAll')"
                                @click="isAllSelected() ? (selectedLines = []) : selectAll()">
                            <rd-icon :name="isAllSelected() ? 'square' : 'square-check'" :size="20"></rd-icon>
                        </button>
                        <span class="rd-shop__selectspacer"></span>
                        <button type="button" class="rd-shop__tool" :aria-label="$t('rd_ShoppingDeleteSelected')" :title="$t('rd_ShoppingDeleteSelected')"
                                :disabled="selectedLines.length == 0" @click="batchDeleteEntries()">
                            <rd-icon name="trash" :size="20"></rd-icon>
                        </button>
                        <button type="button" class="rd-shop__tool rd-shop__tool--accent" :aria-label="$t('rd_ShoppingCheckSelected')" :title="$t('rd_ShoppingCheckSelected')"
                                :disabled="selectedLines.length == 0" @click="batchCheckEntries()">
                            <rd-icon name="check" :size="20" :stroke-width="2.5"></rd-icon>
                        </button>
                    </div>
                    <div class="rd-shop__selectrow">
                        <shopping-list-select-chip class="rd-shop__listchip"
                                                   v-model="selectedShoppingLists"
                                                   :shopping-lists="useShoppingStore().shoppingLists"
                                                   show-update hide-edit hide-create
                                                   @refresh="useShoppingStore().loadShoppingLists()"
                                                   @update="batchUpdateShoppingLists"></shopping-list-select-chip>
                        <category-select-chip class="rd-shop__listchip" :categories="useShoppingStore().supermarketCategories"
                                              @update="batchUpdateCategories"></category-select-chip>
                    </div>
                </div>

                <!-- Liste -->
                <div v-if="!useShoppingStore().initialized" class="rd-shop__groups" aria-busy="true">
                    <div v-for="i in 2" :key="i" class="rd-shop__group">
                        <v-skeleton-loader type="text" width="120" class="rd-shop__skel-title"></v-skeleton-loader>
                        <div class="rd-card rd-shop__card">
                            <v-skeleton-loader v-for="j in 3" :key="j" type="list-item-avatar" class="rd-shop__skel"></v-skeleton-loader>
                        </div>
                    </div>
                </div>

                <div v-else class="rd-shop__groups">
                    <section v-for="g in openGroups" :key="g.name" class="rd-shop__group">
                        <div class="rd-shop__group-head">
                            <button v-if="selectEnabled" type="button" class="rd-shop__group-select"
                                    :aria-label="isAllSelected(g.category) ? $t('rd_ShoppingGroupNone', {group: g.label}) : $t('rd_ShoppingGroupAll', {group: g.label})"
                                    @click="isAllSelected(g.category) ? deselectCategory(g.category) : selectAll(g.category)">
                                <rd-icon :name="isAllSelected(g.category) ? 'square-check' : 'square'" :size="18"></rd-icon>
                            </button>
                            <h2 class="rd-label rd-shop__group-name" >{{ g.label }}</h2>
                            <span class="rd-label rd-num">{{ g.foods.length }}</span>
                        </div>
                        <div class="rd-card rd-shop__card">
                            <rd-shopping-row v-for="f in g.foods" :key="f.food.id" :shopping-list-food="f"
                                             :select-enabled="selectEnabled" :selected="selectedLines.includes(f)"
                                             @select="(v: boolean) => toggleSelect(f, v)"></rd-shopping-row>
                        </div>
                    </section>

                    <div v-if="progress.total > 0 && openFoodCount == 0" class="rd-shop__alldone">
                        <span class="rd-shop__alldone-title">{{ $t('rd_ShoppingAllDone') }}</span>
                        <span v-if="useUserPreferenceStore().userSettings.shoppingAddOnhand" class="rd-meta">{{ $t('rd_ShoppingAllDoneHint') }}</span>
                    </div>

                    <div v-if="progress.total == 0 && openFoodCount == 0" class="rd-shop__empty rd-card">
                        <rd-icon name="cart" :size="28"></rd-icon>
                        <span class="rd-shop__empty-title">{{ $t('rd_ShoppingEmpty') }}</span>
                        <span class="rd-meta">{{ $t('rd_ShoppingEmptyHint') }}</span>
                    </div>

                    <!-- Erledigt (einklappbar) -->
                    <section v-if="doneFoods.length > 0" class="rd-shop__group">
                        <button type="button" class="rd-shop__done-toggle" :aria-expanded="doneOpen" aria-controls="rd-shop-done" @click="doneOpen = !doneOpen">
                            <span>{{ $t('rd_ShoppingDoneCount', {count: doneFoods.length}) }}</span>
                            <rd-icon name="chevron-down" :size="20" class="rd-shop__chevron" :class="{'rd-shop__chevron--open': doneOpen}"></rd-icon>
                        </button>
                        <div v-if="doneOpen" id="rd-shop-done" class="rd-shop__card rd-shop__card--done">
                            <rd-shopping-row v-for="f in doneFoods" :key="f.food.id" :shopping-list-food="f" done
                                             :select-enabled="selectEnabled" :selected="selectedLines.includes(f)"
                                             @select="(v: boolean) => toggleSelect(f, v)"></rd-shopping-row>
                        </div>
                    </section>
                </div>

                <!-- Debug (nur im Server-Debug-Modus einschaltbar) -->
                <div v-if="useUserPreferenceStore().deviceSettings.shopping_show_debug" class="rd-shop__debug">
                    <div class="rd-card rd-shop__debug-card">
                        <h3 class="rd-section-title">Auto Sync Debug</h3>
                        <button type="button" class="rd-btn rd-btn--outline" @click="useShoppingStore().autoSync()">Run Sync</button>
                        <div>currentlyUpdating: {{ useShoppingStore().currentlyUpdating }}</div>
                        <div>hasFocus: {{ useShoppingStore().autoSyncHasFocus }}</div>
                        <div>autoSyncTimeoutId: {{ useShoppingStore().autoSyncTimeoutId }}</div>
                        <div>autoSyncLastTimestamp: {{ useShoppingStore().autoSyncLastTimestamp }}</div>
                    </div>
                    <div class="rd-card rd-shop__debug-card">
                        <h3 class="rd-section-title">Sync Queue Debug</h3>
                        <div>Length: {{ useShoppingStore().itemCheckSyncQueue.length }}</div>
                        <div>Has Failed Items: {{ useShoppingStore().hasFailedItems() }}</div>
                        <div v-for="(i, idx) in useShoppingStore().itemCheckSyncQueue" :key="idx">{{ i }}</div>
                    </div>
                    <div class="rd-card rd-shop__debug-card">
                        <h3 class="rd-section-title">Undo Debug</h3>
                        <div v-for="(i, idx) in useShoppingStore().undoStack" :key="idx">{{ i.type }} {{ i.entries.flatMap((e: ShoppingListEntry) => e.food?.name) }}</div>
                    </div>
                </div>
            </div>

            <!-- Desktop: Seitenleiste mit Rezepten und Supermarkt -->
            <aside v-if="lgAndUp" class="rd-shop__side">
                <section class="rd-card-lg rd-shop__panel">
                    <div class="rd-shop__panel-head">
                        <h2 class="rd-section-title">{{ $t('Recipes') }}</h2>
                        <span class="rd-meta rd-num">{{ associatedRecipeCount }}</span>
                    </div>
                    <rd-shopping-recipes></rd-shopping-recipes>
                </section>
                <section class="rd-card-lg rd-shop__panel">
                    <div class="rd-shop__panel-head">
                        <h2 class="rd-section-title">{{ $t('Supermarket') }}</h2>
                        <span v-if="selectedSupermarket" class="rd-meta">{{ selectedSupermarket.name }}</span>
                    </div>
                    <template v-if="selectedSupermarket">
                        <ol v-if="selectedSupermarket.categoryToSupermarket?.length" class="rd-shop__order">
                            <li v-for="c in selectedSupermarket.categoryToSupermarket" :key="c.id">{{ c.category.name }}</li>
                        </ol>
                        <p v-else class="rd-meta rd-shop__panel-text">{{ $t('rd_ShoppingSupermarketHint') }}</p>
                        <button type="button" class="rd-btn rd-btn--soft rd-shop__panel-btn" @click="supermarketDialog = true">{{ $t('rd_ShoppingEditOrder') }}</button>
                    </template>
                    <p v-else class="rd-meta rd-shop__panel-text">{{ $t('rd_ShoppingNoSupermarket') }}</p>
                </section>
            </aside>
        </div>

        <!-- Dialoge -->
        <rd-shopping-sheet v-model="settingsSheet" :title="$t('rd_ShoppingListSettings')">
            <rd-shopping-settings></rd-shopping-settings>
        </rd-shopping-sheet>
        <rd-shopping-sheet v-if="!lgAndUp" v-model="recipesSheet" :title="$t('Recipes')">
            <rd-shopping-recipes></rd-shopping-recipes>
        </rd-shopping-sheet>
        <shopping-export-dialog v-model="exportDialog" activator="model"></shopping-export-dialog>
        <model-edit-dialog v-if="selectedSupermarket != null" v-model="supermarketDialog" model="Supermarket" :item="supermarketItem"
                           @save="(s: Supermarket) => (useUserPreferenceStore().deviceSettings.shopping_selected_supermarket = s)"></model-edit-dialog>
    </div>
</template>

<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, shallowRef, watch} from "vue";
import {useDisplay} from "vuetify";
import {onBeforeRouteLeave} from "vue-router";
import {useI18n} from "vue-i18n";
import {ApiApi, ResponseError, ShoppingList, ShoppingListEntry, Supermarket, SupermarketCategory} from "@/openapi";
import {useShoppingStore} from "@/stores/ShoppingStore";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import {ErrorMessageType, useMessageStore} from "@/stores/MessageStore";
import {IShoppingListCategory, IShoppingListFood} from "@/types/Shopping";
import RdIcon from "@/components/redesign/RdIcon.vue";
import RdShoppingRow from "@/components/redesign/shopping/RdShoppingRow.vue";
import RdShoppingQuickInput from "@/components/redesign/shopping/RdShoppingQuickInput.vue";
import RdShoppingRecipes from "@/components/redesign/shopping/RdShoppingRecipes.vue";
import RdShoppingSettings from "@/components/redesign/shopping/RdShoppingSettings.vue";
import RdShoppingSheet from "@/components/redesign/shopping/RdShoppingSheet.vue";
import {allChecked, foodsWithChecked} from "@/components/redesign/shopping/shoppingLine";
import ShoppingListSelectChip from "@/components/inputs/ShoppingListSelectChip.vue";
import CategorySelectChip from "@/components/inputs/CategorySelectChip.vue";
import ShoppingExportDialog from "@/components/dialogs/ShoppingExportDialog.vue";
import ModelEditDialog from "@/components/dialogs/ModelEditDialog.vue";

/**
 * Neue Einkaufsliste (/shopping). Logik (Store, Sync, Offline-Queue, Undo, Gruppierung) kommt unverändert aus dem ShoppingStore,
 * Auto-Sync-Loop, Sammelaktionen und Supermarkt-Aktualisierung wie in der alten ShoppingListView.
 */
const {t} = useI18n()
const {lgAndUp} = useDisplay()

const exportDialog = ref(false)
const settingsSheet = ref(false)
const recipesSheet = ref(false)
const supermarketDialog = ref(false)
const supermarkets = ref([] as Supermarket[])

const selectEnabled = ref(false)
const selectedLines = shallowRef([] as IShoppingListFood[])
const selectedShoppingLists = ref([] as ShoppingList[])

const doneOpen = ref(useUserPreferenceStore().deviceSettings.shopping_show_checked_entries)
watch(() => useUserPreferenceStore().deviceSettings.shopping_show_checked_entries, (v) => doneOpen.value = v)

const selectedSupermarket = computed(() => useUserPreferenceStore().deviceSettings.shopping_selected_supermarket)
// ModelEditDialog typisiert :item nur als null, deshalb als any durchreichen
const supermarketItem = computed<any>(() => selectedSupermarket.value)
const associatedRecipeCount = computed(() => useShoppingStore().getAssociatedRecipes().length)

/**
 * Gruppen mit offenen (nicht vollständig abgehakten) Lebensmitteln, in der Reihenfolge des Stores
 */
const openGroups = computed(() => {
    return useShoppingStore().entriesByGroup.map(category => {
        const foods = Array.from(category.foods.values()).filter(f => !allChecked(Array.from(f.entries.values())))
        const undefinedCategory = category.name === useShoppingStore().UNDEFINED_CATEGORY
        return {name: category.name, label: undefinedCategory ? t('NoCategory') : category.name, undefinedCategory, category, foods}
    }).filter(g => g.foods.length > 0)
})
const openFoodCount = computed(() => openGroups.value.reduce((sum, g) => sum + g.foods.length, 0))

/**
 * Lebensmittel inklusive abgehakter Einträge (für Fortschritt und Erledigt-Bereich)
 */
const allFoods = computed(() => {
    // entriesByGroup als Abhängigkeit, damit Umgruppieren/Filtern auch hier neu rechnet
    void useShoppingStore().entriesByGroup
    return foodsWithChecked(useShoppingStore().entries, useUserPreferenceStore().deviceSettings)
})
const doneFoods = computed(() => allFoods.value.filter(f => allChecked(Array.from(f.entries.values()))))
const progress = computed(() => {
    const total = allFoods.value.length
    const done = doneFoods.value.length
    return {total, done, percent: total > 0 ? Math.round(done / total * 100) : 0}
})

/**
 * Supermarkt-Chips: Supermärkte mit Kategorien zuerst, dann alphabetisch; der gewählte ist immer sichtbar
 */
const marketChips = computed(() => {
    const limit = lgAndUp.value ? 4 : 3
    const sorted = [...supermarkets.value.filter(s => (s.categoryToSupermarket?.length ?? 0) > 0), ...supermarkets.value.filter(s => !((s.categoryToSupermarket?.length ?? 0) > 0))]
    const chips = sorted.slice(0, limit)
    const sel = selectedSupermarket.value
    if (sel != null && chips.findIndex(s => s.id == sel.id) == -1) {
        if (chips.length >= limit) chips.pop()
        chips.push(sel)
    }
    return chips
})

function selectSupermarket(s: Supermarket | null) {
    useUserPreferenceStore().deviceSettings.shopping_selected_supermarket = s
    useShoppingStore().updateEntriesStructure()
}

watch(() => useUserPreferenceStore().deviceSettings, () => {
    useShoppingStore().updateEntriesStructure()
}, {deep: true})

watch(() => useShoppingStore().entriesByGroup, () => {
    selectedLines.value = []
})

function onVisibilityChange() {
    useShoppingStore().autoSyncHasFocus = (document.visibilityState === 'visible')
}

onMounted(() => {
    document.addEventListener("visibilitychange", onVisibilityChange)

    // die Tab-Leiste lädt den Store beim Start schon einmal; dann nur Änderungen holen statt alles neu zu laden
    if (useShoppingStore().initialized) {
        useShoppingStore().autoSync()
    } else if (!useShoppingStore().currentlyUpdating) {
        useShoppingStore().refreshFromAPI()
    }

    autoSyncLoop()

    // gewählten Supermarkt neu laden, die Kategorie-Reihenfolge könnte sich geändert haben
    if (selectedSupermarket.value != null) {
        new ApiApi().apiSupermarketRetrieve({id: selectedSupermarket.value.id!}).then(r => {
            useUserPreferenceStore().deviceSettings.shopping_selected_supermarket = r
        }).catch(err => {
            if (err instanceof ResponseError && err.response.status == 404) {
                useUserPreferenceStore().deviceSettings.shopping_selected_supermarket = null
            }
        })
    }

    loadSupermarkets()
    useShoppingStore().loadShoppingLists()
})

onBeforeUnmount(() => {
    document.removeEventListener("visibilitychange", onVisibilityChange)
    clearTimeout(useShoppingStore().autoSyncTimeoutId)
})

onBeforeRouteLeave(() => {
    clearTimeout(useShoppingStore().autoSyncTimeoutId)
})

/**
 * Auto-Sync im eingestellten Intervall (wie ShoppingListView.autoSyncLoop)
 */
function autoSyncLoop() {
    clearTimeout(useShoppingStore().autoSyncTimeoutId)

    // bei ausgeschaltetem Sync (0) jede Sekunde prüfen, ob er wieder eingeschaltet wurde
    const timeout = Math.max(useUserPreferenceStore().userSettings.shoppingAutoSync!, 1) * 1000

    useShoppingStore().autoSyncTimeoutId = window.setTimeout(() => {
        if (useUserPreferenceStore().userSettings.shoppingAutoSync! > 0) {
            useShoppingStore().autoSync()
        }
        autoSyncLoop()
    }, timeout)
}

function loadSupermarkets() {
    new ApiApi().apiSupermarketList({pageSize: 100}).then(r => {
        supermarkets.value = r.results
    }).catch(err => {
        useMessageStore().addError(ErrorMessageType.FETCH_ERROR, err)
    })
}

// ---------- Auswahlmodus ----------

function startSelect() {
    selectEnabled.value = true
    selectedLines.value = []
}

function endSelect() {
    selectEnabled.value = false
    selectedLines.value = []
}

function toggleSelect(food: IShoppingListFood, value: boolean) {
    if (value) {
        if (!selectedLines.value.includes(food)) selectedLines.value = [...selectedLines.value, food]
    } else {
        selectedLines.value = selectedLines.value.filter(f => f !== food)
    }
}

function selectAll(category: IShoppingListCategory | undefined = undefined) {
    const add: IShoppingListFood[] = []
    openGroups.value.forEach(g => {
        if (category != undefined && g.category !== category) return
        g.foods.forEach(f => {
            if (!selectedLines.value.includes(f)) add.push(f)
        })
    })
    selectedLines.value = selectedLines.value.concat(add)
}

function deselectCategory(category: IShoppingListCategory) {
    const ids = new Set(Array.from(category.foods.values()).map(f => f.food.id))
    selectedLines.value = selectedLines.value.filter(f => !ids.has(f.food.id))
}

function isAllSelected(category: IShoppingListCategory | undefined = undefined) {
    const groups = category ? openGroups.value.filter(g => g.category === category) : openGroups.value
    const foods = groups.flatMap(g => g.foods)
    return foods.length > 0 && foods.every(f => selectedLines.value.includes(f))
}

function selectedEntries() {
    return selectedLines.value.flatMap(slf => Array.from(slf.entries.values()))
}

function batchUpdateShoppingLists() {
    useShoppingStore().updateEntryShoppingLists(selectedEntries(), selectedShoppingLists.value)
    selectedLines.value = []
}

function batchUpdateCategories(category: SupermarketCategory) {
    useShoppingStore().updateCategories(selectedLines.value, category)
    selectedLines.value = []
}

function batchDeleteEntries() {
    selectedEntries().forEach(entry => useShoppingStore().deleteObject(entry, true))
    selectedLines.value = []
}

function batchCheckEntries() {
    const entries = selectedEntries()
    if (entries.length) {
        useShoppingStore().setEntriesCheckedState(entries, true, true)
    }
    selectedLines.value = []
}
</script>

<style scoped>
.rd-shop {
    padding: 24px 24px 32px;
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.rd-shop--desk {
    max-width: 1280px;
    margin: 0 auto;
    padding: 24px 32px 64px;
    gap: 20px;
}

.rd-shop__head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
}

.rd-shop__title {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
}

.rd-shop__progress-text {
    font-size: 14px;
    font-weight: 500;
    color: var(--ink2);
    display: inline-flex;
    align-items: center;
    gap: 8px;
}

.rd-shop__sync {
    color: var(--ink3);
}

.rd-shop__actions {
    display: flex;
    gap: 8px;
    flex: none;
}

.rd-shop__round {
    width: 44px;
    height: 44px;
    border-radius: 22px;
    border: 1px solid var(--line-strong);
    background: var(--surface);
    color: var(--ink);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
}

.rd-shop__bar {
    height: 8px;
    border-radius: 4px;
    background: var(--surface2);
    overflow: hidden;
    display: block;
}

.rd-shop__bar span {
    display: block;
    height: 8px;
    border-radius: 4px;
    background: var(--green-fill);
    transition: width .3s;
}

.rd-shop__layout {
    display: flex;
    flex-direction: column;
    gap: 24px;
}

.rd-shop--desk .rd-shop__layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 380px;
    gap: 32px;
    align-items: start;
    margin-top: 4px;
}

.rd-shop__main {
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0;
}

.rd-shop__chips {
    gap: 8px;
    align-items: center;
    margin: 0 -24px;
    padding: 0 24px;
}

.rd-shop--desk .rd-shop__chips {
    margin: 0;
    padding: 0;
}

.rd-shop__chip {
    height: 44px;
    padding: 0 16px;
    border-radius: 999px;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    background: var(--surface);
    color: var(--ink);
    border: 1px solid var(--line-strong);
    white-space: nowrap;
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 4px;
}

.rd-shop__chip--on {
    background: var(--inverse);
    color: var(--on-inverse);
    border-color: var(--inverse);
}

.rd-shop__chip--icon {
    padding: 0 12px;
    color: var(--ink2);
}

.rd-shop__chips-sep {
    width: 1px;
    height: 24px;
    background: var(--line-strong);
    flex: none;
}

/* bestehende Vuetify-Chips (Listen-Filter, Kategorie) an die Pillen-Optik angleichen */
.rd-shop__listchip, :deep(.rd-shop__listchip) {
    height: 40px !important;
    border-radius: 999px !important;
    padding: 0 14px !important;
    margin: 0 !important;
    font-size: 14px !important;
    font-weight: 700;
    border-color: var(--line-strong) !important;
    background: var(--surface);
    flex: none;
}

.rd-shop__warn {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 16px;
    border-radius: 16px;
    background: var(--yellow-soft);
    color: var(--yellow-ink);
    font-size: 14px;
    font-weight: 500;
}

.rd-shop__warn span {
    flex: 1;
}

.rd-shop__selectbar {
    position: sticky;
    z-index: 5;
    top: calc(var(--v-layout-top, 0px) + 8px);
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 8px;
    border-radius: 20px;
    background: var(--surface);
    box-shadow: var(--shadow);
    border: 1px solid var(--accent-line);
}

.rd-shop--desk .rd-shop__selectbar {
    flex-direction: row;
    align-items: center;
}

.rd-shop--desk .rd-shop__selectrow:first-child {
    flex: 1;
}

.rd-shop__selectrow {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
}

.rd-shop__selectcount {
    font-size: 14px;
    font-weight: 700;
}

.rd-shop__selectspacer {
    flex: 1;
}

.rd-shop__tool {
    width: 44px;
    height: 44px;
    border-radius: 14px;
    border: 0;
    background: var(--surface2);
    color: var(--ink);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex: none;
}

.rd-shop__tool:disabled {
    opacity: .5;
    cursor: default;
}

.rd-shop__tool--accent {
    background: var(--accent);
    color: #fff;
}

.rd-shop__groups {
    display: flex;
    flex-direction: column;
    gap: 20px;
    margin-top: 8px;
}

.rd-shop__group {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.rd-shop__group-head {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 20px;
}

.rd-shop__group-name {
    flex: 1;
    margin: 0;
    line-height: 20px;
}

.rd-shop__group-select {
    width: 44px;
    height: 44px;
    margin: -12px 0 -12px -12px;
    border: 0;
    background: none;
    color: var(--ink2);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    border-radius: 14px;
}

.rd-shop__card {
    padding: 4px 0;
}

.rd-shop__card--done {
    background: var(--surface);
    border-radius: 20px;
    opacity: .6;
}

.rd-shop__skel-title {
    background: transparent !important;
}

.rd-shop__skel {
    background: transparent !important;
}

.rd-shop__alldone {
    background: var(--green-soft);
    border-radius: 20px;
    padding: 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    text-align: center;
}

.rd-shop__alldone-title {
    font-size: 16px;
    font-weight: 700;
    color: var(--green-ink);
}

.rd-shop__empty {
    padding: 32px 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    text-align: center;
    color: var(--ink3);
}

.rd-shop__empty-title {
    font-size: 16px;
    font-weight: 700;
    color: var(--ink);
}

.rd-shop__done-toggle {
    height: 44px;
    border: 0;
    background: none;
    padding: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    cursor: pointer;
    color: var(--ink2);
    font-size: 14px;
    font-weight: 700;
}

.rd-shop__chevron {
    transition: transform .2s;
}

.rd-shop__chevron--open {
    transform: rotate(180deg);
}

.rd-shop__debug {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 16px;
}

.rd-shop__debug-card {
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 12px;
    overflow-wrap: anywhere;
}

.rd-shop__side {
    display: flex;
    flex-direction: column;
    gap: 24px;
    position: sticky;
    top: calc(var(--v-layout-top, 0px) + 24px);
}

.rd-shop__panel {
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.rd-shop__panel-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
}

.rd-shop__panel-text {
    margin: 0;
}

.rd-shop__panel-btn {
    width: 100%;
    min-height: 48px;
}

.rd-shop__order {
    margin: 0;
    padding-left: 22px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 14px;
    font-weight: 500;
    color: var(--ink2);
}
</style>
