<template>
    <article class="rd-tile" :class="{'rd-tile--fluid': fluid}">
        <div class="rd-tile__media">
            <!-- Foto ist nur ein zusätzlicher Klickbereich, der zugängliche Link ist der Name -->
            <router-link :to="dest" class="rd-tile__photo rd-photo" :style="{background: tint}" tabindex="-1" aria-hidden="true">
                <img v-if="recipe.image" :src="recipe.image" alt="" loading="lazy">
                <span v-else class="rd-tile__initial">{{ initial }}</span>
            </router-link>
            <div class="rd-tile__badges" v-if="recipe._private || recipe.internal === false">
                <span class="rd-tile__badge" v-if="recipe._private">{{ $t('Private') }}</span>
                <span class="rd-tile__badge" v-if="recipe.internal === false">{{ $t('External') }}</span>
            </div>
            <span class="rd-tile__menu d-print-none" v-if="showMenu">
                <recipe-context-menu :recipe="recipe" :servings="servings" size="small"></recipe-context-menu>
            </span>
        </div>
        <router-link :to="dest" class="rd-tile__name rd-focus">{{ recipe.name }}</router-link>
        <span class="rd-tile__meta" v-if="meta">{{ meta }}</span>
        <span class="rd-tile__keywords" v-if="showKeywords && keywords.length > 0">
            <template v-for="(k, i) in keywords" :key="k.id">
                <span v-if="i > 0" aria-hidden="true"> · </span>
                <router-link :to="{name: 'SearchPage', query: {keywords: k.id}}" class="rd-tile__keyword rd-focus">{{ k.label }}</router-link>
            </template>
        </span>
    </article>
</template>

<script setup lang="ts">
import {computed, PropType} from "vue";
import {useI18n} from "vue-i18n";
import type {RecipeOverview} from "@/openapi";
import RecipeContextMenu from "@/components/inputs/RecipeContextMenu.vue";
import {formatDuration, formatRating, photoTint, totalMinutes} from "@/components/redesign/start/recipeFormat";

/**
 * Rezeptkachel im Redesign-Stil (quadratisches Foto, Name, Zeit/Bewertung, Schlagwörter).
 * Feste Breite (152 px) für horizontale Reihen, `fluid` für Raster.
 */
const props = defineProps({
    recipe: {type: Object as PropType<RecipeOverview>, required: true},
    fluid: {type: Boolean, default: false},
    showMenu: {type: Boolean, default: true},
    showKeywords: {type: Boolean, default: true},
    servings: {type: Number, default: undefined},
})

const {locale} = useI18n()

const dest = computed(() => ({
    name: 'RecipeViewPage',
    params: {id: props.recipe.id},
    query: props.servings ? {servings: props.servings} : undefined,
}))

const tint = computed(() => photoTint(props.recipe.id))
const initial = computed(() => props.recipe.name?.charAt(0)?.toUpperCase() ?? '')
const keywords = computed(() => (props.recipe.keywords ?? []).slice(0, 3))

const meta = computed(() => {
    const parts = [] as string[]
    const time = formatDuration(totalMinutes(props.recipe))
    if (time) parts.push(time)
    const rating = formatRating(props.recipe.rating, locale.value)
    if (rating) parts.push(`${rating} ★`)
    return parts.join(' · ')
})
</script>

<style scoped>
.rd-tile {
    flex: 0 0 152px;
    width: 152px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    scroll-snap-align: start;
    min-width: 0;
}

.rd-tile--fluid {
    width: auto;
    flex: 1 1 auto;
}

.rd-tile__media {
    position: relative;
    margin-bottom: 4px;
}

.rd-tile__photo {
    width: 100%;
    aspect-ratio: 1 / 1;
    border-radius: 20px;
    text-decoration: none;
}

.rd-tile__initial {
    font-size: 28px;
    font-weight: 700;
    color: #7C4A1E;
}

.rd-tile__badges {
    position: absolute;
    left: 8px;
    top: 8px;
    display: flex;
    gap: 4px;
    flex-wrap: wrap;
    pointer-events: none;
}

.rd-tile__badge {
    background: rgba(26, 26, 23, .78);
    color: #fff;
    font-size: 12px;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 999px;
}

.rd-tile__menu {
    position: absolute;
    right: 6px;
    top: 6px;
}

.rd-tile__menu :deep(.v-btn.v-btn) {
    background: var(--surface);
    color: var(--ink);
    opacity: .92;
    width: 36px;
    height: 36px;
    box-shadow: var(--shadow-sm);
    position: relative;
}

/* touch target 44 px around the 36 px button */
.rd-tile__menu :deep(.v-btn.v-btn)::after {
    content: '';
    position: absolute;
    inset: -4px;
}

.rd-tile__name {
    font-size: 14px;
    line-height: 18px;
    font-weight: 700;
    color: var(--ink) !important;
    text-decoration: none;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
}

.rd-tile__meta {
    font-size: 12px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-tile__keywords {
    font-size: 12px;
    font-weight: 500;
    color: var(--ink3);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.rd-tile__keyword {
    color: var(--ink2) !important;
    text-decoration: none;
}

.rd-tile__keyword:hover {
    color: var(--accent-ink) !important;
}
</style>
