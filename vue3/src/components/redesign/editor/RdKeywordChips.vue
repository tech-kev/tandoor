<template>
    <div class="rd-kw">
        <button v-for="(k, i) in (keywords ?? [])" :key="k.id ?? k.name" type="button" class="rd-kw__chip rd-hit rd-focus"
                :aria-label="$t('rd_RemoveItem', {name: k.label ?? k.name})" @click="keywords?.splice(i, 1)">
            {{ k.label ?? k.name }}
            <rd-icon name="x" :size="12" :stroke-width="3"></rd-icon>
        </button>
        <button v-if="!adding" type="button" class="rd-kw__add rd-hit rd-focus" @click="adding = true">+ {{ $t('rd_Keyword') }}</button>
        <div v-else class="rd-kw__select">
            <v-model-select model="Keyword" create search-on-load :model-value="null" density="compact" hide-details
                            :label="$t('rd_Keyword')" @update:model-value="addKeyword"></v-model-select>
            <button type="button" class="rd-icon-btn rd-kw__close" :aria-label="$t('Close')" @click="adding = false">
                <rd-icon name="x" :size="18"></rd-icon>
            </button>
        </div>
    </div>
</template>

<script setup lang="ts">
import {ref} from "vue";
import {Keyword} from "@/openapi";
import RdIcon from "@/components/redesign/RdIcon.vue";
import VModelSelect from "@/components/inputs/VModelSelect.vue";

/**
 * Stichwörter als entfernbare Chips plus „+ Stichwort“ (Auswahl, auch neu anlegen über VModelSelect)
 */
const keywords = defineModel<Keyword[] | undefined>({required: true})

const adding = ref(false)

function addKeyword(keyword: Keyword | null) {
    if (keyword && keyword.id != undefined) {
        if (keywords.value == undefined) {
            keywords.value = [keyword]
        } else if (!keywords.value.some(k => k.id == keyword.id)) {
            keywords.value.push(keyword)
        }
    }
    adding.value = false
}
</script>

<style scoped>
.rd-kw {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
}

.rd-kw__chip {
    height: 32px;
    padding: 0 10px 0 12px;
    border-radius: 999px;
    border: 0;
    background: var(--accent-soft);
    color: var(--accent-ink);
    font-size: 13px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
}

.rd-kw__add {
    height: 32px;
    padding: 0 12px;
    border-radius: 999px;
    border: 1px dashed var(--line-strong);
    background: transparent;
    color: var(--ink2);
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
}

.rd-kw__select {
    display: flex;
    align-items: center;
    gap: 4px;
    flex: 1 1 220px;
    min-width: 0;
}

.rd-kw__select > :first-child {
    flex: 1;
    min-width: 0;
}

.rd-kw__close {
    background: transparent;
    color: var(--ink3);
}
</style>
