<template>
    <v-btn icon variant="text" size="small" class="rd-plan-menu" :aria-label="$t('rd_PlanEntryMenu', {name: name})">
        <rd-icon name="more-vertical" :size="20"></rd-icon>
        <v-menu activator="parent" location="bottom end">
            <v-list density="compact">
                <v-list-item prepend-icon="$edit" link>
                    {{ $t('Edit') }}
                    <model-edit-dialog model="MealPlan" :item="entry as any"></model-edit-dialog>
                </v-list-item>
            </v-list>
        </v-menu>
    </v-btn>
</template>

<script setup lang="ts">
import {PropType} from "vue";
import {MealPlan} from "@/openapi";
import ModelEditDialog from "@/components/dialogs/ModelEditDialog.vue";
import RdIcon from "@/components/redesign/RdIcon.vue";

/** Menü je Wochenplan-Eintrag mit „Bearbeiten“ (wie in `display/HorizontalMealPlanWindow.vue`) */
defineProps({
    entry: {type: Object as PropType<MealPlan>, required: true},
    name: {type: String, default: ''},
})
</script>

<style scoped>
/* touch target 44 px (size="small" would be 40 px) */
.rd-plan-menu.v-btn {
    width: 44px;
    height: 44px;
}
</style>
