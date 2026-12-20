<template>
    <section class="rd-fold" :class="{'rd-fold--open': open}">
        <button type="button" class="rd-fold__head rd-focus" :aria-expanded="open ? 'true' : 'false'" @click="open = !open">
            <span class="rd-fold__icon"><rd-icon :name="icon" :size="18"></rd-icon></span>
            <span class="rd-fold__title">{{ title }}</span>
            <rd-icon name="chevron-down" :size="20" class="rd-fold__chevron"></rd-icon>
        </button>
        <div v-if="open" class="rd-fold__body">
            <slot></slot>
        </div>
    </section>
</template>

<script setup lang="ts">
import {ref} from "vue";
import RdIcon from "@/components/redesign/RdIcon.vue";

/**
 * einklappbare Karte für selten genutzte Bereiche des Editors (Eigenschaften, Sonstiges)
 */
const props = defineProps({
    title: {type: String, required: true},
    icon: {type: String, default: 'settings'},
    defaultOpen: {type: Boolean, default: false},
})

const open = ref(props.defaultOpen)
</script>

<style scoped>
.rd-fold {
    background: var(--surface);
    border-radius: 20px;
    box-shadow: var(--shadow-sm);
}

.rd-fold__head {
    width: 100%;
    min-height: 56px;
    border: 0;
    background: none;
    color: var(--ink);
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 16px;
    text-align: left;
    cursor: pointer;
    border-radius: 20px;
}

.rd-fold__icon {
    width: 36px;
    height: 36px;
    border-radius: 12px;
    background: var(--surface2);
    color: var(--ink2);
    display: flex;
    align-items: center;
    justify-content: center;
    flex: none;
}

.rd-fold__title {
    flex: 1;
    font-size: 16px;
    font-weight: 700;
}

.rd-fold__chevron {
    color: var(--ink3);
    transition: transform .15s;
}

.rd-fold--open .rd-fold__chevron {
    transform: rotate(180deg);
}

.rd-fold__body {
    padding: 4px 16px 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
}
</style>
