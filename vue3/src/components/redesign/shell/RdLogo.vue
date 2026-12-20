<template>
    <router-link :to="{name: 'StartPage'}" class="rd-logo rd-focus" v-if="useUserPreferenceStore().userSettings.navShowLogo !== false"
                 :aria-label="$t('rd_Home')">
        <img v-if="spaceLogo" :src="spaceLogo" alt="" class="rd-logo__space">
        <template v-else>
            <span class="rd-logo__mark"><rd-icon name="flame" :size="20" style="color: #fff"></rd-icon></span>
            <span class="rd-logo__text">Tandoor</span>
        </template>
    </router-link>
</template>

<script setup lang="ts">
import {computed} from "vue";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import RdIcon from "@/components/redesign/RdIcon.vue";

/** Logo im Header: Space-Logo, falls gesetzt, sonst Tandoor-Flamme. Respektiert „Logo anzeigen“. */
const spaceLogo = computed(() => useUserPreferenceStore().activeSpace?.navLogo?.preview)
</script>

<style scoped>
.rd-logo {
    display: flex;
    align-items: center;
    gap: 10px;
    color: var(--ink) !important;
    text-decoration: none !important;
    font-size: 18px;
    font-weight: 700;
    flex: none;
}

.rd-logo:hover {
    opacity: 1 !important;
}

.rd-logo__mark {
    width: 36px;
    height: 36px;
    border-radius: 12px;
    background: var(--accent);
    display: flex;
    align-items: center;
    justify-content: center;
}

.rd-logo__space {
    height: 36px;
    max-width: 160px;
    object-fit: contain;
}
</style>
