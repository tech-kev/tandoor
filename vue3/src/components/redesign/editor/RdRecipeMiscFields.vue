<template>
    <v-defaults-provider :defaults="{VNumberInput: {variant: 'solo-filled', flat: true, rounded: 'lg', density: 'comfortable'}}">
        <div class="rd-misc">
            <p class="rd-misc__help">{{ $t('ScalingHelp') }}</p>
            <div class="rd-misc__grid">
                <v-number-input :label="$t('Diameter')" :min="0" v-model="recipe.diameter" hide-details></v-number-input>
                <v-text-field :label="$t('DiameterUnit')" v-model="recipe.diameterText" hide-details></v-text-field>
            </div>
            <v-checkbox :label="$t('show_ingredient_overview')" v-model="recipe.showIngredientOverview" hide-details></v-checkbox>
            <v-text-field :label="$t('Imported_From')" v-model="recipe.sourceUrl" hide-details clearable></v-text-field>

            <div v-if="recipe.filePath" class="rd-misc__file">
                <span class="rd-misc__label">{{ $t('ExternalRecipe') }}</span>
                <v-text-field readonly :model-value="recipe.filePath" hide-details></v-text-field>
                <button type="button" class="rd-btn rd-btn--outline rd-misc__danger" :disabled="loading">
                    <rd-icon name="trash" :size="18"></rd-icon>
                    {{ $t('delete_title', {type: $t('ExternalRecipe')}) }}
                    <delete-confirm-dialog :object-name="recipe.filePath" :model-name="$t('ExternalRecipe')" @delete="emit('deleteExternalFile')"></delete-confirm-dialog>
                </button>
            </div>
        </div>
    </v-defaults-provider>
</template>

<script setup lang="ts">
import {Recipe} from "@/openapi";
import RdIcon from "@/components/redesign/RdIcon.vue";
import DeleteConfirmDialog from "@/components/dialogs/DeleteConfirmDialog.vue";

/**
 * Reiter „Sonstiges“ des alten Editors: Durchmesser (Skalierung), Zutatenübersicht, Quelle, externe Datei
 */
const recipe = defineModel<Recipe>({required: true})
defineProps({
    loading: {type: Boolean, default: false},
})
const emit = defineEmits(['deleteExternalFile'])
</script>

<style scoped>
.rd-misc {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.rd-misc__help {
    margin: 0;
    font-size: 13px;
    font-weight: 500;
    line-height: 19px;
    color: var(--ink2);
}

.rd-misc__grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
}

.rd-misc__file {
    display: flex;
    flex-direction: column;
    gap: 8px;
    align-items: flex-start;
}

.rd-misc__file > :nth-child(2) {
    width: 100%;
}

.rd-misc__label {
    font-size: 12px;
    font-weight: 700;
    color: var(--ink3);
}

.rd-misc__danger {
    color: var(--red-ink) !important;
}
</style>
