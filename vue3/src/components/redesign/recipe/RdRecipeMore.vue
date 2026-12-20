<template>
    <section class="rd-more" :aria-labelledby="headingId">
        <h2 class="rd-more__title" :id="headingId">{{ $t('rd_RecipeDetails') }}</h2>
        <div class="rd-more__grid">
            <component :is="item.to ? 'router-link' : 'div'" v-for="item in items" :key="item.key" :to="item.to" class="rd-more__item rd-focus"
                       :class="{'rd-more__item--link': item.isLink}">
                <span class="rd-more__icon"><rd-icon :name="item.icon" :size="18"></rd-icon></span>
                <span class="rd-more__text">
                    <span class="rd-more__label">{{ item.label }}</span>
                    <a v-if="item.href" :href="item.href" target="_blank" rel="noopener" class="rd-more__value rd-more__value--url">{{ item.value }}</a>
                    <span v-else class="rd-more__value">{{ item.value }}</span>
                </span>
            </component>
        </div>

        <!-- Kommentare und Kochprotokoll: bestehende Komponente -->
        <div class="rd-more__activity" v-if="useUserPreferenceStore().userSettings.comments">
            <recipe-activity :recipe="recipe" :servings="servings"></recipe-activity>
        </div>
    </section>
</template>

<script setup lang="ts">
import {computed, PropType} from "vue";
import {useI18n} from "vue-i18n";
import {DateTime} from "luxon";
import {Recipe} from "@/openapi";
import RdIcon from "@/components/redesign/RdIcon.vue";
import RecipeActivity from "@/components/display/RecipeActivity.vue";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";

/**
 * Metadaten (erstellt von/am, aktualisiert, Quelle) und Aktivität unter dem Rezept
 */
const props = defineProps({
    recipe: {type: Object as PropType<Recipe>, required: true},
    servings: {type: Number, required: true},
})

const {t} = useI18n()
const headingId = `rd-more-${Math.random().toString(36).slice(2, 8)}`

const items = computed(() => {
    const auth = useUserPreferenceStore().isAuthenticated
    const r = props.recipe
    const list: { key: string, icon: string, label: string, value: string, isLink: boolean, href?: string, to?: any }[] = []
    const linkTo = (to: any) => auth ? to : undefined

    list.push({
        key: 'by', icon: 'user', label: t('CreatedBy'), value: r.createdBy?.displayName ?? '', isLink: auth,
        to: linkTo({name: 'SearchPage', query: {createdby: r.createdBy?.id}}),
    })
    if (r.createdAt) {
        list.push({
            key: 'created', icon: 'calendar', label: t('Created'), value: DateTime.fromJSDate(r.createdAt).toLocaleString(DateTime.DATETIME_MED), isLink: auth,
            to: linkTo({name: 'SearchPage', query: {createdon: DateTime.fromJSDate(r.createdAt).toISODate()}}),
        })
    }
    if (r.updatedAt) {
        list.push({
            key: 'updated', icon: 'pencil', label: t('Updated'), value: DateTime.fromJSDate(r.updatedAt).toLocaleString(DateTime.DATETIME_MED), isLink: auth,
            to: linkTo({name: 'SearchPage', query: {updatedon: DateTime.fromJSDate(r.updatedAt).toISODate()}}),
        })
    }
    if (r.sourceUrl) {
        list.push({key: 'source', icon: 'link', label: t('Imported_From'), value: r.sourceUrl, href: r.sourceUrl, isLink: false})
    }
    return list
})
</script>

<style scoped>
.rd-more {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-top: 12px;
}

.rd-more__title {
    margin: 0;
    font-size: 18px;
    line-height: 24px;
    font-weight: 700;
}

.rd-more__grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 8px;
}

.rd-more__item {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 56px;
    padding: 10px 14px;
    background: var(--surface);
    border-radius: 16px;
    box-shadow: var(--shadow-sm);
    color: var(--ink) !important;
    text-decoration: none !important;
    min-width: 0;
}

.rd-more__item--link:hover {
    background: var(--surface2);
    opacity: 1;
}

.rd-more__icon {
    width: 36px;
    height: 36px;
    border-radius: 12px;
    background: var(--bg);
    color: var(--ink2);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.rd-more__text {
    display: flex;
    flex-direction: column;
    min-width: 0;
}

.rd-more__label {
    font-size: 12px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-more__value {
    font-size: 14px;
    font-weight: 700;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.rd-more__value--url {
    color: var(--accent-ink) !important;
}

.rd-more__activity :deep(.v-card) {
    margin-top: 12px !important;
    border-radius: 20px;
    box-shadow: var(--shadow-sm);
}
</style>
