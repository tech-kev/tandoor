<template>
    <!-- Druckvariante der Rezeptansicht: flach, Zutaten und Anleitung zweispaltig, Notizen als Text -->
    <article class="rd-print">
        <header class="rd-print__head">
            <div class="rd-print__intro">
                <h1 class="rd-print__title">{{ recipe.name }}</h1>
                <p class="rd-print__desc" v-if="recipe.description">{{ recipe.description }}</p>
                <div class="rd-print__facts">
                    <span v-if="recipe.workingTime"><b>{{ formatMinutes(recipe.workingTime) }}</b> {{ $t('WorkingTime') }}</span>
                    <span v-if="recipe.waitingTime"><b>{{ formatMinutes(recipe.waitingTime) }}</b> {{ $t('WaitingTime') }}</span>
                    <span><b>{{ formatServings(servings, locale) }}</b> {{ recipe.servingsText ? recipe.servingsText : $t('Servings') }}</span>
                    <span v-if="recipe.rating">★ {{ recipe.rating }}</span>
                </div>
                <div class="rd-print__keywords" v-if="recipe.keywords && recipe.keywords.length > 0">
                    {{ recipe.keywords.map(k => k.label ?? k.name).join(' · ') }}
                </div>
                <div class="rd-print__by">
                    {{ $t('created_by') }} {{ recipe.createdBy?.displayName }} ({{ DateTime.fromJSDate(recipe.createdAt).toLocaleString(DateTime.DATE_SHORT) }})
                </div>
            </div>
            <img v-if="recipe.image" :src="recipe.image" :alt="$t('Recipe_Image')" class="rd-print__img">
        </header>

        <div class="rd-print__cols">
            <section class="rd-print__ings" v-if="groups.length > 0">
                <h2 class="rd-print__h2">{{ $t('Ingredients') }}</h2>
                <div v-for="group in groups" :key="group.key" class="rd-print__group">
                    <h3 class="rd-print__h3" v-if="groups.length > 1">{{ group.title }}</h3>
                    <ul class="rd-print__list">
                        <li v-for="row in group.rows" :key="row.key" :class="{'rd-print__list-header': row.isHeader}">
                            <template v-if="row.isHeader">{{ row.ingredient.note }}</template>
                            <template v-else>
                                <span class="rd-print__amount" v-html="amountUnitHtml(row.ingredient, factor)"></span>
                                <span>{{ foodName(row.ingredient, factor) }}</span>
                                <span class="rd-print__note" v-if="row.ingredient.note">{{ row.ingredient.food ? ', ' : '' }}{{ row.ingredient.note }}</span>
                            </template>
                        </li>
                    </ul>
                </div>
            </section>

            <section class="rd-print__steps">
                <h2 class="rd-print__h2">{{ $t('Preparation') }}</h2>
                <div v-for="(step, index) in recipe.steps" :key="step.id ?? index" class="rd-print__step">
                    <h3 class="rd-print__h3">{{ index + 1 }}. {{ stepTitle(step, index, t) }}<span v-if="step.time" class="rd-print__time"> · {{ formatMinutes(step.time) }}</span></h3>
                    <div class="rd-print__text" v-if="step.instructionsMarkdown">
                        <instructions :instructions_html="step.instructionsMarkdown" :ingredient_factor="factor"></instructions>
                    </div>
                    <div v-if="step.stepRecipeData" class="rd-print__sub">
                        <b>{{ step.stepRecipeData.name }}</b>
                        <div v-for="(subStep, si) in subRecipeSteps(step)" :key="subStep.id ?? si" class="rd-print__text">
                            <b>{{ si + 1 }}. {{ stepTitle(subStep, si, t) }}</b>
                            <instructions :instructions_html="subStep.instructionsMarkdown" :ingredient_factor="factor"></instructions>
                        </div>
                    </div>
                    <img v-if="step.file && step.file.preview" :src="step.file.preview" alt="" class="rd-print__step-img">
                </div>
            </section>
        </div>

        <property-view v-model="recipe" :ingredient-factor="factor"></property-view>

        <footer class="rd-print__foot" v-if="recipe.sourceUrl">
            {{ $t('Imported_From') }}: {{ recipe.sourceUrl }}
        </footer>
    </article>
</template>

<script setup lang="ts">
import {computed} from "vue";
import {useI18n} from "vue-i18n";
import {DateTime} from "luxon";
import {Recipe} from "@/openapi";
// @ts-ignore Instructions.vue ist eine JS-Komponente ohne Typen
import Instructions from "@/components/display/Instructions.vue";
import PropertyView from "@/components/display/PropertyView.vue";
import {
    amountUnitHtml,
    buildIngredientGroups,
    foodName,
    formatMinutes,
    formatServings,
    stepTitle,
    subRecipeSteps
} from "@/components/redesign/recipe/recipe_utils";

const recipe = defineModel<Recipe>({required: true})
defineProps({
    servings: {type: Number, required: true},
    factor: {type: Number, required: true},
})

const {t, locale} = useI18n()

const groups = computed(() => buildIngredientGroups(recipe.value, t))
</script>

<style scoped>
.rd-print {
    max-width: 1000px;
    margin: 0 auto;
    padding: 24px 32px;
    color: var(--ink);
    display: flex;
    flex-direction: column;
    gap: 24px;
}

.rd-print__head {
    display: flex;
    gap: 24px;
    align-items: flex-start;
    border-bottom: 1px solid var(--line-strong);
    padding-bottom: 16px;
}

.rd-print__intro {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.rd-print__title {
    margin: 0;
    font-size: 28px;
    line-height: 34px;
    font-weight: 700;
}

.rd-print__desc {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
}

.rd-print__facts {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
    font-size: 14px;
}

.rd-print__keywords, .rd-print__by, .rd-print__foot {
    font-size: 12px;
    color: var(--ink2);
}

.rd-print__img {
    width: 200px;
    height: 150px;
    object-fit: cover;
    border-radius: 12px;
}

.rd-print__cols {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
    gap: 32px;
}

.rd-print__h2 {
    margin: 0 0 8px;
    font-size: 18px;
    font-weight: 700;
}

.rd-print__h3 {
    margin: 12px 0 4px;
    font-size: 14px;
    font-weight: 700;
}

.rd-print__list {
    list-style: none;
    margin: 0 !important;
    padding: 0 !important;
    font-size: 14px;
}

.rd-print__list li {
    padding: 3px 0 !important;
    margin: 0 !important;
    border-bottom: 1px solid var(--line);
    break-inside: avoid;
}

.rd-print__list-header {
    font-weight: 700;
}

.rd-print__amount {
    font-weight: 700;
    margin-right: 6px;
}

.rd-print__note {
    color: var(--ink2);
    font-style: italic;
}

.rd-print__step {
    break-inside: avoid;
}

.rd-print__time {
    font-weight: 500;
    color: var(--ink2);
}

.rd-print__text {
    font-size: 14px;
    line-height: 22px;
}

.rd-print__text :deep(p) {
    margin: 0 0 6px;
    padding: 0;
}

.rd-print__sub {
    border-left: 3px solid var(--line-strong);
    padding-left: 12px;
    margin-top: 8px;
    font-size: 14px;
}

.rd-print__step-img {
    max-width: 60%;
    margin-top: 8px;
    border-radius: 8px;
}

@media print {
    .rd-print {
        padding: 0;
    }
}
</style>
