<template>
    <div class="rd-shop-settings">
        <section class="rd-shop-settings__section">
            <span class="rd-label">{{ $t('GroupBy') }}</span>
            <rd-segment v-model="ds.shopping_selected_grouping" :items="groupingItems" :label="$t('GroupBy')"></rd-segment>
            <v-switch v-if="ds.shopping_selected_grouping == ShoppingGroupingOptions.CATEGORY" color="primary" hide-details density="comfortable"
                      :label="$t('SupermarketCategoriesOnly')" v-model="ds.shopping_show_selected_supermarket_only"></v-switch>
        </section>

        <section class="rd-shop-settings__section">
            <span class="rd-label">{{ $t('Supermarket') }}</span>
            <v-model-select model="Supermarket" v-model="ds.shopping_selected_supermarket" density="comfortable" hide-details clearable
                            :placeholder="$t('rd_ShoppingNoSupermarket')"></v-model-select>
        </section>

        <section class="rd-shop-settings__section">
            <span class="rd-label">{{ $t('rd_ShoppingDisplay') }}</span>
            <v-switch color="primary" hide-details density="comfortable" :label="$t('ShowDelayed')" v-model="ds.shopping_show_delayed_entries"></v-switch>
            <v-switch color="primary" hide-details density="comfortable" :label="$t('ShowRecentlyCompleted')" v-model="ds.shopping_show_checked_entries"></v-switch>
            <v-switch color="primary" hide-details density="comfortable" :label="$t('rd_ShoppingAutocomplete')" v-model="ds.shopping_input_autocomplete"></v-switch>
            <v-switch v-if="useUserPreferenceStore().serverSettings.debug" color="primary" hide-details density="comfortable" :label="$t('rd_ShoppingDebug')"
                      v-model="ds.shopping_show_debug"></v-switch>
        </section>

        <section class="rd-shop-settings__section">
            <span class="rd-label">{{ $t('rd_ShoppingInfoRow') }}</span>
            <v-switch color="primary" hide-details density="comfortable" :label="$t('Recipe')" v-model="ds.shopping_item_info_recipe"></v-switch>
            <v-switch color="primary" hide-details density="comfortable" :label="$t('Meal_Plan')" v-model="ds.shopping_item_info_mealplan"></v-switch>
            <v-switch color="primary" hide-details density="comfortable" :label="$t('CreatedBy')" v-model="ds.shopping_item_info_created_by"></v-switch>
        </section>
    </div>
</template>

<script setup lang="ts">
import {computed} from "vue";
import {useI18n} from "vue-i18n";
import RdSegment from "@/components/redesign/RdSegment.vue";
import VModelSelect from "@/components/inputs/VModelSelect.vue";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import {ShoppingGroupingOptions} from "@/types/Shopping";

/**
 * Einstellungen der Einkaufsliste (ehemals Schieberegler-Menü der ShoppingListView), alle Werte sind Geräte-Einstellungen
 */
const {t} = useI18n()

const ds = computed(() => useUserPreferenceStore().deviceSettings)

const groupingItems = computed(() => Object.values(ShoppingGroupingOptions).map(x => ({title: t(x), value: x as string})))
</script>

<style scoped>
.rd-shop-settings {
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.rd-shop-settings__section {
    display: flex;
    flex-direction: column;
    gap: 8px;
}
</style>
