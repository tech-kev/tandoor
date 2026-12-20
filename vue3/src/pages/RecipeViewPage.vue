<template>
    <!-- redesign: neue Rezeptansicht (RecipeDetail) statt RecipeView, Layout/Abstände regelt die Komponente selbst -->
    <div class="rd-recipe-page">
        <v-defaults-provider :defaults="(useUserPreferenceStore().isPrintMode ? {VCard: {variant: 'flat'}} : {})">

            <!-- redesign: Fehlerzustand statt endlosem Skeleton, wenn das Rezept nicht geladen werden kann -->
            <div class="rd-root rd-recipe-page__error" v-if="loadError" role="alert">
                <div class="rd-card rd-recipe-page__error-card">
                    <rd-icon name="cloud-off" :size="32" class="rd-recipe-page__error-icon"></rd-icon>
                    <h1 class="rd-recipe-page__error-title">{{ $t('rd_RecipeUnavailable') }}</h1>
                    <p class="rd-meta">{{ $t('rd_RecipeUnavailableHint') }}</p>
                    <div class="rd-recipe-page__error-actions">
                        <button type="button" class="rd-btn rd-btn--outline rd-focus" v-if="canGoBack" @click="router.back()">{{ $t('Back') }}</button>
                        <a class="rd-btn rd-btn--primary rd-focus" v-if="!useUserPreferenceStore().isAuthenticated" :href="loginUrl">{{ $t('Login') }}</a>
                        <router-link class="rd-btn rd-btn--primary rd-focus" v-else :to="{name: 'StartPage'}">{{ $t('rd_ToRecipes') }}</router-link>
                    </div>
                </div>
            </div>
            <recipe-detail v-else v-model="recipe" :servings="servings"></recipe-detail>

            <div class="rd-recipe-page__import" v-if="isShared && Object.keys(recipe).length > 0">
                <import-tandoor-dialog></import-tandoor-dialog>
            </div>
        </v-defaults-provider>

    </div>

</template>

<script setup lang="ts">
import {computed, onMounted, ref, watch} from 'vue'
import {ApiApi, ApiRecipeRetrieveRequest, Recipe, ViewLog} from "@/openapi";
import RecipeDetail from "@/components/redesign/recipe/RecipeDetail.vue";
import {useDisplay} from "vuetify";
import {useTitle, useUrlSearchParams} from "@vueuse/core";
import {ErrorMessageType, useMessageStore} from "@/stores/MessageStore";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import ImportTandoorDialog from "@/components/dialogs/ImportTandoorDialog.vue";
import RdIcon from "@/components/redesign/RdIcon.vue";
import {useRouter} from "vue-router";
import {useDjangoUrls} from "@/composables/useDjangoUrls";

const props = defineProps({
    id: {type: String, required: true}
})

const params = useUrlSearchParams('history')
const {mobile} = useDisplay()
const title = useTitle()

const isShared = computed(() => {
    return params.share && typeof params.share == "string"
})

const servings = computed(() => {
    const value = params.servings
    if (!value) return undefined
    const parsed = parseInt(value as string, 10)
    return parsed > 0 ? parsed : undefined
})

const recipe = ref({} as Recipe)
const loadError = ref(false)
const router = useRouter()
const canGoBack = computed(() => !!window.history.state?.back)
const loginUrl = computed(() => useDjangoUrls().getDjangoUrl(`/account/login/?next=${encodeURIComponent(window.location.pathname + window.location.search)}`, false))

watch(() => props.id, () => {
    refreshData(props.id)
})

onMounted(() => {
    refreshData(props.id)
})

function refreshData(recipeId: string) {
    const api = new ApiApi()
    recipe.value = {} as Recipe
    loadError.value = false

    let requestParameters: ApiRecipeRetrieveRequest = {id: props.id}
    if (isShared.value) {
        requestParameters.share = params.share
    }

    api.apiRecipeRetrieve(requestParameters).then(r => {
        recipe.value = r
        title.value = recipe.value.name

        setTimeout(() => {
            if (useUserPreferenceStore().isPrintMode) {
                window.print()
            }
        }, 500)

        if (useUserPreferenceStore().isAuthenticated) {
            api.apiViewLogCreate({viewLog: {recipe: Number(recipeId)} as ViewLog})
        }
    }).catch(err => {
        loadError.value = true
        if (err.response?.status == 403 || err.response?.status == 404) {
            // redesign: 404 is shown as error state on the page instead of a toast
            // TODO maybe redirect to login if fails with 403? or conflict with group/sapce system?
        } else {
            useMessageStore().addError(ErrorMessageType.FETCH_ERROR, err)
        }
    })
}

</script>

<style scoped>
.rd-recipe-page__error {
    padding: calc(48px + env(safe-area-inset-top)) 16px 48px;
    display: flex;
    justify-content: center;
}

.rd-recipe-page__error-card {
    max-width: 480px;
    width: 100%;
    padding: 32px 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    text-align: center;
}

.rd-recipe-page__error-icon {
    color: var(--ink3);
}

.rd-recipe-page__error-title {
    font-size: 20px;
    font-weight: 700;
    margin: 4px 0 0;
}

.rd-recipe-page__error-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
    margin-top: 12px;
}

.rd-recipe-page__import {
    max-width: 1280px;
    margin: 0 auto;
    padding: 8px 16px 24px;
}
</style>