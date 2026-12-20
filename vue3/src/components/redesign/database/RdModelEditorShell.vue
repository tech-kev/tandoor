<template>
    <div class="rd-root rd-ed" :class="['rd-ed--' + variant, {'rd-ed--desk': lgAndUp}]">
        <!-- ===== Kopf ===== -->
        <header class="rd-ed__bar" :class="{'rd-ed__bar--sticky': variant == 'page' && !lgAndUp}">
            <button v-if="variant == 'page'" type="button" class="rd-ed__round rd-focus" :aria-label="$t('Back')" @click="router.go(-1)">
                <rd-icon name="chevron-left" :size="22"></rd-icon>
            </button>
            <div class="rd-ed__titles">
                <span class="rd-ed__eyebrow">
                    <v-icon v-if="variant != 'page'" :icon="modelClass.model.icon" size="12" class="me-1"></v-icon>
                    {{ variant == 'panel' ? $t('Selected') : $t(modelClass.model.localizationKey) }}
                    <span v-if="isChanged" class="rd-ed__unsaved">· {{ $t('unsaved') }}</span>
                </span>
                <component :is="variant == 'page' ? 'h1' : 'h3'" class="rd-ed__title" :class="{'rd-ed__title--page': variant == 'page' && lgAndUp}">
                    {{ displayName }}
                </component>
            </div>
            <button v-if="variant == 'page' && canSave" type="button" class="rd-ed__save rd-focus d-print-none" :disabled="loading" @click="emit('save')">
                <v-progress-circular v-if="loading" indeterminate :size="18" :width="2"></v-progress-circular>
                <template v-else>{{ isUpdate ? $t('Save') : $t('Create') }}</template>
            </button>
            <button v-if="variant == 'dialog'" type="button" class="rd-ed__round rd-ed__round--flat rd-focus" :aria-label="$t('Close')" @click="emit('close')">
                <rd-icon name="x" :size="20"></rd-icon>
            </button>
        </header>
        <v-progress-linear v-if="loading && variant != 'page'" indeterminate color="primary" height="2" class="rd-ed__progress"></v-progress-linear>

        <!-- ===== Inhalt (der eigentliche Editor) ===== -->
        <div class="rd-ed__body">
            <div class="rd-ed__card" :class="{'rd-card': variant == 'page'}">
                <slot></slot>
            </div>

            <!-- Speichern (Panel/Dialog bzw. Desktop-Seite unten) -->
            <div v-if="variant != 'page' || lgAndUp" class="rd-ed__actions d-print-none">
                <router-link v-if="variant == 'panel' && isUpdate && editingObject?.id" class="rd-btn rd-btn--outline rd-ed__open"
                             :to="{name: 'ModelEditPage', params: {model: modelClass.model.name, id: editingObject.id}}" :title="$t('rd_DbOpenPage')"
                             :aria-label="$t('rd_DbOpenPage')">
                    <rd-icon name="external" :size="18"></rd-icon>
                </router-link>
                <button v-if="variant == 'dialog' && isUpdate && canDelete && !modelClass.model.isAdvancedDelete" type="button" class="rd-btn rd-ed__del-ghost"
                        :disabled="loading">
                    {{ $t('Delete') }}
                    <delete-confirm-dialog :object-name="objectName" :model-name="$t(modelClass.model.localizationKey)" @delete="emit('delete')"></delete-confirm-dialog>
                </button>
                <router-link v-if="variant == 'dialog' && isUpdate && canDelete && modelClass.model.isAdvancedDelete" class="rd-btn rd-ed__del-ghost"
                             :to="{name: 'ModelDeletePage', params: {model: modelClass.model.name, id: editingObject.id!}}">{{ $t('Delete') }}
                </router-link>
                <span class="rd-ed__spacer"></span>
                <button v-if="canSave" type="button" class="rd-btn rd-btn--primary rd-ed__primary" :disabled="loading" @click="emit('save')">
                    <rd-icon :name="isUpdate ? 'check' : 'plus'" :size="18" :stroke-width="2.5"></rd-icon>
                    {{ isUpdate ? $t('Save') : $t('Create') }}
                </button>
            </div>

            <!-- ===== Gefahrenzone ===== -->
            <section v-if="variant != 'dialog' && isUpdate && (canDelete || modelClass.model.isMerge)" class="rd-ed__danger d-print-none"
                     :aria-labelledby="dangerId">
                <h2 :id="dangerId" class="rd-ed__danger-title">{{ $t('rd_DbDangerZone') }}</h2>
                <p class="rd-ed__danger-text">
                    <span v-if="modelClass.model.isMerge">{{ $t('rd_DbDangerMergeHint', {name: objectName}) }}</span>
                    <span v-if="canDelete">{{ $t('rd_DbDangerDeleteHint') }}</span>
                </p>
                <div class="rd-ed__danger-actions">
                    <button v-if="modelClass.model.isMerge" type="button" class="rd-btn rd-btn--outline" :disabled="loading">
                        <rd-icon name="merge" :size="18"></rd-icon>{{ $t('Merge') }}
                        <model-merge-dialog :model="modelClass.model.name" :source="[editingObject]" @change="onMerged()"></model-merge-dialog>
                    </button>
                    <button v-if="canDelete && !modelClass.model.isAdvancedDelete" type="button" class="rd-btn rd-ed__del" :disabled="loading">
                        <rd-icon name="trash" :size="18"></rd-icon>{{ $t('Delete') }}
                        <delete-confirm-dialog :object-name="objectName" :model-name="$t(modelClass.model.localizationKey)" @delete="emit('delete')"></delete-confirm-dialog>
                    </button>
                    <router-link v-if="canDelete && modelClass.model.isAdvancedDelete" class="rd-btn rd-ed__del"
                                 :to="{name: 'ModelDeletePage', params: {model: modelClass.model.name, id: editingObject.id!}}">
                        <rd-icon name="trash" :size="18"></rd-icon>{{ $t('Delete') }}
                    </router-link>
                </div>
            </section>
        </div>
    </div>
