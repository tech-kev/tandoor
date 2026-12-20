<template>
    <v-app-bar flat :height="lgAndUp ? 68 : 56" class="rd-app-header d-print-none"
               :absolute="!useUserPreferenceStore().userSettings.navSticky"
               :scroll-behavior="useUserPreferenceStore().userSettings.navSticky ? 'elevate' : undefined">
        <div class="rd-root rd-app-header__inner" :class="{'rd-app-header__inner--mobile': !lgAndUp}">
            <rd-logo></rd-logo>

            <!-- desktop: main navigation -->
            <nav class="rd-app-header__nav" v-if="lgAndUp" :aria-label="$t('rd_MainNavigation')">
                <router-link v-for="item in mainNavigation" :key="item.name" :to="{name: item.name}" class="rd-app-header__link rd-focus"
                             :class="{'rd-app-header__link--active': item.active}" :aria-current="item.active ? 'page' : undefined">
                    {{ item.title }}
                </router-link>
            </nav>

            <!-- search (opens the existing global search dialog, Ctrl/⌘+K) -->
            <global-search-dialog>
                <template #activator="{open}">
                    <button type="button" class="rd-app-header__search rd-focus" v-if="lgAndUp" @click="open()">
                        <rd-icon name="search" :size="18" style="color: var(--ink2)"></rd-icon>
                        <span class="rd-app-header__search-text">{{ $t('rd_SearchPlaceholderShort') }}</span>
                        <kbd class="rd-app-header__kbd">{{ isMac ? '⌘K' : 'Ctrl K' }}</kbd>
                    </button>
                    <template v-else>
                        <span class="flex-grow-1"></span>
                        <button type="button" class="rd-icon-btn rd-focus rd-app-header__icon" @click="open()" :aria-label="$t('Search')">
                            <rd-icon name="search"></rd-icon>
                        </button>
                    </template>
                </template>
            </global-search-dialog>

            <button type="button" class="rd-icon-btn rd-focus rd-app-header__icon" :aria-label="$t('rd_CreateMenu')">
                <rd-icon name="plus"></rd-icon>
                <v-menu activator="parent" location="bottom end" :offset="8">
                    <v-list nav density="compact">
                        <v-list-item prepend-icon="$create" :to="{name: 'ModelEditPage', params: {model: 'recipe'}}">{{ $t('Create Recipe') }}</v-list-item>
                        <v-list-item prepend-icon="$import" :to="{name: 'RecipeImportPage', params: {}}">{{ $t('Import Recipe') }}</v-list-item>
                    </v-list>
                </v-menu>
            </button>

            <rd-user-menu :exclude="userMenuExclude"></rd-user-menu>
        </div>
    </v-app-bar>
</template>

<script setup lang="ts">
import {computed} from "vue";
import {useDisplay} from "vuetify";
import {useRoute} from "vue-router";
import {useI18n} from "vue-i18n";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import GlobalSearchDialog from "@/components/inputs/GlobalSearchDialog.vue";
import RdIcon from "@/components/redesign/RdIcon.vue";
import RdLogo from "@/components/redesign/shell/RdLogo.vue";
import RdUserMenu from "@/components/redesign/shell/RdUserMenu.vue";
import {activeMainSection} from "@/components/redesign/shell/navigation";

/**
 * Kopfzeile: Desktop mit Hauptnavigation und Suchfeld, mobil als schlanke Leiste
 * (nur auf Seiten, die noch keinen eigenen Redesign-Kopf haben).
 */
const {lgAndUp} = useDisplay()
const route = useRoute()
const {t} = useI18n()

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

const mainNavigation = computed(() => {
    const section = activeMainSection(route)
    return [
        {name: 'StartPage', title: t('rd_NavRecipes'), active: section == 'recipes'},
        {name: 'MealPlanPage', title: t('rd_NavMealPlan'), active: section == 'mealplan'},
        {name: 'ShoppingListPage', title: t('rd_NavShopping'), active: section == 'shopping'},
        {name: 'BooksPage', title: t('rd_NavBooks'), active: section == 'books'},
    ]
})

/** routes reachable without the user menu: desktop header nav, on mobile the bottom navigation */
const userMenuExclude = computed(() => lgAndUp.value ? ['MealPlanPage', 'ShoppingListPage', 'BooksPage'] : ['SearchPage', 'MealPlanPage', 'ShoppingListPage'])
</script>

<style scoped>
.rd-app-header {
    background: var(--surface) !important;
    color: var(--ink) !important;
    border-bottom: 1px solid var(--line);
}

.rd-app-header :deep(.v-toolbar__content) {
    padding: 0;
}

.rd-app-header__inner {
    width: 100%;
    max-width: 1280px;
    margin: 0 auto;
    padding: 0 32px;
    display: flex;
    align-items: center;
    gap: 24px;
}

.rd-app-header__inner--mobile {
    padding: 0 12px 0 16px;
    gap: 4px;
}

.rd-app-header__nav {
    display: flex;
    gap: 4px;
}

.rd-app-header__link {
    height: 40px;
    padding: 0 14px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    font-size: 14px;
    font-weight: 500;
    color: var(--ink2) !important;
    text-decoration: none !important;
    white-space: nowrap;
}

.rd-app-header__link:hover {
    background: var(--surface2);
    opacity: 1;
}

.rd-app-header__link--active, .rd-app-header__link--active:hover {
    background: var(--accent-soft);
    color: var(--accent-ink) !important;
    font-weight: 700;
}

.rd-app-header__search {
    flex: 1 1 240px;
    height: 44px;
    border-radius: 14px;
    background: var(--bg);
    border: 0;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0 14px;
    cursor: text;
    font-size: 14px;
    font-weight: 500;
    color: var(--ink2);
    min-width: 0;
}

.rd-app-header__search-text {
    flex: 1;
    text-align: left;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.rd-app-header__kbd {
    font-family: inherit;
    font-size: 12px;
    font-weight: 700;
    color: var(--ink2);
    background: var(--surface2);
    border-radius: 6px;
    padding: 2px 6px;
}

.rd-app-header__icon {
    background: transparent;
}

.rd-app-header__icon:hover {
    background: var(--surface2);
}
</style>
