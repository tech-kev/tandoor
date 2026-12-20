<template>
    <nav class="rd-settings-nav" :aria-label="$t('rd_SettingsNav')">
        <!-- profile -->
        <router-link :to="{name: 'ProfileSettings'}" class="rd-card rd-settings-nav__profile rd-focus" active-class="rd-settings-nav--active">
            <span class="rd-settings-nav__avatar">{{ initial }}</span>
            <span class="rd-settings-nav__profile-text">
                <span class="rd-settings-nav__profile-name">{{ user?.displayName }}</span>
                <span class="rd-meta">{{ profileSub }}</span>
            </span>
            <rd-icon name="chevron-right" :size="20" class="rd-settings-nav__chev"></rd-icon>
        </router-link>

        <!-- appearance with theme segment -->
        <div class="rd-settings-nav__group">
            <span class="rd-label rd-settings-nav__title">{{ $t('rd_SettingsAppearance') }}</span>
            <div class="rd-card rd-settings-nav__card">
                <theme-mode-segment class="rd-settings-nav__theme"></theme-mode-segment>
                <router-link :to="{name: 'CosmeticSettings'}" class="rd-settings-nav__row rd-settings-nav__row--sep rd-focus" active-class="rd-settings-nav--active">
                    <span class="rd-settings-nav__row-text"><span class="rd-settings-nav__row-label">{{ $t('rd_SettingsAppearanceRow') }}</span></span>
                    <rd-icon name="chevron-right" :size="18" class="rd-settings-nav__chev"></rd-icon>
                </router-link>
            </div>
        </div>

        <div class="rd-settings-nav__group" v-for="group in groups" :key="group.title">
            <span class="rd-label rd-settings-nav__title">{{ group.title }}</span>
            <div class="rd-card rd-settings-nav__card">
                <template v-for="(row, i) in group.rows" :key="row.label">
                    <a v-if="row.href" :href="row.href" target="_blank" rel="noopener" class="rd-settings-nav__row rd-focus"
                       :class="{'rd-settings-nav__row--sep': i > 0}">
                        <span class="rd-settings-nav__row-text">
                            <span class="rd-settings-nav__row-label">{{ row.label }}</span>
                            <span v-if="row.sub" class="rd-settings-nav__row-sub">{{ row.sub }}</span>
                        </span>
                        <rd-icon name="external" :size="18" class="rd-settings-nav__chev"></rd-icon>
                    </a>
                    <router-link v-else :to="row.to!" class="rd-settings-nav__row rd-focus" :class="{'rd-settings-nav__row--sep': i > 0}"
                                 active-class="rd-settings-nav--active">
                        <span class="rd-settings-nav__row-text">
                            <span class="rd-settings-nav__row-label">{{ row.label }}</span>
                            <span v-if="row.sub" class="rd-settings-nav__row-sub">{{ row.sub }}</span>
                        </span>
                        <span v-if="row.value" class="rd-settings-nav__row-value">{{ row.value }}</span>
                        <rd-icon name="chevron-right" :size="18" class="rd-settings-nav__chev"></rd-icon>
                    </router-link>
                </template>
            </div>
        </div>

        <!-- plugin entries (components provided by plugins, usually list items) -->
        <div class="rd-settings-nav__group" v-if="pluginComponents.length > 0">
            <span class="rd-label rd-settings-nav__title">{{ $t('rd_Plugins') }}</span>
            <div class="rd-card rd-settings-nav__card">
                <v-list class="bg-transparent py-1">
                    <component v-for="(c, i) in pluginComponents" :key="i" :is="c"></component>
                </v-list>
            </div>
        </div>

        <div class="rd-settings-nav__group">
            <span class="rd-label rd-settings-nav__title">{{ $t('Account') }}</span>
            <div class="rd-card rd-settings-nav__card">
                <router-link :to="{name: 'AccountSettings'}" class="rd-settings-nav__row rd-focus" active-class="rd-settings-nav--active">
                    <span class="rd-settings-nav__row-text">
                        <span class="rd-settings-nav__row-label">{{ $t('Account') }}</span>
                        <span class="rd-settings-nav__row-sub">{{ $t('rd_AccountSub') }}</span>
                    </span>
                    <span class="rd-settings-nav__row-value">{{ user?.username }}</span>
                    <rd-icon name="chevron-right" :size="18" class="rd-settings-nav__chev"></rd-icon>
                </router-link>
                <button type="button" class="rd-settings-nav__row rd-settings-nav__row--sep rd-settings-nav__logout rd-focus" @click="logout()">
                    <span class="rd-settings-nav__row-text"><span class="rd-settings-nav__row-label">{{ $t('rd_Logout') }}</span></span>
                    <rd-icon name="logout" :size="18"></rd-icon>
                </button>
            </div>
        </div>

        <p class="rd-settings-nav__footer">Tandoor {{ useUserPreferenceStore().serverSettings.version }}</p>
    </nav>
</template>

<script setup lang="ts">
import {computed} from "vue";
import {useI18n} from "vue-i18n";
import {RouteLocationRaw, useRouter} from "vue-router";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import {useDjangoUrls} from "@/composables/useDjangoUrls";
import {TANDOOR_PLUGINS} from "@/types/Plugins";
import {AuthenticationCurrentSessionApi} from "@/authapi";
import RdIcon from "@/components/redesign/RdIcon.vue";
import ThemeModeSegment from "@/components/redesign/ThemeModeSegment.vue";

