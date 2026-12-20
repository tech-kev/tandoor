<template>
    <div class="rd-root rd-pantry" :class="{'rd-pantry--desktop': lgAndUp}">
        <header class="rd-pantry__head">
            <div class="d-flex flex-column ga-1" style="min-width: 0">
                <span class="rd-meta">{{ countText }}</span>
                <h1 :class="lgAndUp ? 'rd-h1-desktop' : 'rd-h1'">{{ $t('Pantry') }}</h1>
            </div>
            <div class="d-flex ga-2 d-print-none">
                <button type="button" class="rd-icon-btn rd-pantry__head-btn" :class="{'rd-pantry__head-btn--on': showFilter || food}"
                        :aria-label="$t('rd_FilterByFood')" :aria-expanded="showFilter" @click="showFilter = !showFilter">
                    <rd-icon name="filter" :size="20"></rd-icon>
                </button>
                <router-link v-if="lgAndUp" :to="{name: 'InventoryBookingPage'}" class="rd-btn rd-btn--outline">
                    <rd-icon name="list" :size="20"></rd-icon>
                    {{ $t('InventoryBooking') }}
                </router-link>
                <button v-if="lgAndUp" type="button" class="rd-btn rd-btn--primary" @click="openBooking('add')">
                    <rd-icon name="scan" :size="20"></rd-icon>
                    {{ $t('rd_BookIn') }}
                </button>
                <button v-else type="button" class="rd-icon-btn rd-pantry__head-btn" :aria-label="$t('rd_PantryMore')">
                    <rd-icon name="more" :size="20" stroke-width="2.5"></rd-icon>
                    <v-menu activator="parent" location="bottom end">
                        <v-list density="compact">
                            <v-list-item prepend-icon="$create" :title="$t('rd_BookIn')" @click="openBooking('add')"></v-list-item>
                            <v-list-item prepend-icon="fa-solid fa-list" :title="$t('InventoryBooking')" :to="{name: 'InventoryBookingPage'}"></v-list-item>
                            <v-list-item prepend-icon="fa-solid fa-warehouse" :title="$t('InventoryLocation')"
                                         :to="{name: 'ModelListPage', params: {model: 'InventoryLocation'}}"></v-list-item>
                        </v-list>
                    </v-menu>
                </button>
            </div>
        </header>
        <p class="rd-meta rd-pantry__help">{{ $t('PantryHelp') }}</p>

        <div v-if="showFilter || food" class="rd-pantry__filter d-print-none">
            <v-model-select model="Food" v-model="food" :label="$t('rd_FilterByFood')" hide-details density="compact"></v-model-select>
        </div>

        <div class="rd-pantry__top">
            <!-- hint: expiring soon -> search recipes with these foods -->
            <router-link v-if="expiringFoods.length > 0" class="rd-pantry__hint rd-focus d-print-none"
                         :to="{name: 'SearchPage', query: {foods: expiringFoods.map(f => String(f.id))}}">
                <span class="rd-pantry__hint-icon"><rd-icon name="clock" :size="22"></rd-icon></span>
                <span class="rd-pantry__hint-text">
                    <span class="rd-pantry__hint-title">{{ $t('rd_ExpiringSoon', expiringFoods.length) }}</span>
                    <span class="rd-pantry__hint-sub">{{ $t('rd_ExpiringFindRecipes', {names: expiringNames}) }}</span>
                </span>
                <rd-icon name="chevron-right" :size="20" class="rd-pantry__hint-chev"></rd-icon>
            </router-link>

            <div class="rd-pantry__places d-print-none" v-if="locations.length > 0">
                <rd-segment v-model="location" :items="locationItems" :label="$t('InventoryLocation')"
                            :style="{'--rd-places': locationItems.length}"></rd-segment>
            </div>
        </div>

        <div class="rd-card rd-pantry__list">
            <template v-if="loading && items.length == 0">
                <div v-for="i in 4" :key="i" class="rd-pantry__row">
                    <span class="rd-pantry__skeleton"></span>
                </div>
            </template>
            <p v-else-if="items.length == 0" class="rd-meta rd-pantry__empty">{{ $t('rd_PantryEmpty') }}</p>

            <div v-for="item in items" :key="item.id" class="rd-pantry__row">
                <span class="rd-pantry__text">
                    <span class="rd-pantry__name">{{ item.food.name }}</span>
                    <span class="rd-pantry__meta">
                        <span class="rd-num">{{ amountText(item) }}</span>
                        <span v-if="badge(item)" class="rd-chip" :class="badge(item)!.cls">{{ badge(item)!.text }}</span>
                        <span v-if="location == 0" class="rd-pantry__loc">
                            {{ item.inventoryLocation.name }}<rd-icon v-if="item.inventoryLocation.isFreezer" name="snowflake" :size="14"
                                                                       :aria-label="$t('Freezer')"></rd-icon>
                        </span>
                        <rd-icon v-else-if="item.inventoryLocation.isFreezer" name="snowflake" :size="14" :aria-label="$t('Freezer')"></rd-icon>
                        <span v-if="item.subLocation" class="rd-pantry__loc">· {{ item.subLocation }}</span>
                        <span v-if="item.code" class="rd-chip rd-pantry__code" :title="$t('Code')">#{{ item.code }}</span>
                    </span>
                </span>
                <span class="rd-pantry__onhand" aria-hidden="true">{{ $t('rd_OnHand') }}</span>
                <rd-toggle :model-value="!!item.food.foodOnhand" :label="$t('rd_OnHandFor', {name: item.food.name})"
                           :disabled="updatingFood == item.food.id" @update:model-value="(v: boolean) => setOnhand(item, v)"></rd-toggle>
                <button type="button" class="rd-pantry__more d-print-none" :aria-label="$t('rd_EntryActions', {name: item.food.name})">
                    <rd-icon name="more-vertical" :size="20"></rd-icon>
                    <v-menu activator="parent" location="bottom end">
                        <v-list density="compact">
                            <v-list-item prepend-icon="fa-solid fa-clock-rotate-left" :title="$t('History')"
                                         @click="entryLogEntry = item; entryLogDialog = true"></v-list-item>
                            <v-list-item prepend-icon="fa-solid fa-minus" :title="$t('Remove')" @click="openBooking('remove', item)"></v-list-item>
                            <v-list-item prepend-icon="fa-solid fa-arrow-right" :title="$t('Move')" @click="openBooking('move', item)"></v-list-item>
                        </v-list>
                    </v-menu>
                </button>
            </div>
        </div>

        <v-pagination v-if="pageCount > 1" v-model="page" :length="pageCount" density="comfortable" class="mt-4 d-print-none"
                      :total-visible="lgAndUp ? 7 : 5"></v-pagination>

        <!-- mobile: floating booking button above the tab bar -->
        <button v-if="!lgAndUp" type="button" class="rd-pantry__fab d-print-none" @click="openBooking('add')">
            <rd-icon name="scan" :size="22"></rd-icon>
            {{ $t('rd_BookIn') }}
        </button>

        <inventory-entry-log-dialog v-model="entryLogDialog" :inventory-entry="entryLogEntry ?? undefined"></inventory-entry-log-dialog>
        <pantry-booking-dialog v-model="bookingDialog" :booking-mode="bookingMode" :inventory-entry-id="bookingEntry?.id"
                               @update="refresh()"></pantry-booking-dialog>
    </div>
