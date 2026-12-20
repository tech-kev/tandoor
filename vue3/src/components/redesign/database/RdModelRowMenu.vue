<template>
    <v-menu v-if="hasActions" location="bottom end" close-on-content-click>
        <template #activator="{props: menuProps}">
            <button type="button" class="rd-rowmenu rd-focus" :class="{'rd-rowmenu--small': small}" v-bind="menuProps" :aria-label="$t('rd_DbRowActions', {name: label})"
                    @click.stop>
                <rd-icon name="more-vertical" :size="20"></rd-icon>
            </button>
        </template>
        <v-list density="comfortable" class="rd-root">
            <v-list-item prepend-icon="$edit" :to="{name: 'ModelEditPage', params: {model: modelName, id: item.id}}" v-if="canEdit">
                {{ $t('Edit') }}
            </v-list-item>
            <v-list-item prepend-icon="fa-solid fa-arrows-to-dot" v-if="genericModel.model.isMerge" link>
                {{ $t('Merge') }}
                <model-merge-dialog :model="modelName" :source="[item]" @change="emit('reload')"></model-merge-dialog>
            </v-list-item>
            <v-list-item prepend-icon="fa-solid fa-table-list" :to="{name: 'IngredientEditorPage', query: {food_id: item.id}}" v-if="modelName == 'Food'">
                {{ $t('Ingredient Editor') }}
            </v-list-item>
            <v-list-item prepend-icon="fa-solid fa-table-list" :to="{name: 'IngredientEditorPage', query: {unit_id: item.id}}" v-if="modelName == 'Unit'">
                {{ $t('Ingredient Editor') }}
            </v-list-item>
            <v-list-item prepend-icon="fa-solid fa-rotate" v-if="modelName == 'Sync'" link>
                {{ $t('Import') }}
                <sync-dialog :sync="item"></sync-dialog>
            </v-list-item>
            <v-list-item prepend-icon="fa-solid fa-rotate" v-if="modelName == 'RecipeImport'" @click="emit('importRecipe', item)">
                {{ $t('Import') }}
            </v-list-item>
            <v-list-item prepend-icon="fa-solid fa-arrow-right-from-bracket" v-if="canLeaveSpace" @click="emit('leaveSpace', item)">
                {{ $t('LeaveSpace') }}
            </v-list-item>
        </v-list>
    </v-menu>
</template>

<script setup lang="ts">
import {computed, PropType} from "vue";
import {GenericModel} from "@/types/Models";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import ModelMergeDialog from "@/components/dialogs/ModelMergeDialog.vue";
import SyncDialog from "@/components/dialogs/SyncDialog.vue";
import RdIcon from "@/components/redesign/RdIcon.vue";

/**
 * Zeilenmenü der Datenbank-Liste, gleiche Einträge wie in der alten ModelListPage:
 * Bearbeiten, Zusammenführen, Zutaten-Editor, Sync importieren, Rezept-Import, Space verlassen.
 */
const props = defineProps({
    item: {type: Object as PropType<any>, required: true},
    genericModel: {type: Object as PropType<GenericModel>, required: true},
    label: {type: String, default: ''},
    small: {type: Boolean, default: false},
})

const emit = defineEmits(['reload', 'importRecipe', 'leaveSpace'])

const modelName = computed(() => props.genericModel.model.name)

const canEdit = computed(() => !(props.genericModel.model.disableCreate && props.genericModel.model.disableUpdate && props.genericModel.model.disableDelete))

const canLeaveSpace = computed(() => modelName.value == 'Space' && props.item.createdBy?.id != useUserPreferenceStore().userSettings.user.id!)

const hasActions = computed(() => canEdit.value || props.genericModel.model.isMerge || ['Food', 'Unit', 'Sync', 'RecipeImport'].includes(modelName.value) || canLeaveSpace.value)
</script>

<style scoped>
.rd-rowmenu {
    width: 44px;
    height: 44px;
    border: 0;
    border-radius: 12px;
    background: none;
    color: var(--ink2);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex: none;
}

.rd-rowmenu:hover {
    background: var(--surface2);
    color: var(--ink);
}

.rd-rowmenu--small {
    width: 40px;
    height: 40px;
}
</style>
