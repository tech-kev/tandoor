<template>
    <!-- bisherige Kalender-Ansicht (Woche/Monat/Jahr, 1–4 Zeiträume, Drag & Drop, Strg kopiert) im neuen Theme -->
    <div class="rd-calendar">
        <meal-plan-view></meal-plan-view>
    </div>
</template>

<script setup lang="ts">
import MealPlanView from "@/components/display/MealPlanView.vue";
import "./rd-calendar.css";

/**
 * bettet die bestehende MealPlanView (vue-simple-calendar) unverändert ein, Farben über rd-calendar.css
 */
</script>

<style scoped>
.rd-calendar {
    height: calc(100dvh - 220px);
    min-height: 520px;
}

.rd-calendar :deep(.v-row) {
    margin: 0;
    height: 100%;
}

.rd-calendar :deep(.v-col) {
    padding: 0;
}
</style>
