<template>
    <article class="rd-step" :class="[`rd-step--${variant}`, {'rd-step--done': done}]">
        <button type="button" class="rd-step__num rd-focus" v-if="variant == 'desktop'" :aria-pressed="done" :aria-label="done ? $t('rd_StepShowAgain') : $t('rd_StepDone')"
                :title="done ? $t('rd_StepShowAgain') : $t('rd_StepDone')" @click="done = !done">
            <rd-icon name="check" :size="20" :stroke-width="3" v-if="done"></rd-icon>
            <span v-else>{{ number }}</span>
        </button>

        <div class="rd-step__body">
            <div class="rd-step__head">
                <button type="button" class="rd-step__num rd-focus" v-if="variant != 'desktop'" :aria-pressed="done" :aria-label="done ? $t('rd_StepShowAgain') : $t('rd_StepDone')"
                        :title="done ? $t('rd_StepShowAgain') : $t('rd_StepDone')" @click="done = !done">
                    <rd-icon name="check" :size="16" :stroke-width="3" v-if="done"></rd-icon>
                    <span v-else>{{ number }}</span>
                </button>
                <h3 class="rd-step__title">{{ title }}</h3>
                <button type="button" class="rd-step__timer rd-focus d-print-none" v-if="step.time && step.time > 0" @click="timerRunning = true; done = false">
                    <rd-icon name="timer" :size="14"></rd-icon>
                    <span v-if="variant == 'desktop'">{{ $t('rd_TimerMinutes', {time: formatMinutes(step.time)}) }}</span>
                    <span v-else>{{ formatMinutes(step.time) }}</span>
                </button>
            </div>

            <template v-if="!done">
                <div class="rd-step__timer-box" v-if="timerRunning">
                    <timer :seconds="(step.time ?? 0) * 60" @stop="timerRunning = false"></timer>
                </div>

                <div class="rd-step__chips" v-if="chips.length > 0 && variant != 'desktop'">
                    <span class="rd-step__chip" v-for="c in chips" :key="c.key"><b v-html="c.amount" v-if="c.amount"></b> {{ c.name }}</span>
                </div>

                <div class="rd-step__text" v-if="step.instructionsMarkdown">
                    <instructions :key="`${step.id}-${step.instructionsMarkdown.length}`" :instructions_html="step.instructionsMarkdown" :ingredient_factor="factor"></instructions>
                </div>

                <div class="rd-step__chips" v-if="chips.length > 0 && variant == 'desktop'">
                    <span class="rd-step__chip" v-for="c in chips" :key="c.key"><b v-html="c.amount" v-if="c.amount"></b> {{ c.name }}</span>
                </div>

                <!-- Unterrezept: alle Schritte eingebettet, Link öffnet es im neuen Tab -->
                <div class="rd-step__sub" v-if="step.stepRecipeData">
                    <div class="rd-step__sub-head">
                        <rd-icon name="book" :size="16"></rd-icon>
                        <span class="rd-step__sub-title">{{ step.stepRecipeData.name }}</span>
                        <router-link :to="{name: 'RecipeViewPage', params: {id: step.stepRecipeData.id}}" target="_blank" class="rd-step__sub-link rd-focus"
                                     :aria-label="$t('rd_OpenInNewTab')" :title="$t('rd_OpenInNewTab')">
                            <rd-icon name="external" :size="16"></rd-icon>
                        </router-link>
                    </div>
                    <rd-step-card v-for="(subStep, i) in subSteps" :key="subStep.id ?? i" :step="subStep" :number="i + 1"
                                  :title="stepTitle(subStep, i, t)" :factor="factor" variant="nested"></rd-step-card>
                </div>

                <!-- Schritt-Datei: Bild oder Download -->
                <template v-if="step.file">
                    <img v-if="step.file.preview" :src="step.file.preview" :alt="step.file.name ?? ''" class="rd-step__file-img">
                    <a v-else :href="step.file.fileDownload" class="rd-link rd-step__file-link">
                        <rd-icon name="download" :size="16"></rd-icon>
                        {{ $t('Download') }}
                    </a>
                </template>
            </template>
        </div>
    </article>
</template>

<script setup lang="ts">
import {computed, PropType, ref} from "vue";
import {useI18n} from "vue-i18n";
import {Step} from "@/openapi";
import RdIcon from "@/components/redesign/RdIcon.vue";
// @ts-ignore Instructions.vue ist eine JS-Komponente ohne Typen
import Instructions from "@/components/display/Instructions.vue";
import Timer from "@/components/display/Timer.vue";
import {amountUnitHtml, foodName, formatMinutes, stepTitle, subRecipeSteps} from "@/components/redesign/recipe/recipe_utils";

/**
 * Schritt-Karte der neuen Rezeptansicht (Nummer, Titel, Timer, Zutaten-Chips, Anleitung mit skalierbaren Zahlen, Unterrezept, Datei)
 */
