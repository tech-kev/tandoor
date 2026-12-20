<template>
    <router-link :to="{name: 'RecipeViewPage', params: {id: recipe.id}}" class="rd-book-row rd-focus">
        <span class="rd-photo rd-book-row__tile" :style="{background: tone.bg, color: tone.ink}">
            <img v-if="recipe.image" :src="recipe.image" alt="" loading="lazy">
            <template v-else>{{ recipe.name.charAt(0).toUpperCase() }}</template>
        </span>
        <span class="rd-book-row__text">
            <span class="rd-book-row__name">{{ recipe.name }}</span>
            <span class="rd-book-row__meta rd-num" v-if="meta">{{ meta }}</span>
        </span>
        <rd-icon name="chevron-right" :size="20" class="rd-book-row__chev"></rd-icon>
    </router-link>
</template>

<script setup lang="ts">
import {computed} from "vue";
import {useI18n} from "vue-i18n";
import {DateTime} from "luxon";
import {RecipeOverview} from "@/openapi";
import RdIcon from "@/components/redesign/RdIcon.vue";
import {coverTone, formatDuration} from "@/components/redesign/books/bookCover";

/**
 * Rezeptzeile im Buch: Bild bzw. Buchstaben-Kachel, Name, Zeit · Bewertung · zuletzt gekocht
 */
const props = defineProps<{ recipe: RecipeOverview }>()
const {locale} = useI18n()

const tone = computed(() => coverTone(props.recipe.id))

const meta = computed(() => {
    const parts = [] as string[]
    const time = formatDuration((props.recipe.workingTime ?? 0) + (props.recipe.waitingTime ?? 0))
    if (time) parts.push(time)
    if (props.recipe.rating) {
        parts.push('★ ' + Number(props.recipe.rating).toLocaleString(locale.value, {maximumFractionDigits: 1}))
    }
    if (props.recipe.lastCooked) {
        const rel = DateTime.fromJSDate(new Date(props.recipe.lastCooked)).setLocale(locale.value).toRelative()
        if (rel) parts.push(rel)
    }
    return parts.join(' · ')
})
</script>

<style scoped>
.rd-book-row {
    display: flex;
    align-items: center;
    gap: 14px;
    background: var(--surface);
    border-radius: 20px;
    padding: 10px 14px 10px 10px;
    box-shadow: var(--shadow-sm);
    color: var(--ink) !important;
    text-decoration: none !important;
    min-width: 0;
}

.rd-book-row__tile {
    width: 64px;
    height: 64px;
    border-radius: 14px;
    flex-shrink: 0;
    font-size: 22px;
    font-weight: 700;
}

.rd-book-row__text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.rd-book-row__name {
    font-size: 16px;
    font-weight: 700;
    line-height: 20px;
}

.rd-book-row__meta {
    font-size: 14px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-book-row__chev {
    color: var(--ink3);
}
</style>
