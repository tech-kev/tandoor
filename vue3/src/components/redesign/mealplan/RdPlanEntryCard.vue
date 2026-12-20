<template>
    <!-- Rezept-Eintrag: Klick öffnet das Rezept mit den geplanten Portionen, Stift öffnet den Editor -->
    <div v-if="plan.recipe" class="rd-plan-card" :class="[`rd-plan-card--${variant}`, {'rd-plan-card--today': highlight}]">
        <router-link :to="recipeRoute" class="rd-plan-card__main rd-focus" draggable="false">
            <span class="rd-plan-card__photo rd-photo" :style="{background: tint}">
                <img v-if="plan.recipe.image" :src="plan.recipe.image" alt="" loading="lazy" draggable="false">
                <span v-else aria-hidden="true">{{ initial }}</span>
            </span>
            <span class="rd-plan-card__text">
                <span class="rd-plan-card__name">{{ title }}</span>
                <span class="rd-plan-card__meta">
                    <span>
                        <template v-for="(part, i) in metaParts" :key="i"><template v-if="i > 0"> · </template><span class="rd-plan-card__nowrap">{{ part }}</span></template>
                    </span>
                    <span v-if="plan.shopping" class="rd-plan-card__cart" :title="$t('rd_OnShoppingList')">
                        <rd-icon name="cart" :size="variant == 'row' ? 15 : 13"></rd-icon>
                        <span class="rd-sr-only">{{ $t('rd_OnShoppingList') }}</span>
                    </span>
                </span>
            </span>
        </router-link>
        <button type="button" class="rd-plan-card__edit rd-focus d-print-none" :aria-label="$t('rd_EditEntryNamed', {name: title})" :title="$t('rd_EditEntry')"
                @click="emit('edit', plan)">
            <rd-icon name="pencil" :size="variant == 'row' ? 20 : 15"></rd-icon>
        </button>
    </div>

    <!-- Notiz ohne Rezept: ganze Karte öffnet den Editor -->
    <button v-else type="button" class="rd-plan-note rd-focus" :class="`rd-plan-note--${variant}`" @click="emit('edit', plan)"
            :aria-label="$t('rd_EditEntryNamed', {name: title})">
        <span v-if="variant == 'row'" class="rd-plan-note__icon"><rd-icon name="file-text" :size="20"></rd-icon></span>
        <span class="rd-plan-note__text">
            <span class="rd-plan-note__title">{{ title || $t('Note') }}</span>
            <span class="rd-plan-note__body" v-if="plan.note">{{ plan.note }}</span>
        </span>
    </button>
</template>

<script setup lang="ts">
import {computed, PropType} from "vue";
import {useI18n} from "vue-i18n";
import {MealPlan} from "@/openapi";
import RdIcon from "@/components/redesign/RdIcon.vue";
import {formatMinutes, formatServings, photoTint, planTitle, planTotalTime} from "@/components/redesign/mealplan/mealPlanUtils";

/**
 * Karte eines Wochenplan-Eintrags: `row` = mobile Zeile (64-px-Bild), `tile` = Kachel im Desktop-Raster
 */
const props = defineProps({
    plan: {type: Object as PropType<MealPlan>, required: true},
    variant: {type: String as PropType<'row' | 'tile'>, default: 'row'},
    /** heutige Spalte im Desktop-Raster */
    highlight: {type: Boolean, default: false},
})

const emit = defineEmits<{ edit: [plan: MealPlan] }>()

const {t, locale} = useI18n()

const title = computed(() => planTitle(props.plan))
const initial = computed(() => (props.plan.recipe?.name ?? title.value).charAt(0).toUpperCase())
const tint = computed(() => photoTint(props.plan.recipe?.id))

const recipeRoute = computed(() => ({
    name: 'RecipeViewPage',
    params: {id: props.plan.recipe!.id!},
    query: {servings: String(props.plan.servings)},
}))

const metaParts = computed(() => {
    const parts = [] as string[]
    const time = formatMinutes(planTotalTime(props.plan))
    if (time) parts.push(time)
    const servings = formatServings(props.plan.servings, locale.value)
    parts.push(props.variant == 'row' ? t('rd_ServingsCount', {n: servings}, Number(props.plan.servings) == 1 ? 1 : 2)
        : t('rd_ServingsShort', {count: servings}))
    return parts
})
</script>

<style scoped>
.rd-plan-card {
    position: relative;
    display: flex;
    align-items: center;
    background: var(--surface);
    box-shadow: var(--shadow-sm);
    color: var(--ink);
}

.rd-plan-card__main {
    flex: 1;
    min-width: 0;
    display: flex;
    color: inherit !important;
    text-decoration: none !important;
}