const props = defineProps({
    step: {type: Object as PropType<Step>, required: true},
    number: {type: Number, required: true},
    title: {type: String, required: true},
    factor: {type: Number, required: true},
    variant: {type: String as PropType<'mobile' | 'desktop' | 'nested'>, default: 'mobile'},
})

const {t} = useI18n()

const done = ref(false)
const timerRunning = ref(false)

const chips = computed(() => {
    if (props.step.showIngredientsTable === false) return []
    return props.step.ingredients.filter(i => !i.isHeader && (i.food || i.note)).map((i, idx) => ({
        key: `${i.id ?? idx}`,
        amount: amountUnitHtml(i, props.factor),
        name: i.food ? foodName(i, props.factor) + (i.note ? `, ${i.note}` : '') : (i.note ?? ''),
    }))
})

const subSteps = computed(() => subRecipeSteps(props.step))
</script>

<style scoped>
.rd-step {
    background: var(--surface);
    box-shadow: var(--shadow-sm);
    display: flex;
    color: var(--ink);
}

.rd-step--mobile, .rd-step--nested {
    flex-direction: column;
}

.rd-step--mobile {
    border-radius: 20px;
    padding: 20px;
    gap: 12px;
}

.rd-step--desktop {
    border-radius: 24px;
    padding: 24px;
    gap: 20px;
}

.rd-step--nested {
    background: transparent;
    box-shadow: none;
    padding: 12px 0 0;
    gap: 12px;
    border-top: 1px solid var(--line);
}

.rd-step__num {
    width: 32px;
    height: 32px;
    border-radius: 16px;
    border: 0;
    background: var(--inverse);
    color: var(--on-inverse);
    font-size: 14px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    cursor: pointer;
    position: relative;
}

/* Touch-Ziel 44 px, sichtbar bleibt der Kreis */
.rd-step__num::after {
    content: '';
    position: absolute;
    inset: -6px;
}

.rd-step--desktop .rd-step__num {
    width: 40px;
    height: 40px;
    border-radius: 20px;
    font-size: 16px;
}

.rd-step--nested .rd-step__num {
    width: 28px;
    height: 28px;
    font-size: 13px;
    background: var(--surface2);
    color: var(--ink);
}

.rd-step--done .rd-step__num {
    background: var(--green-fill);
    color: #fff;
}

.rd-step__body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.rd-step__head {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 32px;
    flex-wrap: wrap;
}

.rd-step--desktop .rd-step__head {
    min-height: 40px;
}

.rd-step__title {
    margin: 0;
    flex: 1;
    font-size: 16px;
    line-height: 22px;
    font-weight: 700;
}

.rd-step--desktop .rd-step__title {
    font-size: 18px;
    line-height: 24px;
}

.rd-step--done .rd-step__title {
    color: var(--ink3);
}

.rd-step__timer {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-height: 32px;
    padding: 0 10px;
    border: 0;
    border-radius: 999px;
    background: var(--blue-soft);
    color: var(--blue-ink);
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    position: relative;
}

.rd-step__timer::after {
    content: '';
    position: absolute;
    inset: -6px 0;
}

.rd-step--desktop .rd-step__timer {
    min-height: 36px;
    padding: 0 14px;
    font-size: 13px;
}

.rd-step__timer-box {
    border-radius: 14px;
    overflow: hidden;
}

.rd-step__chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
}

.rd-step__chip {
    font-size: 13px;
    font-weight: 500;
    background: var(--bg);
    border: 1px solid var(--line);
    padding: 4px 10px;
    border-radius: 10px;
}

.rd-step__chip b {
    font-weight: 700;
}

.rd-step__text {
    font-size: 15px;
    line-height: 24px;
    font-weight: 500;
    color: var(--ink2);
    overflow-wrap: anywhere;
}

.rd-step--desktop .rd-step__text {
    font-size: 16px;
    line-height: 26px;
    max-width: 640px;
}

.rd-step__text :deep(p) {
    margin: 0 0 8px;
    padding: 0;
}

.rd-step__text :deep(> div > :first-child) {
    margin-top: 0;
}

.rd-step__text :deep(> div > :last-child) {
    margin-bottom: 0;
}

.rd-step__text :deep(img) {
    max-width: 100%;
    border-radius: 12px;
}

.rd-step__text :deep(a) {
    color: var(--accent-ink);
}

.rd-step__sub {
    border: 1px solid var(--line);
    border-radius: 16px;
    padding: 12px 16px 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.rd-step__sub-head {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--ink2);
}

.rd-step__sub-title {
    flex: 1;
    font-size: 15px;
    font-weight: 700;
    color: var(--ink);
}

.rd-step__sub-link {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    margin: -10px -12px -10px 0;
    color: var(--ink3) !important;
}

.rd-step__file-img {
    max-width: 100%;
    border-radius: 14px;
    display: block;
}

.rd-step__file-link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
}
</style>
