<template>
    <div class="rd-root rd-settings" :class="{'rd-settings--desktop': lgAndUp}">
        <!-- desktop: list left, content right -->
        <template v-if="lgAndUp">
            <h1 class="rd-h1-desktop mb-6">{{ $t('Settings') }}</h1>
            <div class="rd-settings__columns">
                <aside class="rd-settings__aside">
                    <settings-nav></settings-nav>
                </aside>
                <section class="rd-card rd-settings__content">
                    <router-view/>
                </section>
            </div>
        </template>

        <!-- mobile: overview list -->
        <template v-else-if="isOverview">
            <header class="rd-settings__head">
                <button type="button" class="rd-settings__back rd-focus" :aria-label="$t('Back')" @click="goBack()">
                    <rd-icon name="chevron-left" :size="22"></rd-icon>
                </button>
                <h1 class="rd-h1">{{ $t('Settings') }}</h1>
            </header>
            <settings-nav class="mt-6"></settings-nav>
        </template>

        <!-- mobile: sub page with back to the overview -->
        <template v-else>
            <header class="rd-settings__head">
                <router-link :to="{name: 'SettingsPage'}" class="rd-settings__back rd-focus" :aria-label="$t('rd_BackToSettings')">
                    <rd-icon name="chevron-left" :size="22"></rd-icon>
                </router-link>
                <h1 class="rd-h1 rd-settings__sub-title">{{ subTitle }}</h1>
            </header>
            <section class="rd-card rd-settings__content mt-6" :class="{'rd-settings__content--no-dup-title': route.name != 'SpaceSettings'}">
                <router-view/>
            </section>
        </template>
    </div>
</template>

<script setup lang="ts">
import {computed, watch} from "vue";
import {useDisplay} from "vuetify";
import {useI18n} from "vue-i18n";
import {useRoute, useRouter} from "vue-router";
import RdIcon from "@/components/redesign/RdIcon.vue";
import SettingsNav from "@/components/redesign/settings/SettingsNav.vue";

/**
 * Einstellungen (Redesign): mobil gruppierte Übersicht unter /settings, Unterseiten mit eigenem Kopf;
 * Desktop Liste links, Inhalt rechts. Die Unterseiten selbst bleiben unverändert (Kind-Routen).
 */
const {lgAndUp} = useDisplay()
const {t} = useI18n()
const route = useRoute()
const router = useRouter()

const isOverview = computed(() => route.name == 'SettingsPage')

const TITLES: Record<string, string> = {
    ProfileSettings: 'Profile',
    AccountSettings: 'Account',
    CosmeticSettings: 'rd_SettingsAppearance',
    ShoppingSettings: 'Shopping_list',
    MealPlanSettings: 'rd_NavMealPlan',
    SearchSettings: 'rd_NavSearch',
    SpaceSettings: 'SpaceSettings',
    OpenDataImportSettings: 'rd_OpenDataImport',
    ExportDataSettings: 'Export',
    ApiSettings: 'rd_ApiTokens',
}

const subTitle = computed(() => t(TITLES[String(route.name)] ?? 'Settings'))

// desktop has no overview page of its own: show the profile like before (former redirect /settings -> /settings/profile)
watch([isOverview, lgAndUp], () => {
    if (isOverview.value && lgAndUp.value) {
        router.replace({name: 'ProfileSettings'})
    }
}, {immediate: true})

function goBack() {
    if (window.history.state?.back) {
        router.back()
    } else {
        router.push({name: 'StartPage'})
    }
}
</script>

<style scoped>
.rd-settings {
    padding: calc(16px + env(safe-area-inset-top)) 16px 48px;
}

.rd-settings--desktop {
    max-width: 1280px;
    margin: 0 auto;
    padding: 24px 32px 64px;
}

.rd-settings__head {
    display: flex;
    align-items: center;
    gap: 16px;
}

.rd-settings__back {
    width: 44px;
    height: 44px;
    border-radius: 22px;
    border: 0;
    background: var(--surface);
    color: var(--ink) !important;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: var(--shadow-sm);
    flex-shrink: 0;
    cursor: pointer;
    text-decoration: none !important;
}

.rd-settings__sub-title {
    min-width: 0;
    overflow-wrap: anywhere;
}

.rd-settings__columns {
    display: grid;
    grid-template-columns: 360px minmax(0, 1fr);
    gap: 32px;
    align-items: start;
}

.rd-settings__aside {
    position: sticky;
    top: 92px;
    max-height: calc(100vh - 108px);
    overflow-y: auto;
    scrollbar-width: thin;
    padding: 2px 4px 2px 2px;
}

.rd-settings__content {
    padding: 16px;
    min-width: 0;
}

/* mobile: the old sub pages start with their own heading + divider, which repeats the page title in the header */
.rd-settings__content--no-dup-title > :deep(p:is(.text-h6, .text-h4):first-child),
.rd-settings__content--no-dup-title > :deep(p:is(.text-h6, .text-h4):first-child + .v-divider),
.rd-settings__content--no-dup-title > :deep(form > p:is(.text-h6, .text-h4):first-child),
.rd-settings__content--no-dup-title > :deep(form > p:is(.text-h6, .text-h4):first-child + .v-divider) {
    display: none;
}

.rd-settings--desktop .rd-settings__content {
    padding: 24px 32px;
}
</style>
