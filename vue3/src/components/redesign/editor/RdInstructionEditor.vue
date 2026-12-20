<template>
    <div class="rd-instr">
        <div class="rd-instr__toolbar" role="toolbar" :aria-label="$t('Instructions')">
            <button type="button" class="rd-instr__tool rd-hit rd-focus" :aria-label="$t('rd_Bold')" :title="$t('rd_Bold')" @click="wrapSelection('**')">
                <span class="rd-instr__b">B</span>
            </button>
            <button type="button" class="rd-instr__tool rd-hit rd-focus" :aria-label="$t('rd_Italic')" :title="$t('rd_Italic')" @click="wrapSelection('*')">
                <span class="rd-instr__i">I</span>
            </button>
            <button type="button" class="rd-instr__tool rd-hit rd-focus" :aria-label="$t('rd_List')" :title="$t('rd_List')" @click="prefixLines('- ')">
                <rd-icon name="list" :size="16"></rd-icon>
            </button>
            <button type="button" class="rd-instr__tool rd-hit rd-instr__tool--text rd-focus" :aria-label="$t('rd_InsertIngredientAmount')"
                    :title="$t('rd_InsertIngredientAmount')" :disabled="templates.length == 0">
                {{ $t('rd_AmountTemplate') }}
                <v-menu activator="parent">
                    <v-list density="compact">
                        <v-list-subheader>{{ $t('Ingredients') }}</v-list-subheader>
                        <v-list-item v-for="tpl in templates" :key="tpl.template" @click="insertText(tpl.template + ' ')">
                            <ingredient-string :ingredient="tpl.ingredient"></ingredient-string>
                        </v-list-item>
                    </v-list>
                </v-menu>
            </button>
            <button type="button" class="rd-instr__tool rd-hit rd-focus" :aria-label="$t('ScalableNumber')" :title="$t('ScalableNumber')"
                    @click="insertText('{{ scale(100) }} ')">
                <rd-icon name="calculator" :size="16"></rd-icon>
            </button>
            <span class="rd-instr__spacer"></span>
            <button type="button" class="rd-instr__tool rd-hit rd-focus" :aria-label="$t('rd_OpenFullEditor')" :title="$t('rd_OpenFullEditor')"
                    @click="dialog = true">
                <rd-icon name="maximize" :size="16"></rd-icon>
            </button>
        </div>
        <textarea ref="textarea" v-model="instruction" class="rd-instr__input" :rows="rows" :aria-label="$t('Instructions')"
                  :placeholder="$t('rd_InstructionsPlaceholder')"></textarea>
    </div>

    <v-dialog v-model="dialog" :max-width="mobile ? '100vw' : '75vw'" :fullscreen="mobile">
        <v-card>
            <v-closable-card-title :title="$t('Instructions')" v-model="dialog"></v-closable-card-title>
            <step-markdown-editor class="h-100" v-model="step"></step-markdown-editor>
            <v-card-actions>
                <v-btn @click="dialog = false">{{ $t('Close') }}</v-btn>
            </v-card-actions>
        </v-card>
    </v-dialog>
</template>

<script setup lang="ts">
import {computed, nextTick, ref, useTemplateRef} from "vue";
import {useDisplay} from "vuetify";
import {Ingredient, Step} from "@/openapi";
import RdIcon from "@/components/redesign/RdIcon.vue";
import IngredientString from "@/components/display/IngredientString.vue";
import StepMarkdownEditor from "@/components/inputs/StepMarkdownEditor.vue";
import VClosableCardTitle from "@/components/dialogs/VClosableCardTitle.vue";

/**
 * Anleitung eines Schritts: schlankes Markdown-Feld mit Werkzeugleiste (fett, kursiv, Liste,
 * Zutaten-Vorlagen, skalierbare Zahl). Der volle Markdown-Editor (StepMarkdownEditor, mavon mit Überschrift,
 * Zitat, Link, Rückgängig, Vorschau) öffnet sich über den Vollbild-Knopf.
 */
const step = defineModel<Step>({required: true})

const {mobile} = useDisplay()
const dialog = ref(false)
const textarea = useTemplateRef<HTMLTextAreaElement>('textarea')

const instruction = computed({
    get: () => step.value.instruction ?? '',
    set: (value: string) => {
        step.value.instruction = value
    }
})

const rows = computed(() => Math.min(16, Math.max(3, instruction.value.split('\n').length + 1)))

/** same templates as StepMarkdownEditor: {{ ingredients[i] }}{# name #} */
const templates = computed(() => {
    const list: { ingredient: Ingredient, template: string }[] = []
    step.value.ingredients.forEach((ingredient, index) => {
        if (!ingredient.isHeader && ingredient.food != null) {
            list.push({ingredient: ingredient, template: `{{ ingredients[${index}] }}{# ${ingredient.food.name} #}`})
        }
    })
    return list
})

function setText(value: string, selectionStart: number, selectionEnd: number) {
    instruction.value = value
    nextTick(() => {
        if (textarea.value) {
            textarea.value.focus()
            textarea.value.selectionStart = selectionStart
            textarea.value.selectionEnd = selectionEnd
        }
    })
}

function insertText(text: string) {
    const el = textarea.value
    const value = instruction.value
    const pos = el ? el.selectionStart : value.length
    setText(value.slice(0, pos) + text + value.slice(pos), pos + text.length, pos + text.length)
}

function wrapSelection(marker: string) {
    const el = textarea.value
    const value = instruction.value
    const start = el ? el.selectionStart : value.length
    const end = el ? el.selectionEnd : value.length
    const selected = value.slice(start, end)
    setText(value.slice(0, start) + marker + selected + marker + value.slice(end), start + marker.length, end + marker.length)
}

function prefixLines(prefix: string) {
    const el = textarea.value
    const value = instruction.value
    const start = el ? el.selectionStart : value.length
    const end = el ? el.selectionEnd : value.length
    const lineStart = value.lastIndexOf('\n', start - 1) + 1
    const block = value.slice(lineStart, end)
    const prefixed = block.split('\n').map(line => line.startsWith(prefix) ? line : prefix + line).join('\n')
    setText(value.slice(0, lineStart) + prefixed + value.slice(end), lineStart + prefixed.length, lineStart + prefixed.length)
}
</script>

<style scoped>
.rd-instr {
    display: flex;
    flex-direction: column;
    border: 1px solid var(--line-strong);
    border-radius: 12px;
    overflow: hidden;
}

.rd-instr__toolbar {
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 4px;
    background: var(--surface2);
}

.rd-instr__tool {
    min-width: 36px;
    height: 36px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--ink);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    font-size: 14px;
    font-weight: 700;
}

.rd-instr__tool:hover:not(:disabled) {
    background: var(--surface);
}

.rd-instr__tool:disabled {
    opacity: .45;
    cursor: default;
}

.rd-instr__tool--text {
    padding: 0 8px;
    font-size: 12px;
    font-weight: 700;
    color: var(--ink2);
}

.rd-instr__b {
    font-weight: 700;
}

.rd-instr__i {
    font-style: italic;
    font-weight: 700;
}

.rd-instr__spacer {
    flex: 1;
}

.rd-instr__input {
    border: 0;
    background: var(--bg);
    color: var(--ink);
    padding: 10px 12px;
    font-size: 15px;
    font-weight: 500;
    line-height: 22px;
    resize: vertical;
    outline: 0;
    width: 100%;
}

.rd-instr__input:focus-visible {
    outline: 2px solid var(--accent-ink);
    outline-offset: -2px;
}
</style>