</template>

<script setup lang="ts">
import {computed, PropType, useId} from "vue";
import {useDisplay} from "vuetify";
import {useRouter} from "vue-router";
import {useI18n} from "vue-i18n";
import {EditorSupportedTypes, GenericModel} from "@/types/Models";
import DeleteConfirmDialog from "@/components/dialogs/DeleteConfirmDialog.vue";
import ModelMergeDialog from "@/components/dialogs/ModelMergeDialog.vue";
import RdIcon from "@/components/redesign/RdIcon.vue";

/**
 * Neue Hülle um alle Modell-Editoren (wird von ModelEditorBase genutzt, wenn eine Redesign-Seite sie per provide anfordert).
 * Nur Darstellung: Speichern/Löschen werden als Events an ModelEditorBase zurückgegeben, die Logik bleibt im Editor.
 *  - page:   eigene Seite (/edit/:model/:id), mobil mit festem Kopf (Zurück, Titel, Speichern)
 *  - panel:  Detail-Panel rechts in der Desktop-Datenbank
 *  - dialog: Editor im Dialog (Neu anlegen, verschachtelte Editoren)
 * Darunter eine Gefahrenzone mit Zusammenführen (mergebare Modelle) und Löschen.
 */
const props = defineProps({
    variant: {type: String as PropType<'page' | 'panel' | 'dialog'>, default: 'page'},
    loading: {type: Boolean, default: false},
    objectName: {type: String, default: ''},
    modelClass: {type: Object as PropType<GenericModel>, required: true},
    editingObject: {type: Object as PropType<EditorSupportedTypes>, default: null},
    isUpdate: {type: Boolean, default: false},
    isChanged: {type: Boolean, default: false},
    onMergedCallback: {type: Function as PropType<() => void>, default: undefined},
})

const emit = defineEmits(['save', 'delete', 'close'])

const router = useRouter()
const {t} = useI18n()
const {lgAndUp} = useDisplay()
const dangerId = 'rd-ed-danger-' + useId()

const canDelete = computed(() => !props.modelClass.model.disableDelete)
const canSave = computed(() => props.isUpdate ? !props.modelClass.model.disableUpdate : !props.modelClass.model.disableCreate)

const displayName = computed(() => {
    const name = (props.objectName ?? '').trim()
    if (name) {
        return name
    }
    return props.isUpdate ? t(props.modelClass.model.localizationKey) : t('rd_DbNewEntry', {model: t(props.modelClass.model.localizationKey)})
})

function onMerged() {
    if (props.onMergedCallback) {
        props.onMergedCallback()
    }
}
</script>

<style scoped>
.rd-ed {
    display: flex;
    flex-direction: column;
    color: var(--ink);
}

.rd-ed--page.rd-ed--desk {
    max-width: 960px;
    margin: 0 auto;
    width: 100%;
    padding-top: 12px;
}

.rd-ed--dialog {
    background: var(--surface);
    border-radius: 24px;
    max-height: calc(100vh - 48px);
    max-height: calc(100dvh - 48px);
    overflow-y: auto;
    box-shadow: var(--shadow);
}

/* ---------- Kopf ---------- */
.rd-ed__bar {
    display: flex;
    align-items: center;
    gap: 8px;
}

.rd-ed--page .rd-ed__bar {
    padding: 12px 16px;
}

.rd-ed__bar--sticky {
    position: sticky;
    top: 0;
    z-index: 6;
    background: var(--nav-bg);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    border-bottom: 1px solid var(--line);
    padding-top: calc(12px + env(safe-area-inset-top)) !important;
}

