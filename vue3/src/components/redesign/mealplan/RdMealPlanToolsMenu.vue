<template>
    <button type="button" class="rd-plan-tools__btn rd-focus d-print-none" :class="{'rd-plan-tools__btn--round': round}" :aria-label="$t('More')"
            :title="$t('More')">
        <rd-icon name="more-vertical"></rd-icon>
        <!-- close-on-content-click aus: der iCal-Dialog hängt im Menü und darf beim Öffnen nicht mit ausgehängt werden -->
        <v-menu v-model="menu" activator="parent" location="bottom end" :offset="8" :close-on-content-click="false">
            <v-list density="compact" nav class="rd-plan-tools__list">
                <template v-if="showViewToggle">
                    <v-list-item :prepend-icon="viewMode == 'week' ? 'fa-regular fa-calendar' : 'fa-solid fa-table-columns'"
                                 @click="viewMode = (viewMode == 'week' ? 'calendar' : 'week'); menu = false">
                        {{ viewMode == 'week' ? $t('rd_ShowCalendar') : $t('rd_ShowWeek') }}
                    </v-list-item>
                    <v-divider class="my-1"></v-divider>
                </template>
                <v-list-item prepend-icon="fa-solid fa-calendar-plus" @click="autoPlanDialog = true; menu = false">
                    {{ $t('Auto_Planner') }}
                </v-list-item>
                <meal-plan-ical-dialog></meal-plan-ical-dialog>
                <v-list-item prepend-icon="$settings" @click="settingsDialog = true; menu = false">
                    {{ $t('rd_PlanDeviceSettings') }}
                </v-list-item>
            </v-list>
        </v-menu>
    </button>

    <auto-plan-dialog v-model="autoPlanDialog" activator=""></auto-plan-dialog>

    <v-dialog v-model="settingsDialog" max-width="600">
        <v-card>
            <v-closable-card-title v-model="settingsDialog" :title="$t('rd_PlanDeviceSettings')" icon="fa-solid fa-sliders"></v-closable-card-title>
            <v-card-text>
                <p class="mb-4 text-medium-emphasis">{{ $t('rd_PlanDeviceSettingsHint') }}</p>
                <meal-plan-device-settings></meal-plan-device-settings>
            </v-card-text>
        </v-card>
    </v-dialog>
</template>

<script setup lang="ts">
import {ref} from "vue";
import RdIcon from "@/components/redesign/RdIcon.vue";
import AutoPlanDialog from "@/components/dialogs/AutoPlanDialog.vue";
import MealPlanIcalDialog from "@/components/dialogs/MealPlanIcalDialog.vue";
import MealPlanDeviceSettings from "@/components/settings/MealPlanDeviceSettings.vue";
import VClosableCardTitle from "@/components/dialogs/VClosableCardTitle.vue";

/**
 * „Mehr“-Menü des Wochenplans: Auto-Planer, Kalender-Abo (iCal), Geräte-Einstellungen und mobil der Ansichtswechsel
 */
withDefaults(defineProps<{
    showViewToggle?: boolean,
    /** runder Button (mobiler Kopf) statt eckig (Desktop) */
    round?: boolean,
}>(), {
    showViewToggle: false,
    round: false,
})

const viewMode = defineModel<'week' | 'calendar'>('viewMode', {default: 'week'})

const menu = ref(false)
const autoPlanDialog = ref(false)
const settingsDialog = ref(false)
</script>

<style scoped>
.rd-plan-tools__btn {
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
    flex: none;
}

.rd-plan-tools__btn--round {
    border-radius: 22px;
}

.rd-plan-tools__list {
    min-width: 240px;
}
</style>
