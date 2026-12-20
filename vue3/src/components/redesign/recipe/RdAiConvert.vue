<template>
    <!-- Dateirezept mit KI in ein internes Rezept umwandeln (Logik in RecipeDetail, wie bisher in RecipeView) -->
    <v-card :title="$t('AI')" prepend-icon="$ai" :loading="loading" :disabled="loading || !useUserPreferenceStore().activeSpace.aiEnabled" class="rd-ai">
        <v-card-text>
            {{ $t('ConvertUsingAI') }}
            <v-model-select model="AiProvider" v-model="provider" class="mt-2">
                <template #append>
                    <v-btn @click="emit('convert')" icon="fa-solid fa-person-running" color="success" :aria-label="$t('ConvertUsingAI')"></v-btn>
                </template>
            </v-model-select>
        </v-card-text>
    </v-card>
</template>

<script setup lang="ts">
import {AiProvider} from "@/openapi";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import VModelSelect from "@/components/inputs/VModelSelect.vue";

defineProps({
    loading: {type: Boolean, default: false},
})

const provider = defineModel<AiProvider | undefined>('provider')
const emit = defineEmits<{ convert: [] }>()
</script>

<style scoped>
.rd-ai {
    border-radius: 20px !important;
    box-shadow: var(--shadow-sm) !important;
}
</style>