</template>

<script setup lang="ts">
import {computed, onMounted, ref, watch} from "vue";
import {useDisplay} from "vuetify";
import {useI18n} from "vue-i18n";
import {DateTime} from "luxon";
import {ApiApi, ApiInventoryEntryListRequest, Food, InventoryEntry, InventoryLocation} from "@/openapi";
import {ErrorMessageType, useMessageStore} from "@/stores/MessageStore";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import {pluralString} from "@/utils/model_utils";
import RdIcon from "@/components/redesign/RdIcon.vue";
import RdSegment from "@/components/redesign/RdSegment.vue";
import RdToggle from "@/components/redesign/pantry/RdToggle.vue";
import VModelSelect from "@/components/inputs/VModelSelect.vue";
import InventoryEntryLogDialog from "@/components/dialogs/InventoryEntryLogDialog.vue";
import PantryBookingDialog from "@/components/dialogs/PantryBookingDialog.vue";

/**
 * Vorrat (Redesign): Lagerort-Segment, Ablauf-Badges, vorrätig-Schalter, Hinweis „läuft bald ab“, Einbuchen
 */
const SOON_DAYS = 3

const {lgAndUp} = useDisplay()
const {t, locale} = useI18n()

const loading = ref(false)
const items = ref([] as InventoryEntry[])
const itemCount = ref(0)
const page = ref(1)
const pageSize = ref(useUserPreferenceStore().deviceSettings.general_tableItemsPerPage || 25)
const pageCount = computed(() => Math.ceil(itemCount.value / pageSize.value))

