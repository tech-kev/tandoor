<template>
    <button type="button" role="switch" class="rd-toggle" :class="{'rd-toggle--on': model}" :aria-checked="model" :aria-label="label"
            :disabled="disabled" @click="model = !model">
        <span class="rd-toggle__knob"></span>
    </button>
</template>

<script setup lang="ts">
/**
 * Schalter im Redesign-Stil (48 × 28, Touch-Fläche 44 px über Padding)
 */
const model = defineModel<boolean>({default: false})
defineProps<{ label: string, disabled?: boolean }>()
</script>

<style scoped>
.rd-toggle {
    position: relative;
    flex-shrink: 0;
    width: 48px;
    height: 28px;
    border-radius: 14px;
    border: 0;
    padding: 0;
    cursor: pointer;
    background: var(--line-strong);
    transition: background-color .15s;
}

/* touch target: 44 px high hit area around the 28 px track */
.rd-toggle::before {
    content: '';
    position: absolute;
    left: -2px;
    right: -2px;
    top: -8px;
    bottom: -8px;
}

/* enlarge the touch target to 44px+ without changing the look */
.rd-toggle::before {
    content: '';
    position: absolute;
    inset: -8px -4px;
}

.rd-toggle--on {
    background: var(--green-fill);
}

.rd-toggle:disabled {
    opacity: .5;
    cursor: default;
}

.rd-toggle__knob {
    position: absolute;
    top: 3px;
    left: 3px;
    width: 22px;
    height: 22px;
    border-radius: 11px;
    background: #fff;
    box-shadow: 0 1px 2px rgba(0, 0, 0, .25);
    transition: left .15s;
}

.rd-toggle--on .rd-toggle__knob {
    left: 23px;
}

.rd-toggle:focus-visible {
    outline: 2px solid var(--accent-ink);
    outline-offset: 2px;
}
</style>
