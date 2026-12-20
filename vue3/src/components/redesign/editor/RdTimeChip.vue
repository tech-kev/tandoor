<template>
    <button type="button" class="rd-time rd-focus" :class="{'rd-time--empty': !time}" :aria-label="`${$t('Time')}: ${time ? $t('rd_Minutes', {n: time}) : '–'}`">
        <rd-icon name="timer" :size="16"></rd-icon>
        <span class="rd-num">{{ time ? $t('rd_Minutes', {n: time}) : $t('Time') }}</span>
        <v-menu activator="parent" :close-on-content-click="false" location="bottom end">
            <v-card class="rd-root pa-3" min-width="240">
                <v-number-input v-model="time" :label="$t('rd_TimeMinutes')" :min="0" :step="5" control-variant="split" hide-details autofocus
                                density="comfortable"></v-number-input>
            </v-card>
        </v-menu>
    </button>
</template>

<script setup lang="ts">
import RdIcon from "@/components/redesign/RdIcon.vue";

/**
 * Zeit eines Schritts als blauer Chip, Klick öffnet die Eingabe (Minuten, 5er-Schritte)
 */
const time = defineModel<number | undefined>({required: true})
</script>

<style scoped>
.rd-time {
    height: 44px;
    padding: 0 14px;
    border-radius: 12px;
    border: 0;
    background: var(--blue-soft);
    color: var(--blue-ink);
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    flex: none;
    white-space: nowrap;
}
</style>