const locations = ref([] as InventoryLocation[])
const location = ref<number>(0)
const food = ref<Food | undefined>(undefined)
const showFilter = ref(false)

// summary over all entries (count text, expiring hint)
const summaryEntries = ref([] as InventoryEntry[])
const summaryCount = ref(0)

const entryLogDialog = ref(false)
const entryLogEntry = ref<InventoryEntry | null>(null)
const bookingDialog = ref(false)
const bookingMode = ref('add')
const bookingEntry = ref<InventoryEntry | null>(null)
const updatingFood = ref<number | undefined>(undefined)

const locationItems = computed(() => [{title: t('All'), value: 0}].concat(locations.value.map(l => ({title: l.name, value: l.id!}))))

const countText = computed(() => {
    const places = new Set(summaryEntries.value.map(e => e.inventoryLocation.id)).size
    return t('rd_PantryCount', {n: summaryCount.value, places: t('rd_NPlaces', places)})
})

const expiringFoods = computed(() => {
    const foods = [] as Food[]
    summaryEntries.value.forEach(e => {
        const days = daysUntil(e)
        if (days != null && days <= SOON_DAYS && !foods.find(f => f.id == e.food.id)) foods.push(e.food)
    })
    return foods
})

const expiringNames = computed(() => {
    const names = expiringFoods.value.map(f => f.name)
    if (names.length <= 3) return names.join(', ')
    return names.slice(0, 3).join(', ') + ' …'
})

onMounted(() => {
    new ApiApi().apiInventoryLocationList({pageSize: 100}).then(r => {
        locations.value = r.results
    }).catch(err => useMessageStore().addError(ErrorMessageType.FETCH_ERROR, err))
    refresh()
})

watch([food, location], () => {
    if (page.value != 1) {
        page.value = 1 // triggers loading through the page watcher
    } else {
        loadItems()
    }
})
watch(page, () => loadItems())

function refresh() {
    loadItems()
    loadSummary()
}

/**
 * load the current page of inventory entries (server side pagination, same API call as the former page)
 */
function loadItems() {
    const parameters = {page: page.value, pageSize: pageSize.value} as ApiInventoryEntryListRequest
    if (food.value) parameters.foodId = food.value.id!
    if (location.value) parameters.inventoryLocationId = location.value

    loading.value = true
    new ApiApi().apiInventoryEntryList(parameters).then(r => {
        items.value = r.results
        itemCount.value = r.count
    }).catch(err => {
        useMessageStore().addError(ErrorMessageType.FETCH_ERROR, err)
    }).finally(() => {
        loading.value = false
    })
}

/**
 * entries are ordered by expiry date, the first 100 are enough for the count text and the expiring hint
 */
function loadSummary() {
    new ApiApi().apiInventoryEntryList({pageSize: 100}).then(r => {
        summaryEntries.value = r.results
        summaryCount.value = r.count
    }).catch(() => {
    })
}

function daysUntil(e: InventoryEntry): number | null {
    if (!e.expires) return null
    const expires = DateTime.fromJSDate(new Date(e.expires)).startOf('day')
    return Math.round(expires.diff(DateTime.now().startOf('day'), 'days').days)
}

function amountText(e: InventoryEntry) {
    const amount = Number(e.amount ?? 0)
    const unit = e.unit ? pluralString(e.unit, amount) : ''
    return `${amount.toLocaleString(locale.value, {maximumFractionDigits: 2})} ${unit}`.trim()
}

function badge(e: InventoryEntry): { text: string, cls: string } | null {
    const days = daysUntil(e)
    if (days == null) return null
    if (days < 0) return {text: t('rd_ExpiredBadge'), cls: 'rd-chip--red'}
    if (days == 0) return {text: t('rd_ExpiresToday'), cls: 'rd-chip--red'}
    if (days == 1) return {text: t('rd_ExpiresTomorrow'), cls: 'rd-chip--red'}
    if (days <= SOON_DAYS) return {text: t('rd_ExpiresInDays', {n: days}), cls: 'rd-chip--yellow'}
    const date = DateTime.fromJSDate(new Date(e.expires!)).setLocale(locale.value)
    const text = days > 90 ? date.toLocaleString({month: '2-digit', year: 'numeric'}) : date.toLocaleString({day: '2-digit', month: '2-digit'})
    return {text: t('rd_ExpiresUntil', {date: text}), cls: ''}
}

/**
 * toggle the on hand state of the food (shared by all entries of that food)
 */
