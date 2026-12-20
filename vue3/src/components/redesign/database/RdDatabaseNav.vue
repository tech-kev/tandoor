<template>
    <!-- mobil: Modell-Chips (waagrecht scrollbar) -->
    <nav v-if="variant == 'chips'" ref="chipsRef" class="rd-dbnav-chips rd-scroll-x d-print-none" :aria-label="$t('rd_DbModels')">
        <router-link :to="{name: 'DatabasePage'}" class="rd-dbnav-chip rd-hit rd-focus" :class="{'rd-dbnav-chip--on': current == null}"
                     :aria-current="current == null ? 'page' : undefined">
            <rd-icon name="grid" :size="16"></rd-icon>
            {{ $t('rd_DbOverview') }}
        </router-link>
        <template v-for="group in groups" :key="group.key">
            <span class="rd-dbnav-chips__sep" aria-hidden="true"></span>
            <template v-for="entry in group.entries" :key="entryKey(entry)">
                <router-link :to="entryTo(entry)" class="rd-dbnav-chip rd-hit rd-focus" :class="{'rd-dbnav-chip--on': isActive(entry)}"
                             :aria-current="isActive(entry) ? 'page' : undefined" :data-active="isActive(entry) ? 'true' : undefined">
                    {{ entryTitle(entry) }}
                </router-link>
            </template>
        </template>
    </nav>

    <!-- Desktop: Seitenleiste, gruppiert -->
    <nav v-else class="rd-dbnav d-print-none" :aria-label="$t('rd_DbModels')">
        <router-link :to="{name: 'DatabasePage'}" class="rd-dbnav__item rd-focus" :class="{'rd-dbnav__item--on': current == null}"
                     :aria-current="current == null ? 'page' : undefined">
            <span>{{ $t('rd_DbOverview') }}</span>
        </router-link>
        <div v-for="group in groups" :key="group.key" class="rd-dbnav__group">
            <span class="rd-dbnav__label">{{ $t(group.titleKey) }}</span>
            <router-link v-for="entry in group.entries" :key="entryKey(entry)" :to="entryTo(entry)" class="rd-dbnav__item rd-focus"
                         :class="{'rd-dbnav__item--on': isActive(entry)}" :aria-current="isActive(entry) ? 'page' : undefined">
                <span class="rd-dbnav__name">{{ entryTitle(entry) }}</span>
                <span v-if="isActive(entry) && count != null" class="rd-dbnav__count rd-num">{{ count }}</span>
                <rd-icon v-else-if="entry.kind == 'link'" name="arrow-right" :size="14" class="rd-dbnav__ext"></rd-icon>
            </router-link>
        </div>
    </nav>
</template>

<script setup lang="ts">
import {computed, nextTick, onMounted, PropType, ref, watch} from "vue";
import {useI18n} from "vue-i18n";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import {getGenericModelFromString} from "@/types/Models";
import RdIcon from "@/components/redesign/RdIcon.vue";
import {DATABASE_GROUPS, DatabaseEntry} from "@/components/redesign/database/databaseModels";

/**
 * Modell-Navigation der Datenbank: mobil als Chips, Desktop als gruppierte Seitenleiste.
 * Enthält alle Modelle und Seiten der bisherigen Übersicht (KI nur, wenn im Space aktiv).
 */
const props = defineProps({
    variant: {type: String as PropType<'chips' | 'sidebar'>, default: 'sidebar'},
    /** Name des aktiven Modells (null = Übersicht) */
    current: {type: String as PropType<string | null>, default: null},
    /** Anzahl Einträge des aktiven Modells */
    count: {type: Number as PropType<number | null>, default: null},
})

const {t} = useI18n()
const chipsRef = ref<HTMLElement | null>(null)

const groups = computed(() => DATABASE_GROUPS.filter(g => !g.aiOnly || useUserPreferenceStore().activeSpace.aiEnabled))

function entryKey(entry: DatabaseEntry) {
    return entry.kind == 'model' ? entry.model : entry.key
}

function entryTo(entry: DatabaseEntry) {
    return entry.kind == 'model' ? {name: 'ModelListPage', params: {model: entry.model}} : entry.to
}

function entryTitle(entry: DatabaseEntry) {
    if (entry.kind == 'link') {
        return t(entry.titleKey)
    }
    const gm = getGenericModelFromString(entry.model as any, t)
    return gm ? t(gm.model.localizationKey) : entry.model
}

function isActive(entry: DatabaseEntry) {
    return entry.kind == 'model' && props.current != null && entry.model.toLowerCase() == props.current.toLowerCase()
}

/** aktiven Chip ins Bild holen */
function scrollActiveChip() {
    nextTick(() => {
        const el = chipsRef.value?.querySelector('[data-active="true"]') as HTMLElement | null
        if (el && chipsRef.value) {
            chipsRef.value.scrollLeft = el.offsetLeft - 24
        }
    })
}

onMounted(scrollActiveChip)
watch(() => props.current, scrollActiveChip)
</script>

<style scoped>
.rd-dbnav-chips {
    gap: 8px;
    align-items: center;
    margin: 0 -24px;
    padding: 0 24px;
}

.rd-dbnav-chip {
    height: 40px;
    padding: 0 14px;
    border-radius: 999px;
    white-space: nowrap;
    font-size: 14px;
    font-weight: 700;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: var(--surface);
    color: var(--ink) !important;
    border: 1px solid var(--line-strong);
    text-decoration: none !important;
}

.rd-dbnav-chip:hover {
    opacity: 1 !important;
}

.rd-dbnav-chip--on {
    background: var(--inverse);
    color: var(--on-inverse) !important;
    border-color: var(--inverse);
}

.rd-dbnav-chips__sep {
    width: 1px;
    height: 24px;
    background: var(--line-strong);
    flex: none;
    margin: 0 4px;
}

.rd-dbnav {
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.rd-dbnav__group {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin-top: 12px;
}

.rd-dbnav__label {
    font-size: 12px;
    font-weight: 700;
    letter-spacing: .08em;
    text-transform: uppercase;
    color: var(--ink3);
    padding: 4px 12px;
}

.rd-dbnav__item {
    min-height: 44px;
    padding: 0 12px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 14px;
    font-weight: 500;
    color: var(--ink2) !important;
    text-decoration: none !important;
}

.rd-dbnav__item:hover {
    background: var(--surface2);
    opacity: 1 !important;
}

.rd-dbnav__item--on, .rd-dbnav__item--on:hover {
    background: var(--accent-soft);
    color: var(--accent-ink) !important;
    font-weight: 700;
}

.rd-dbnav__name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.rd-dbnav__count {
    font-size: 12px;
    font-weight: 700;
    color: var(--ink3);
}

.rd-dbnav__ext {
    color: var(--ink3);
}
</style>
