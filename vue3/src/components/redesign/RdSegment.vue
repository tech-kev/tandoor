<template>
    <div role="radiogroup" :aria-label="label" class="rd-segment" :style="{gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`}"
         @keydown="onKeydown">
        <button v-for="(item, i) in items" :key="String(item.value)" ref="buttons" type="button" role="radio"
                :aria-checked="item.value === model" :tabindex="item.value === model ? 0 : -1"
                class="rd-segment__btn" :class="{'rd-segment__btn--on': item.value === model}"
                @click="model = item.value">
            {{ item.title }}
        </button>
    </div>
</template>

<script setup lang="ts" generic="T extends string | number | boolean | null">
import {ref} from "vue";

/**
 * Segment-Umschalter (Radiogroup) im Redesign-Stil, Pfeiltasten wechseln die Auswahl
 */
const model = defineModel<T>({required: true})
const props = defineProps<{
    items: { title: string, value: T }[],
    label: string,
}>()

const buttons = ref<HTMLButtonElement[]>([])

function onKeydown(e: KeyboardEvent) {
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!dir) return
    e.preventDefault()
    const idx = props.items.findIndex(i => i.value === model.value)
    const next = (idx + dir + props.items.length) % props.items.length
    model.value = props.items[next].value
    buttons.value[next]?.focus()
}
</script>

<style scoped>
.rd-segment {
    display: grid;
    gap: 4px;
    background: var(--surface2);
    border-radius: 14px;
    padding: 4px;
}

.rd-segment__btn {
    min-height: 44px;
    border: 0;
    border-radius: 10px;
    font-family: inherit;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    background: transparent;
    color: var(--ink2);
    padding: 0 8px;
}

.rd-segment__btn--on {
    background: var(--surface);
    color: var(--ink);
    box-shadow: var(--shadow-sm);
}

.rd-segment__btn:focus-visible {
    outline: 2px solid var(--accent-ink);
    outline-offset: 1px;
}
</style>
