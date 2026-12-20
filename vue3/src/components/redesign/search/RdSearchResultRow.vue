<template>
    <component :is="selectable ? 'button' : 'router-link'" v-bind="selectable ? {type: 'button', role: 'checkbox', 'aria-checked': selected} : {to: dest}"
               class="rd-result rd-focus" :class="{'rd-result--selected': selected}" @click="onClick">
        <span class="rd-result__tile rd-photo" :style="{background: tint}">
            <img v-if="recipe.image" :src="recipe.image" alt="" loading="lazy">
            <span v-else class="rd-result__initial">{{ initial }}</span>
        </span>
        <span class="rd-result__text">
            <span class="rd-result__name">{{ recipe.name }}</span>
            <span class="rd-result__meta">{{ meta }}</span>
            <span class="rd-result__badges" v-if="showOnHand || recipe._private || recipe.internal === false">
                <span class="rd-result__onhand" v-if="showOnHand"><rd-icon name="check" :size="12" :stroke-width="3"></rd-icon>{{ $t('rd_AllOnHandBadge') }}</span>
                <span class="rd-chip" v-if="recipe._private">{{ $t('Private') }}</span>
                <span class="rd-chip rd-chip--blue" v-if="recipe.internal === false">{{ $t('External') }}</span>
            </span>
        </span>
        <span v-if="selectable" class="rd-result__check" :class="{'rd-result__check--on': selected}" aria-hidden="true">
            <rd-icon name="check" :size="14" :stroke-width="3.5" v-if="selected"></rd-icon>
        </span>
        <rd-icon v-else name="chevron-right" :size="20" class="rd-result__chev"></rd-icon>
    </component>
</template>

<script setup lang="ts">
import {computed, PropType} from "vue";
import {useI18n} from "vue-i18n";
import type {RecipeOverview} from "@/openapi";
import RdIcon from "@/components/redesign/RdIcon.vue";
import {formatDuration, formatRating, photoTint, relativeDate, totalMinutes} from "@/components/redesign/start/recipeFormat";

/**
 * Trefferzeile der Suche (Design `Search.dc.html`): Kachel, Name, Zeit · Bewertung · zuletzt gekocht.
 * Im Auswahlmodus ist die Zeile eine Checkbox statt eines Links.
 */
const props = defineProps({
    recipe: {type: Object as PropType<RecipeOverview>, required: true},
    showOnHand: {type: Boolean, default: false},
    selectable: {type: Boolean, default: false},
    selected: {type: Boolean, default: false},
})

const emit = defineEmits(['toggle', 'open'])

const {t, locale} = useI18n()

const dest = computed(() => ({name: 'RecipeViewPage', params: {id: props.recipe.id}}))
const tint = computed(() => photoTint(props.recipe.id))
const initial = computed(() => props.recipe.name?.charAt(0)?.toUpperCase() ?? '')

const meta = computed(() => {
    const parts = [] as string[]
    const time = formatDuration(totalMinutes(props.recipe))
    if (time) parts.push(time)
    const rating = formatRating(props.recipe.rating, locale.value)
    if (rating) parts.push(`★ ${rating}`)
    const cooked = relativeDate(props.recipe.lastCooked, locale.value)
    // die Rezeptliste der API liefert lastCooked/rating nur teilweise (nur bei passender Sortierung/Filter), „nie“ wäre daher oft falsch
    if (cooked) parts.push(t('rd_CookedAgo', {time: cooked}))
    return parts.join(' · ')
})

function onClick() {
    if (props.selectable) {
        emit('toggle')
    } else {
        emit('open')
    }
}
</script>

<style scoped>
.rd-result {
    display: flex;
    gap: 16px;
    align-items: center;
    width: 100%;
    background: var(--surface);
    border-radius: 20px;
    padding: 12px;
    box-shadow: var(--shadow-sm);
    border: 1px solid transparent;
    color: var(--ink) !important;
    text-decoration: none;
    text-align: left;
    cursor: pointer;
    font: inherit;
}

.rd-result--selected {
    border-color: var(--accent-ink);
    background: var(--accent-soft);
}

.rd-result__tile {
    width: 72px;
    height: 72px;
    border-radius: 16px;
    flex-shrink: 0;
}

.rd-result__initial {
    font-size: 24px;
    font-weight: 700;
    color: #7C4A1E;
}

.rd-result__text {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
}

.rd-result__name {
    font-size: 16px;
    font-weight: 700;
    line-height: 20px;
}

.rd-result__meta {
    font-size: 14px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-result__badges {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
}

.rd-result__onhand {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    font-weight: 700;
    color: var(--green-ink);
}

.rd-result__chev {
    color: var(--ink3);
    flex: none;
}

.rd-result__check {
    width: 24px;
    height: 24px;
    border-radius: 8px;
    border: 2px solid var(--line-strong);
    display: flex;
    align-items: center;
    justify-content: center;
    flex: none;
    margin-right: 4px;
}

.rd-result__check--on {
    background: var(--accent);
    border-color: var(--accent);
    color: #fff;
}
</style>