.rd-ed--page.rd-ed--desk .rd-ed__bar {
    padding: 8px 0 20px;
    gap: 16px;
}

.rd-ed--panel .rd-ed__bar {
    padding-bottom: 12px;
}

.rd-ed--dialog .rd-ed__bar {
    padding: 16px 12px 12px 24px;
    border-bottom: 1px solid var(--line);
}

.rd-ed__round {
    width: 44px;
    height: 44px;
    border-radius: 22px;
    border: 0;
    background: var(--surface);
    color: var(--ink);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    box-shadow: var(--shadow-sm);
    flex: none;
}

.rd-ed__round--flat {
    box-shadow: none;
    background: none;
    border-radius: 14px;
}

.rd-ed__round--flat:hover {
    background: var(--surface2);
}

.rd-ed__titles {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
}

.rd-ed__eyebrow {
    font-size: 12px;
    font-weight: 700;
    letter-spacing: .06em;
    text-transform: uppercase;
    color: var(--ink3);
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0 4px;
}

.rd-ed__unsaved {
    color: var(--accent-ink);
    text-transform: none;
    letter-spacing: 0;
}

.rd-ed__title {
    margin: 0;
    font-size: 18px;
    line-height: 24px;
    font-weight: 700;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.rd-ed--panel .rd-ed__title {
    font-size: 22px;
    line-height: 28px;
    white-space: normal;
    overflow-wrap: anywhere;
}

.rd-ed__title--page {
    font-size: 28px;
    line-height: 34px;
    letter-spacing: -0.02em;
}

.rd-ed__save {
    height: 44px;
    padding: 0 18px;
    border-radius: 14px;
    border: 0;
    background: var(--accent);
    color: #fff;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    flex: none;
    min-width: 96px;
    display: flex;
    align-items: center;
    justify-content: center;
}

.rd-ed__save:disabled {
    opacity: .7;
}

.rd-ed__progress {
    flex: none;
}

/* ---------- Inhalt ---------- */
.rd-ed__body {
    display: flex;
    flex-direction: column;
    gap: 24px;
}

.rd-ed--page .rd-ed__body {
    padding: 24px 16px 48px;
}

.rd-ed--page.rd-ed--desk .rd-ed__body {
    padding: 0 0 64px;
}

.rd-ed--panel .rd-ed__body {
    gap: 20px;
}

.rd-ed--dialog .rd-ed__body {
    gap: 0;
}

.rd-ed__card {
    min-width: 0;
}

.rd-ed--page .rd-ed__card {
    padding: 8px 4px;
}

.rd-ed--panel .rd-ed__card {
    margin: 0 -16px;
}

/* Vuetify-Reiter im Editor an die neue Optik angleichen */
.rd-ed__card :deep(.v-tabs) {
    border-bottom: 1px solid var(--line);
}

.rd-ed__card :deep(.v-tab) {
    text-transform: none;
    letter-spacing: 0;
    font-weight: 700;
    font-size: 14px;
    color: var(--ink2);
}

.rd-ed__card :deep(.v-tab.v-tab--selected) {
    color: var(--accent-ink);
}

.rd-ed__card :deep(.v-alert) {
    border-radius: 16px;
}

/* ---------- Aktionen ---------- */
.rd-ed__actions {
    display: flex;
    align-items: center;
    gap: 8px;
}

.rd-ed--dialog .rd-ed__actions {
    padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
    border-top: 1px solid var(--line);
    position: sticky;
    bottom: 0;
    background: var(--surface);
    z-index: 2;
}

.rd-ed__spacer {
    flex: 1;
}

.rd-ed--panel .rd-ed__primary {
    flex: 1;
}

.rd-ed__primary, .rd-ed__open, .rd-ed__del, .rd-ed__del-ghost {
    font-size: 14px;
}

.rd-ed__open {
    padding: 0;
    width: 44px;
}

.rd-ed__del-ghost {
    background: none;
    color: var(--red-ink) !important;
}

.rd-ed__del-ghost:hover {
    background: var(--red-soft);
}

/* ---------- Gefahrenzone ---------- */
.rd-ed__danger {
    border: 1px solid var(--red-soft);
    background: var(--surface);
    border-radius: 20px;
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.rd-ed--panel .rd-ed__danger {
    padding: 16px;
    border-radius: 16px;
}

.rd-ed__danger-title {
    margin: 0;
    font-size: 14px;
    font-weight: 700;
    color: var(--red-ink);
}

.rd-ed__danger-text {
    margin: 0;
    font-size: 13px;
    line-height: 20px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-ed__danger-text > * + * {
    margin-left: 4px;
}

.rd-ed__danger-actions {
    display: flex;
    gap: 8px;
}

.rd-ed__danger-actions > * {
    flex: 1;
}

.rd-ed__del {
    background: var(--red-soft);
    color: var(--red-ink) !important;
}
</style>