function setOnhand(e: InventoryEntry, value: boolean) {
    updatingFood.value = e.food.id
    new ApiApi().apiFoodPartialUpdate({id: e.food.id!, patchedFood: {foodOnhand: value}}).then(r => {
        items.value.concat(summaryEntries.value).forEach(i => {
            if (i.food.id == e.food.id) i.food.foodOnhand = r.foodOnhand
        })
    }).catch(err => {
        useMessageStore().addError(ErrorMessageType.UPDATE_ERROR, err)
    }).finally(() => {
        updatingFood.value = undefined
    })
}

function openBooking(mode: string, entry: InventoryEntry | null = null) {
    bookingMode.value = mode
    bookingEntry.value = entry
    bookingDialog.value = true
}
</script>

<style scoped>
.rd-pantry {
    padding: calc(24px + env(safe-area-inset-top)) 16px 112px;
}

.rd-pantry--desktop {
    max-width: 1280px;
    margin: 0 auto;
    padding: 24px 32px 64px;
}

.rd-pantry__head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
}

.rd-pantry__head-btn {
    box-shadow: var(--shadow-sm);
}

.rd-pantry__head-btn--on {
    background: var(--accent-soft);
    color: var(--accent-ink);
}

.rd-pantry__help {
    margin: 4px 0 0;
}

.rd-pantry__filter {
    margin-top: 16px;
    max-width: 480px;
}

.rd-pantry__top {
    display: flex;
    flex-direction: column;
    gap: 20px;
    margin-top: 20px;
}

.rd-pantry--desktop .rd-pantry__top {
    flex-direction: row;
    align-items: center;
}

.rd-pantry__hint {
    display: flex;
    align-items: center;
    gap: 14px;
    background: var(--yellow-soft);
    border-radius: 20px;
    padding: 16px;
    color: var(--ink) !important;
    text-decoration: none !important;
}

.rd-pantry--desktop .rd-pantry__hint {
    flex: 1;
    max-width: 560px;
}

.rd-pantry__hint-icon {
    width: 44px;
    height: 44px;
    border-radius: 14px;
    background: var(--surface);
    color: var(--yellow-ink);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.rd-pantry__hint-text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.rd-pantry__hint-title {
    font-size: 16px;
    font-weight: 700;
}

.rd-pantry__hint-sub {
    font-size: 14px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-pantry__hint-chev {
    color: var(--yellow-ink);
}

.rd-pantry__places {
    overflow-x: auto;
    scrollbar-width: none;
}

.rd-pantry--desktop .rd-pantry__places {
    flex: 1;
}

.rd-pantry__places :deep(.rd-segment) {
    grid-template-columns: repeat(var(--rd-places), minmax(max-content, 1fr)) !important;
}

.rd-pantry__list {
    margin-top: 16px;
    padding: 4px 0;
}

.rd-pantry__row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 8px 12px 16px;
    min-height: 72px;
}

.rd-pantry__row + .rd-pantry__row {
    border-top: 1px solid var(--line);
}

.rd-pantry__text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.rd-pantry__name {
    font-size: 16px;
    font-weight: 700;
}

.rd-pantry__meta {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    font-size: 14px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-pantry__loc {
    display: inline-flex;
    align-items: center;
    gap: 4px;
}

.rd-pantry__code {
    font-variant-numeric: tabular-nums;
}

.rd-pantry__onhand {
    font-size: 12px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-pantry__more {
    width: 44px;
    height: 44px;
    border: 0;
    border-radius: 14px;
    background: transparent;
    color: var(--ink2);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
}

.rd-pantry__more:focus-visible {
    outline: 2px solid var(--accent-ink);
}

.rd-pantry__skeleton {
    display: block;
    height: 40px;
    width: 60%;
    border-radius: 10px;
    background: var(--surface2);
}

.rd-pantry__empty {
    padding: 16px;
    margin: 0;
}

.rd-pantry__fab {
    position: fixed;
    right: 20px;
    bottom: calc(64px + 20px + env(safe-area-inset-bottom));
    height: 56px;
    padding: 0 22px;
    border-radius: 18px;
    border: 0;
    background: var(--accent);
    color: #fff;
    font-size: 16px;
    font-weight: 700;
    display: flex;
    align-items: center;
    gap: 10px;
    cursor: pointer;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .25), var(--shadow);
    z-index: 5;
}

.rd-pantry__fab:focus-visible {
    outline: 2px solid var(--accent-ink);
    outline-offset: 2px;
}
</style>
