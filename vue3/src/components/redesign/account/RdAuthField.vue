<template>
    <div class="rd-field">
        <label :for="inputId" class="rd-field__label">{{ label }}</label>
        <div class="rd-field__box" :class="{'rd-field__box--error': !!error, 'rd-field__box--disabled': disabled}">
            <input :id="inputId" ref="inputRef" v-model="model" class="rd-field__input"
                   :type="inputType" :autocomplete="autocomplete" :autofocus="autofocus" :disabled="disabled" :required="required"
                   :inputmode="inputmode" :aria-invalid="!!error" :aria-describedby="error ? inputId + '-err' : undefined"
                   @keyup.enter="emit('enter')" @change="emit('change')">
            <button v-if="type == 'password'" type="button" class="rd-field__toggle rd-focus" @click="showPassword = !showPassword"
                    :aria-label="showPassword ? $t('rd_HidePassword') : $t('rd_ShowPassword')" :aria-pressed="showPassword">
                <rd-icon :name="showPassword ? 'eye-off' : 'eye'" :size="20"></rd-icon>
            </button>
        </div>
        <span v-if="error" :id="inputId + '-err'" class="rd-field__error" role="alert">{{ error }}</span>
    </div>
</template>

<script setup lang="ts">
import {computed, onMounted, ref, useId} from "vue";
import RdIcon from "@/components/redesign/RdIcon.vue";

/**
 * Eingabefeld der Konto-Seiten im Redesign-Stil (52 px, Fokusring in Akzentfarbe, Fehlertext darunter).
 * Passwortfelder bekommen einen Anzeigen/Verbergen-Schalter.
 */
const props = defineProps({
    label: {type: String, required: true},
    type: {type: String, default: 'text'},
    autocomplete: {type: String, default: undefined},
    autofocus: {type: Boolean, default: false},
    disabled: {type: Boolean, default: false},
    required: {type: Boolean, default: false},
    inputmode: {type: String as () => 'text' | 'email' | undefined, default: undefined},
    error: {type: String, default: ''},
})

const emit = defineEmits(['enter', 'change'])
const model = defineModel<string>({default: ''})

const inputId = 'rd-field-' + useId()
const inputRef = ref<HTMLInputElement | null>(null)
const showPassword = ref(false)

const inputType = computed(() => (props.type == 'password' && showPassword.value) ? 'text' : props.type)

onMounted(() => {
    if (props.autofocus) {
        inputRef.value?.focus()
    }
})
</script>

<style scoped>
.rd-field {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.rd-field__label {
    font-size: 14px;
    font-weight: 700;
    color: var(--ink);
}

.rd-field__box {
    height: 52px;
    border-radius: 16px;
    border: 1px solid var(--line-strong);
    background: var(--surface);
    display: flex;
    align-items: center;
    padding: 0 4px 0 16px;
    transition: box-shadow .15s, border-color .15s;
}

.rd-field__box:focus-within {
    border-color: var(--accent-ink);
    box-shadow: 0 0 0 1px var(--accent-ink), 0 0 0 5px var(--accent-soft);
}

.rd-field__box--error {
    border-color: var(--red-ink);
}

.rd-field__box--disabled {
    opacity: .6;
}

.rd-field__input {
    flex: 1;
    min-width: 0;
    height: 100%;
    border: 0;
    outline: 0 !important;
    background: none;
    color: var(--ink);
    font-size: 16px;
    font-weight: 500;
    padding-right: 12px;
}

.rd-field__toggle {
    width: 44px;
    height: 44px;
    border: 0;
    border-radius: 12px;
    background: none;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    color: var(--ink2);
    flex: none;
}

.rd-field__error {
    font-size: 13px;
    font-weight: 500;
    color: var(--red-ink);
}
</style>
