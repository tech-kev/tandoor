<template>
    <div class="rd-root d-flex flex-column ga-2">
        <span class="rd-theme-title">{{ $t('rd_Theme') }}</span>
        <rd-segment v-model="useUserPreferenceStore().themeMode" :items="items" :label="$t('rd_Theme')"></rd-segment>
        <span class="rd-meta" style="font-size: 13px">{{ hint }}</span>
    </div>
</template>

<script setup lang="ts">
import {computed} from "vue";
import {useI18n} from "vue-i18n";
import {usePreferredDark} from "@vueuse/core";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import RdSegment from "@/components/redesign/RdSegment.vue";
import {ThemeMode} from "@/types/settings";

/**
 * Auswahl System / Hell / Dunkel, gespeichert pro Gerät (deviceSettings.theme_mode), wirkt sofort
 */
const {t} = useI18n()
const systemDark = usePreferredDark()

const items = computed(() => [
    {title: t('rd_ThemeSystem'), value: 'system' as ThemeMode},
    {title: t('rd_ThemeLight'), value: 'light' as ThemeMode},
    {title: t('rd_ThemeDark'), value: 'dark' as ThemeMode},
])

const hint = computed(() => {
    switch (useUserPreferenceStore().themeMode) {
        case 'light':
            return t('rd_ThemeLightHint')
        case 'dark':
            return t('rd_ThemeDarkHint')
        default:
            return t('rd_ThemeSystemHint', {current: systemDark.value ? t('rd_ThemeDark').toLowerCase() : t('rd_ThemeLight').toLowerCase()})
    }
})
</script>

<style scoped>
.rd-theme-title {
    font-size: 16px;
    font-weight: 500;
}
</style>
