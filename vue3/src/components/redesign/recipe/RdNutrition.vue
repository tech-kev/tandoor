<template>
    <section class="rd-nut" :class="`rd-nut--${variant}`" v-if="tiles.length > 0 || variant == 'mobile'" :aria-label="$t('Nutrition')">
        <template v-if="tiles.length > 0">
            <template v-if="variant == 'mobile'">
                <div class="rd-nut__main">
                    <span class="rd-nut__main-value rd-num">{{ fmt(tiles[0].perServing) }}<span class="rd-nut__unit">{{ tiles[0].unit }}</span></span>
                    <span class="rd-nut__caption">{{ tiles[0].name }} · {{ $t('per_serving') }}</span>
                </div>
                <div class="rd-nut__grid rd-nut__grid--3" v-if="tiles.length > 1">
                    <div class="rd-nut__tile" v-for="tile in tiles.slice(1)" :key="tile.id">
                        <span class="rd-nut__value rd-num">{{ fmt(tile.perServing) }} {{ tile.unit }}</span>
                        <span class="rd-nut__caption">{{ tile.name }}</span>
                    </div>
                </div>
            </template>
            <div class="rd-nut__grid rd-nut__grid--4" v-else>
                <div class="rd-nut__tile" v-for="(tile, i) in tiles" :key="tile.id">
                    <span class="rd-nut__value rd-num">{{ i > 0 ? `${fmt(tile.perServing)} ${tile.unit}` : fmt(tile.perServing) }}</span>
                    <span class="rd-nut__caption" v-if="i == 0">{{ tile.unit }} / {{ $t('Serving') }}</span>
                    <span class="rd-nut__caption" v-else>{{ tile.name }}</span>
                </div>
            </div>
            <div class="rd-nut__foot">
                <span class="rd-nut__caption">{{ source == 'food' ? $t('rd_NutritionFromFoods') : $t('rd_NutritionFromRecipe') }}</span>
                <button type="button" class="rd-link rd-nut__toggle rd-focus d-print-none" :aria-expanded="showDetails" @click="showDetails = !showDetails">
                    {{ showDetails ? $t('rd_HideDetails') : $t('rd_ShowDetails') }}
                    <rd-icon :name="showDetails ? 'chevron-up' : 'chevron-down'" :size="16"></rd-icon>
                </button>
            </div>
            <!-- Details: bestehende Eigenschaften-Tabelle mit Umschalter Lebensmittel/Rezept und Anteils-Dialog -->
            <div class="rd-nut__details" v-if="showDetails">
                <property-view v-model="recipe" :ingredient-factor="factor"></property-view>
            </div>
        </template>

        <div class="rd-nut__empty" v-else>
            <span>{{ $t('rd_NoNutrition') }}</span>
            <router-link class="rd-link" v-if="useUserPreferenceStore().isAuthenticated" :to="{name: 'PropertyEditorPage', query: {recipe: recipe.id}}">
                {{ $t('Property_Editor') }}
            </router-link>
        </div>
    </section>
</template>

<script setup lang="ts">
import {computed, PropType, ref} from "vue";
import {useI18n} from "vue-i18n";
import {Recipe} from "@/openapi";
import RdIcon from "@/components/redesign/RdIcon.vue";
import PropertyView from "@/components/display/PropertyView.vue";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import {propertyTiles} from "@/components/redesign/recipe/recipe_utils";

/**
 * Nährwert-Kacheln (pro Portion) + aufklappbare Eigenschaften-Details (PropertyView)
 */
const props = defineProps({
    factor: {type: Number, required: true},
    variant: {type: String as PropType<'mobile' | 'desktop'>, default: 'mobile'},
})

const recipe = defineModel<Recipe>({required: true})

const {n} = useI18n()

const showDetails = ref(false)

const computedTiles = computed(() => propertyTiles(recipe.value, props.factor))
const tiles = computed(() => computedTiles.value.tiles)
const source = computed(() => computedTiles.value.source)

function fmt(value: number) {
    const v = Number.isFinite(value) ? value : 0
    return n(Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 10) / 10)
}
</script>

<style scoped>
.rd-nut {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.rd-nut__main {
    background: var(--surface);
    border-radius: 20px;
    padding: 20px;
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    box-shadow: var(--shadow-sm);
}

.rd-nut__main-value {
    font-size: 32px;
    line-height: 38px;
    font-weight: 700;
}

.rd-nut__unit {
    margin-left: 4px;
    font-size: 16px;
    color: var(--ink2);
}

.rd-nut__grid {
    display: grid;
    gap: 12px;
}

.rd-nut__grid--3 {
    grid-template-columns: repeat(3, minmax(0, 1fr));
}

.rd-nut__grid--4 {
    grid-template-columns: repeat(4, minmax(0, 1fr));
}

.rd-nut__tile {
    background: var(--surface);
    border-radius: 20px;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
}

.rd-nut--desktop .rd-nut__tile {
    padding: 20px;
}

.rd-nut__value {
    font-size: 20px;
    font-weight: 700;
}

.rd-nut--desktop .rd-nut__value {
    font-size: 24px;
}

.rd-nut__caption {
    font-size: 12px;
    font-weight: 500;
    color: var(--ink2);
    overflow-wrap: break-word;
    hyphens: auto;
}

.rd-nut__foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
}

.rd-nut__toggle {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-height: 44px;
    border: 0;
    background: none;
    cursor: pointer;
    padding: 0;
}

.rd-nut__details :deep(.v-card) {
    margin-top: 0 !important;
    border-radius: 20px;
    box-shadow: var(--shadow-sm);
}

.rd-nut__empty {
    background: var(--surface);
    border-radius: 20px;
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    font-size: 15px;
    font-weight: 500;
    color: var(--ink2);
    box-shadow: var(--shadow-sm);
}
</style>