/**
 * gruppierte Liste aller Einstellungs-Bereiche (mobil Übersicht, Desktop linke Spalte)
 */
type SettingsRow = { label: string, sub?: string, value?: string, to?: RouteLocationRaw, href?: string }

const {t} = useI18n()
const router = useRouter()
const {getDjangoUrl} = useDjangoUrls()

const user = computed(() => useUserPreferenceStore().userSettings.user)
const initial = computed(() => user.value?.displayName?.charAt(0)?.toUpperCase() ?? '?')

const profileSub = computed(() => {
    const parts = [t('rd_SpaceName', {name: useUserPreferenceStore().activeSpace?.name ?? ''})]
    const userSpace = useUserPreferenceStore().activeUserSpace
    if (userSpace?.groups?.some(g => g.name == 'admin')) {
        parts.push(t('Admin'))
    } else if (userSpace?.household) {
        parts.push(userSpace.household.name)
    }
    return parts.join(' · ')
})

const groups = computed(() => [
    {
        title: t('rd_SettingsCooking'), rows: [
            {label: t('Shopping_list'), sub: t('rd_SettingsShoppingSub'), to: {name: 'ShoppingSettings'}},
            {label: t('rd_NavMealPlan'), sub: t('rd_SettingsMealPlanSub'), to: {name: 'MealPlanSettings'}},
            {label: t('rd_NavSearch'), sub: t('rd_SettingsSearchSub'), to: {name: 'SearchSettings'}},
        ] as SettingsRow[]
    },
    {
        title: t('rd_SettingsSpace'), rows: [
            {label: t('SpaceSettings'), to: {name: 'SpaceSettings'}},
            {label: t('rd_Members'), to: {name: 'ModelListPage', params: {model: 'UserSpace'}}},
            {label: t('Invites'), to: {name: 'ModelListPage', params: {model: 'InviteLink'}}},
        ] as SettingsRow[]
    },
    {
        title: t('rd_SettingsData'), rows: [
            {label: t('rd_ImportRecipes'), to: {name: 'RecipeImportPage'}},
            {label: t('Export'), to: {name: 'ExportDataSettings'}},
            {label: t('rd_OpenDataImport'), to: {name: 'OpenDataImportSettings'}},
            {label: t('rd_ApiTokens'), to: {name: 'ApiSettings'}},
            {label: t('System'), sub: t('rd_SystemSub'), href: getDjangoUrl('system')},
        ] as SettingsRow[]
    },
])

const pluginComponents = computed(() => TANDOOR_PLUGINS.filter(p => p.settingsComponent).map(p => p.settingsComponent!))

function logout() {
    new AuthenticationCurrentSessionApi().allauthClientV1AuthSessionDelete({client: "browser"}).catch(() => {
    }).finally(() => {
        useUserPreferenceStore().isAuthenticated = false
        router.push({name: 'LoginPage'})
    })
}
</script>

<style scoped>
.rd-settings-nav {
    display: flex;
    flex-direction: column;
    gap: 24px;
}

.rd-settings-nav__profile {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 16px;
    color: var(--ink) !important;
    text-decoration: none !important;
}

.rd-settings-nav__avatar {
    width: 56px;
    height: 56px;
    border-radius: 28px;
    background: var(--inverse);
    color: var(--on-inverse);
    font-size: 22px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.rd-settings-nav__profile-text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.rd-settings-nav__profile-name {
    font-size: 18px;
    font-weight: 700;
}

.rd-settings-nav__group {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.rd-settings-nav__title {
    padding: 0 8px;
}

.rd-settings-nav__card {
    overflow: hidden;
}

.rd-settings-nav__theme {
    padding: 16px 16px 12px;
}

.rd-settings-nav__row {
    width: 100%;
    min-height: 56px;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 16px;
    border: 0;
    background: transparent;
    color: var(--ink) !important;
    text-decoration: none !important;
    text-align: left;
    cursor: pointer;
}

.rd-settings-nav__row--sep {
    border-top: 1px solid var(--line);
}

.rd-settings-nav__row:hover {
    background: var(--surface2);
}

.rd-settings-nav__row-text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.rd-settings-nav__row-label {
    font-size: 16px;
    font-weight: 500;
}

.rd-settings-nav__row-sub {
    font-size: 14px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-settings-nav__row-value {
    font-size: 14px;
    font-weight: 500;
    color: var(--ink2);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 40%;
}

.rd-settings-nav__chev {
    color: var(--ink3);
}

.rd-settings-nav__logout {
    color: var(--red-ink) !important;
}

.rd-settings-nav--active {
    background: var(--accent-soft) !important;
}

.rd-settings-nav--active .rd-settings-nav__row-label, .rd-settings-nav--active .rd-settings-nav__profile-name {
    color: var(--accent-ink);
    font-weight: 700;
}

.rd-settings-nav__footer {
    margin: 0;
    text-align: center;
    font-size: 12px;
    font-weight: 500;
    color: var(--ink3);
}
</style>
