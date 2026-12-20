<template>
    <section class="rd-row" v-if="loading || recipes.length > 0" :aria-labelledby="headingId" :aria-busy="loading">
        <div class="rd-row__head">
            <h2 class="rd-section-title" :id="headingId">{{ title }}</h2>
            <router-link :to="{name: 'SearchPage', query: searchQuery}" class="rd-link rd-focus rd-row__more" :aria-label="$t('rd_ShowAllFor', {title: title})">
                {{ $t('All') }}
            </router-link>
        </div>

        <div class="rd-row__items" :class="lgAndUp ? 'rd-row__items--grid' : 'rd-scroll-x'">
            <template v-if="loading">
                <div class="rd-row__skeleton" v-for="n in skeletons" :key="n" aria-hidden="true">
                    <span class="rd-row__skeleton-photo"></span>
                    <span class="rd-row__skeleton-line"></span>
                    <span class="rd-row__skeleton-line rd-row__skeleton-line--short"></span>
                </div>
            </template>
            <rd-recipe-tile v-for="r in visibleRecipes" :key="r.id" :recipe="r" :fluid="lgAndUp"></rd-recipe-tile>
        </div>
    </section>
</template>

<script setup lang="ts">
import {computed, onMounted, PropType, ref, useId} from "vue";
import {useDisplay} from "vuetify";
import {useI18n} from "vue-i18n";
import {DateTime} from "luxon";
import {ApiApi, ApiRecipeListRequest, Keyword, RecipeOverview, User} from "@/openapi";
import RdRecipeTile from "@/components/redesign/start/RdRecipeTile.vue";

export type RdRecipeRowMode = 'recent' | 'new' | 'keyword' | 'rating' | 'random' | 'created_by'

/**
 * Rezeptreihe der Startseite. Lade-Logik wie `display/HorizontalRecipeWindow.vue` (gleiche Modi und Such-Parameter),
 * Darstellung mobil horizontal scrollend, auf dem Desktop als Raster.
 */
const props = defineProps({
    mode: {type: String as PropType<RdRecipeRowMode>, required: true},
    skeletons: {type: Number, default: 4},
})

const {t} = useI18n()
const {lgAndUp} = useDisplay()
const headingId = `rd-row-${useId()}`

const loading = ref(true)
const recipes = ref([] as RecipeOverview[])
const keyword = ref(null as Keyword | null)
const createdByUser = ref(null as User | null)
const searchQuery = ref({} as Record<string, any>)

/** Desktop: ein Raster mit sechs Spalten, eine Zeile pro Reihe */
const visibleRecipes = computed(() => lgAndUp.value ? recipes.value.slice(0, 6) : recipes.value)

const title = computed(() => {
    switch (props.mode) {
        case 'recent':
            return t('rd_RecentlyViewed')
        case 'random':
            return t('Random Recipes')
        case 'new':
            return t('New')
        case 'rating':
            return t('rd_RatingAtLeast4')
        case 'keyword':
            return keyword.value?.label ?? t('Keyword')
        case 'created_by':
            return createdByUser.value ? `${t('CreatedBy')} ${createdByUser.value.displayName}` : t('CreatedBy')
    }
    return ''
})

onMounted(() => {
    loadRecipes()
})

function loadRecipes() {
    const api = new ApiApi()
    const params = {pageSize: 16} as ApiRecipeListRequest

    switch (props.mode) {
        case 'recent':
            params.numRecent = 16
            searchQuery.value = {sortOrder: '-lastviewed'}
            break
        case 'random':
            params.random = true
            searchQuery.value = {sortOrder: 'random'}
            break
        case 'new':
            params._new = true
            searchQuery.value = {sortOrder: '-created_at', createdonGte: DateTime.now().minus({days: 14}).toISODate()}
            break
        case 'rating':
            params.ratingGte = 4
            searchQuery.value = {ratingGte: 4}
            break
        case 'keyword':
            api.apiKeywordList({random: 'true', limit: '1'} as any).then((r) => {
                if (r.count > 0) {
                    keyword.value = r.results[0]
                    params.keywords = [keyword.value.id!]
                    searchQuery.value = {keywords: keyword.value.id!}
                    doRequest(params)
                } else {
                    loading.value = false
                }
            }).catch(() => loading.value = false)
            return
        case 'created_by':
            api.apiUserList({}).then((r) => {
                if (r.length > 0) {
                    createdByUser.value = r[Math.floor(Math.random() * r.length)]
                    params.createdby = createdByUser.value.id
                    params.random = true
                    searchQuery.value = {createdby: createdByUser.value.id!}
                    doRequest(params)
                } else {
                    loading.value = false
                }
            }).catch(() => loading.value = false)
            return
    }
    doRequest(params)
}

function doRequest(params: ApiRecipeListRequest) {
    new ApiApi().apiRecipeList(params).then((r) => {
        if (props.mode == 'new') {
            recipes.value = r.results.filter(x => x._new)
        } else if (props.mode == 'recent') {
            recipes.value = r.results.filter(x => x.recent != "0")
        } else {
            recipes.value = r.results
        }
    }).finally(() => {
        loading.value = false
    })
}
</script>

<style scoped>
.rd-row {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.rd-row__head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 16px;
}

.rd-row__more {
    min-height: 44px;
    display: inline-flex;
    align-items: center;
    margin: -12px 0;
}

.rd-row__items {
    gap: 12px;
}

.rd-scroll-x.rd-row__items {
    /* bis an den Bildschirmrand scrollen, Inhalt bleibt bündig mit den Überschriften */
    margin: 0 -24px;
    padding: 0 24px 8px;
    scroll-snap-type: x mandatory;
    scroll-padding: 0 24px;
}

.rd-row__items--grid {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 20px;
}

.rd-row__skeleton {
    flex: 0 0 152px;
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.rd-row__skeleton-photo {
    aspect-ratio: 1 / 1;
    border-radius: 20px;
    background: var(--surface2);
}

.rd-row__skeleton-line {
    height: 12px;
    border-radius: 6px;
    background: var(--surface2);
    width: 80%;
}

.rd-row__skeleton-line--short {
    width: 50%;
}

.rd-row__skeleton > span {
    animation: rd-pulse 1.4s ease-in-out infinite;
}

@keyframes rd-pulse {
    50% {
        opacity: .5;
    }
}
</style>
