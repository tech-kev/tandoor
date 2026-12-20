<template>
    <div class="rd-pager d-print-none">
        <span class="rd-pager__info rd-num" aria-live="polite">{{ info }}</span>
        <div class="rd-pager__controls">
            <label class="rd-pager__size">
                <span class="rd-sr-only">{{ $t('rd_DbPerPage') }}</span>
                <select :value="pageSize" @change="emit('update', {page: 1, itemsPerPage: Number(($event.target as HTMLSelectElement).value)})"
                        class="rd-focus" :aria-label="$t('rd_DbPerPage')">
                    <option v-for="o in options" :key="o" :value="o">{{ $t('rd_DbPerPageOption', {count: o}) }}</option>
                </select>
            </label>
            <button type="button" class="rd-pager__btn rd-focus" :disabled="page <= 1" :aria-label="$t('rd_DbPrevPage')"
                    @click="emit('update', {page: page - 1, itemsPerPage: pageSize})">
                <rd-icon name="chevron-left" :size="20"></rd-icon>
            </button>
            <button type="button" class="rd-pager__btn rd-focus" :disabled="page >= pages" :aria-label="$t('rd_DbNextPage')"
                    @click="emit('update', {page: page + 1, itemsPerPage: pageSize})">
                <rd-icon name="chevron-right" :size="20"></rd-icon>
            </button>
        </div>
    </div>
</template>

<script setup lang="ts">
import {computed} from "vue";
import {useI18n} from "vue-i18n";
import RdIcon from "@/components/redesign/RdIcon.vue";

/** Blättern für die serverseitige Datenbank-Liste (10/25/50 pro Seite wie bisher) */
const props = defineProps({
    page: {type: Number, required: true},
    pageSize: {type: Number, required: true},
    count: {type: Number, required: true},
    shown: {type: Number, required: true},
})

const emit = defineEmits<{ update: [options: { page: number, itemsPerPage: number }] }>()
const {t} = useI18n()

const options = [10, 25, 50]

const pages = computed(() => Math.max(1, Math.ceil(props.count / Math.max(props.pageSize, 1))))
const info = computed(() => t('rd_DbFooter', {shown: props.shown, total: props.count, page: props.page, pages: pages.value}))
</script>

<style scoped>
.rd-pager {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
}

.rd-pager__info {
    font-size: 13px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-pager__controls {
    display: flex;
    align-items: center;
    gap: 8px;
}

.rd-pager__size select {
    height: 40px;
    border-radius: 12px;
    border: 1px solid var(--line-strong);
    background: var(--surface);
    color: var(--ink);
    padding: 0 10px;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
}

.rd-pager__btn {
    width: 44px;
    height: 44px;
    border-radius: 14px;
    border: 1px solid var(--line-strong);
    background: var(--surface);
    color: var(--ink);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
}

.rd-pager__btn:disabled {
    opacity: .4;
    cursor: default;
}
</style>