.rd-plan-card__photo {
    flex-shrink: 0;
    font-weight: 700;
    color: #7C4A1E;
}

.rd-plan-card__text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.rd-plan-card__name {
    font-weight: 700;
    overflow-wrap: break-word;
    hyphens: auto;
}

.rd-plan-card__meta {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    font-weight: 500;
    color: var(--ink2);
}

.rd-plan-card__nowrap {
    white-space: nowrap;
}

.rd-plan-card__cart {
    display: inline-flex;
    color: var(--accent-ink);
}

.rd-plan-card__edit {
    border: 0;
    background: transparent;
    color: var(--ink3);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
}

.rd-plan-card__edit:hover {
    color: var(--ink);
}

/* mobile Zeile */
.rd-plan-card--row {
    border-radius: 20px;
    padding: 12px 4px 12px 12px;
    gap: 4px;
}

.rd-plan-card--row .rd-plan-card__main {
    align-items: center;
    gap: 16px;
    border-radius: 16px;
}

.rd-plan-card--row .rd-plan-card__photo {
    width: 64px;
    height: 64px;
    border-radius: 16px;
    font-size: 22px;
}

.rd-plan-card--row .rd-plan-card__name {
    font-size: 16px;
    line-height: 20px;
}

.rd-plan-card--row .rd-plan-card__meta {
    font-size: 13px;
}

.rd-plan-card--row .rd-plan-card__edit {
    width: 44px;
    height: 44px;
    border-radius: 14px;
}

/* Desktop-Kachel */
.rd-plan-card--tile {
    flex: 1;
    align-items: stretch;
    border-radius: 16px;
    padding: 10px;
    cursor: grab;
}

.rd-plan-card--tile.rd-plan-card--today {
    outline: 2px solid var(--accent-line);
    outline-offset: 0;
}

.rd-plan-card--tile .rd-plan-card__main {
    flex-direction: column;
    gap: 8px;
    border-radius: 10px;
}

.rd-plan-card--tile .rd-plan-card__photo {
    height: 44px;
    border-radius: 10px;
    font-size: 18px;
}

.rd-plan-card--tile .rd-plan-card__text {
    gap: 8px;
}

.rd-plan-card--tile .rd-plan-card__name {
    font-size: 13px;
    line-height: 17px;
}

.rd-plan-card--tile .rd-plan-card__meta {
    font-size: 12px;
}

.rd-plan-card--tile .rd-plan-card__edit {
    position: absolute;
    top: 14px;
    right: 14px;
    width: 30px;
    height: 30px;
    border-radius: 15px;
    background: var(--surface);
    color: var(--ink2);
    box-shadow: var(--shadow-sm);
    opacity: 0;
    transition: opacity .15s;
}

/* größere Trefferfläche für das kleine Stift-Symbol */
.rd-plan-card--tile .rd-plan-card__edit::after {
    content: "";
    position: absolute;
    inset: -7px;
}

.rd-plan-card--tile:hover .rd-plan-card__edit,
.rd-plan-card--tile:focus-within .rd-plan-card__edit {
    opacity: 1;
}

@media (hover: none) {
    .rd-plan-card--tile .rd-plan-card__edit {
        opacity: 1;
    }
}

/* Notiz */
.rd-plan-note {
    border: 0;
    font-family: inherit;
    text-align: left;
    cursor: pointer;
    background: var(--yellow-soft);
    color: var(--ink);
    display: flex;
    align-items: center;
}

.rd-plan-note__text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.rd-plan-note__title {
    font-weight: 700;
    overflow-wrap: break-word;
    hyphens: auto;
}

.rd-plan-note__body {
    font-weight: 500;
    color: var(--ink2);
    overflow-wrap: break-word;
    hyphens: auto;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
}

.rd-plan-note--row {
    border-radius: 20px;
    padding: 16px;
    gap: 16px;
    min-height: 72px;
}

.rd-plan-note--row .rd-plan-note__title {
    font-size: 16px;
}

.rd-plan-note--row .rd-plan-note__body {
    font-size: 13px;
}

.rd-plan-note__icon {
    width: 40px;
    height: 40px;
    border-radius: 12px;
    background: var(--surface);
    color: var(--yellow-ink);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.rd-plan-note--tile {
    flex: 1;
    align-items: flex-start;
    border-radius: 16px;
    padding: 12px;
    cursor: grab;
}

.rd-plan-note--tile .rd-plan-note__text {
    gap: 4px;
}

.rd-plan-note--tile .rd-plan-note__title {
    font-size: 13px;
    color: var(--yellow-ink);
}

.rd-plan-note--tile .rd-plan-note__body {
    font-size: 12px;
}
</style>
