<template>
    <div class="rd-root rd-db" :class="{'rd-db--desk': lgAndUp}">
        <aside v-if="lgAndUp" class="rd-db__side">
            <h1 class="rd-h1 rd-db__side-title">{{ $t('Database') }}</h1>
            <rd-database-nav variant="sidebar" :current="null"></rd-database-nav>
        </aside>

        <section class="rd-db__main">
            <header class="rd-db__head" v-if="!lgAndUp">
                <div class="rd-db__titles">
                    <span class="rd-db__eyebrow">{{ $t('rd_DbAdmin') }}</span>
                    <h1 class="rd-h1">{{ $t('Database') }}</h1>
                </div>
            </header>
            <h2 v-else class="rd-db__h2">{{ $t('rd_DbOverview') }}</h2>

            <rd-database-nav v-if="!lgAndUp" variant="chips" :current="null"></rd-database-nav>

            <p class="rd-db__help">{{ $t('DatabaseHelp') }}</p>

            <div class="rd-db__groups">
                <section v-for="group in groups" :key="group.key" class="rd-db__group">
                    <h2 class="rd-db__label">{{ $t(group.titleKey) }}</h2>
                    <div class="rd-card rd-db__card">
                        <router-link v-for="(entry, i) in group.entries" :key="entry.title" :to="entry.to" class="rd-db__row rd-focus"
                                     :class="{'rd-db__row--div': i > 0}">
                            <span class="rd-db__icon" aria-hidden="true"><v-icon :icon="entry.icon" size="18"></v-icon></span>
                            <span class="rd-db__text">
                                <span class="rd-db__name">{{ entry.title }}</span>
                                <span class="rd-db__desc">{{ entry.description }}</span>
                            </span>
                            <rd-icon name="chevron-right" :size="18" class="rd-db__chev"></rd-icon>
                        </router-link>
                    </div>
                </section>
            </div>

            <!-- Plugin-Bereiche (bringen ihre eigenen Karten mit) -->
            <section v-if="pluginComponents.length > 0" class="rd-db__plugins">
                <component v-for="p in pluginComponents" :key="p.name" :is="p.databasePageComponent"></component>
            </section>
        </section>
    </div>
</template>

<script setup lang="ts">
import {computed} from "vue";
import {useDisplay} from "vuetify";
import {useI18n} from "vue-i18n";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import {TANDOOR_PLUGINS} from "@/types/Plugins";
import {getGenericModelFromString} from "@/types/Models";
import RdIcon from "@/components/redesign/RdIcon.vue";
import RdDatabaseNav from "@/components/redesign/database/RdDatabaseNav.vue";
import {DATABASE_GROUPS} from "@/components/redesign/database/databaseModels";

/**
 * Datenbank-Übersicht (/database): alle Modelle und Verwaltungsseiten gruppiert wie bisher,
 * mobil mit Modell-Chips, Desktop mit Seitenleiste.
 */
const {lgAndUp} = useDisplay()
const {t} = useI18n()

const pluginComponents = TANDOOR_PLUGINS.filter(p => p.databasePageComponent)

const groups = computed(() => DATABASE_GROUPS.filter(g => !g.aiOnly || useUserPreferenceStore().activeSpace.aiEnabled).map(g => ({
    key: g.key,
    titleKey: g.titleKey,
    entries: g.entries.map(e => {
        if (e.kind == 'link') {
            return {to: e.to, title: t(e.titleKey), description: t(e.descriptionKey), icon: e.icon}
        }
        const gm = getGenericModelFromString(e.model as any, t)
        return {
            to: {name: 'ModelListPage', params: {model: e.model}},
            title: gm ? t(gm.model.localizationKey) : e.model,
            description: (gm && gm.model.localizationKeyDescription) ? t(gm.model.localizationKeyDescription) : '',
            icon: gm ? gm.model.icon : 'fa-solid fa-database',
        }
    })
})))
</script>

<style scoped>
.rd-db {
    padding: 24px 24px 32px;
}

.rd-db--desk {
    max-width: 1280px;
    margin: 0 auto;
    padding: 24px 32px 64px;
    display: grid;
    grid-template-columns: 240px minmax(0, 1fr);
    gap: 32px;
    align-items: start;
}

.rd-db__side-title {
    margin: 0 0 4px 12px;
}

.rd-db__main {
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0;
}

.rd-db__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
}

.rd-db__titles {
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.rd-db__eyebrow {
    font-size: 14px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-db__h2 {
    margin: 6px 0 0;
    font-size: 22px;
    line-height: 28px;
    font-weight: 700;
}

.rd-db__help {
    margin: 0;
    font-size: 14px;
    line-height: 21px;
    font-weight: 500;
    color: var(--ink2);
    max-width: 720px;
}

.rd-db__groups {
    display: flex;
    flex-direction: column;
    gap: 24px;
}

.rd-db--desk .rd-db__groups {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 24px;
    align-items: start;
}

.rd-db__group {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.rd-db__label {
    margin: 0;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: .08em;
    text-transform: uppercase;
    color: var(--ink3);
}

.rd-db__card {
    padding: 4px 0;
}

.rd-db__row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 12px 10px 16px;
    min-height: 64px;
    color: var(--ink) !important;
    text-decoration: none !important;
}

.rd-db__row:hover {
    opacity: 1 !important;
    background: var(--bg);
}

.rd-db__row--div {
    border-top: 1px solid var(--line);
}

.rd-db__icon {
    width: 40px;
    height: 40px;
    border-radius: 12px;
    background: var(--accent-soft);
    color: var(--accent-ink);
    display: flex;
    align-items: center;
    justify-content: center;
    flex: none;
}

.rd-db__text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.rd-db__name {
    font-size: 16px;
    font-weight: 700;
}

.rd-db__desc {
    font-size: 13px;
    line-height: 18px;
    font-weight: 500;
    color: var(--ink2);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
}

.rd-db__chev {
    color: var(--ink3);
}
</style>
