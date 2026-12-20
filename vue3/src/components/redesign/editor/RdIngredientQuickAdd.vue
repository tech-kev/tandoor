<template>
    <div class="rd-qa">
        <div class="rd-qa__row">
            <label class="rd-qa__field" :class="{'rd-qa__field--busy': loading}">
                <span class="rd-sr-only">{{ $t('rd_AddIngredient') }}</span>
                <input ref="input" v-model="text" class="rd-qa__input" :placeholder="$t('rd_QuickAddPlaceholder')" enterkeyhint="done"
                       autocomplete="off" @keydown.enter.prevent="submit()" @paste="onPaste">
                <v-progress-circular v-if="loading" indeterminate size="18" width="2" class="rd-qa__spinner"></v-progress-circular>
            </label>
            <button type="button" class="rd-qa__btn rd-focus" :aria-label="$t('rd_AddIngredient')" :disabled="loading || text.trim() == ''" @click="submit()">
                <rd-icon name="plus" :size="20" :stroke-width="2.5"></rd-icon>
            </button>
        </div>
        <div v-if="chips.length > 0" class="rd-qa__chips" aria-live="polite">
            <span v-for="c in chips" :key="c.label" class="rd-qa__chip">{{ c.label }} <b>{{ c.value }}</b></span>
        </div>
    </div>
</template>

<script setup lang="ts">
import {computed, ref, useTemplateRef} from "vue";
import {useI18n} from "vue-i18n";
import {ApiApi, Ingredient} from "@/openapi";
import {ErrorMessageType, useMessageStore} from "@/stores/MessageStore";
import RdIcon from "@/components/redesign/RdIcon.vue";
import {previewIngredient} from "@/components/redesign/editor/ingredient_preview";

/**
 * Zutaten-Schnelleingabe: Text wie „200 g Mehl, gesiebt“, die Chips zeigen eine lokale Vorschau der Zerlegung.
 * Enter (oder +) schickt die Zeile an den Server-Parser (apiIngredientParserPostCreate) und gibt die Zutat(en) über `add` zurück.
 * Mehrzeiliges Einfügen zerlegt jede Zeile als eigene Zutat.
 */
const emit = defineEmits<{ add: [ingredients: Ingredient[]] }>()

const {t} = useI18n()
const text = ref('')
const loading = ref(false)
const input = useTemplateRef<HTMLInputElement>('input')

const chips = computed(() => {
    const p = previewIngredient(text.value)
    const list: { label: string, value: string }[] = []
    if (p.amount) list.push({label: t('Amount'), value: p.amount})
    if (p.unit) list.push({label: t('Unit'), value: p.unit})
    if (p.food) list.push({label: t('Food'), value: p.food})
    if (p.note) list.push({label: t('Note'), value: p.note})
    return list
})

/**
 * parse the given lines with the server parser and emit the resulting ingredients
 */
function parseLines(lines: string[]) {
    lines = lines.map(l => l.trim()).filter(l => l != '')
    if (lines.length == 0 || loading.value) {
        return Promise.resolve()
    }
    loading.value = true
    return new ApiApi().apiIngredientParserPostCreate({ingredientParserRequest: {ingredients: lines}}).then(r => {
        emit('add', r.ingredients as unknown as Ingredient[])
        text.value = ''
    }).catch(err => {
        useMessageStore().addError(ErrorMessageType.FETCH_ERROR, err)
    }).finally(() => {
        loading.value = false
        input.value?.focus()
    })
}

function submit() {
    parseLines([text.value])
}

function onPaste(e: ClipboardEvent) {
    const pasted = e.clipboardData?.getData('text') ?? ''
    if (pasted.includes('\n')) {
        e.preventDefault()
        parseLines((text.value + pasted).split(/\r?\n/))
    }
}

defineExpose({parseLines, focus: () => input.value?.focus()})
</script>

<style scoped>
.rd-qa {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.rd-qa__row {
    display: flex;
    gap: 8px;
}

.rd-qa__field {
    flex: 1;
    min-width: 0;
    height: 44px;
    border-radius: 12px;
    border: 1px solid var(--accent-line);
    background: var(--accent-soft);
    display: flex;
    align-items: center;
    padding: 0 12px;
    gap: 8px;
}

.rd-qa__field:focus-within {
    outline: 2px solid var(--accent-ink);
    outline-offset: 1px;
}

.rd-qa__input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: none;
    color: var(--ink);
    font-size: 15px;
    font-weight: 500;
}

.rd-qa__input::placeholder {
    color: var(--ink3);
}

.rd-qa__spinner {
    color: var(--accent-ink);
}

.rd-qa__btn {
    width: 44px;
    height: 44px;
    flex: none;
    border-radius: 12px;
    border: 0;
    background: var(--accent);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
}

.rd-qa__btn:disabled {
    opacity: .5;
    cursor: default;
}

.rd-qa__chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
}

.rd-qa__chip {
    font-size: 12px;
    font-weight: 500;
    padding: 4px 8px;
    border-radius: 8px;
    background: var(--surface2);
    color: var(--ink2);
}

.rd-qa__chip b {
    font-weight: 700;
    color: var(--ink);
}
</style>
