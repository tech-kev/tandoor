<template>
    <component :is="lgAndUp ? VDialog : VBottomSheet" v-model="open" :max-width="lgAndUp ? 560 : undefined" scrollable>
        <div class="rd-root rd-shop-sheet" role="dialog" :aria-label="title">
            <div class="rd-shop-sheet__head">
                <h2 class="rd-section-title">{{ title }}</h2>
                <button type="button" class="rd-shop-sheet__close" :aria-label="$t('Close')" @click="open = false">
                    <rd-icon name="x" :size="20"></rd-icon>
                </button>
            </div>
            <div class="rd-shop-sheet__body">
                <slot></slot>
            </div>
        </div>
    </component>
</template>

<script setup lang="ts">
import {useDisplay} from "vuetify";
import {VBottomSheet} from "vuetify/components/VBottomSheet";
import {VDialog} from "vuetify/components/VDialog";
import RdIcon from "@/components/redesign/RdIcon.vue";

/**
 * Bottom-Sheet (mobil) bzw. Dialog (Desktop) im Redesign-Stil für Einstellungen und Rezepte der Einkaufsliste
 */
defineProps<{ title: string }>()
const open = defineModel<boolean>({default: false})
const {lgAndUp} = useDisplay()
</script>

<style scoped>
.rd-shop-sheet {
    background: var(--surface);
    border-radius: 24px 24px 0 0;
    display: flex;
    flex-direction: column;
    max-height: 85vh;
    overflow: hidden;
}

@media (min-width: 1280px) {
    .rd-shop-sheet {
        border-radius: 24px;
    }
}

.rd-shop-sheet__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 16px 8px 24px;
}

.rd-shop-sheet__close {
    width: 44px;
    height: 44px;
    border-radius: 22px;
    border: 0;
    background: var(--surface2);
    color: var(--ink);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
}

.rd-shop-sheet__body {
    overflow-y: auto;
    padding: 8px 24px 24px;
}
</style>
