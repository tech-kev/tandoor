<template>
    <!-- Sonderfälle wie in der alten ModelListPage -->
    <template v-if="modelName == 'AiProvider' && headerKey == 'space'">
        <span v-if="item.space == null" class="rd-chip rd-chip--green">{{ $t('Global') }}</span>
        <span v-else class="rd-chip rd-chip--blue">{{ $t('Space') }}</span>
    </template>
    <template v-else-if="modelName == 'UserSpace' && headerKey == 'groups'">
        {{ (item.groups ?? []).flatMap((x: any) => x.name).join(', ') }}
    </template>
    <template v-else-if="modelName == 'Space' && headerKey == 'active'">
        <span v-if="item.id == useUserPreferenceStore().activeSpace.id!" class="rd-chip rd-chip--green">{{ $t('Active') }}</span>
        <button v-else type="button" class="rd-chip rd-chip--blue rd-cell__btn rd-focus" @click.stop="useUserPreferenceStore().switchSpace(item)">{{ $t('Select') }}</button>
    </template>
    <!-- generische Spalten-Komponenten aus types/Models.ts (tableColumns) -->
    <component v-else-if="column" :is="column.component" :modelValue="column.function ? column.function(item) : item[column.slot]"></component>
    <template v-else>{{ cellText(item, headerKey, t) }}</template>
</template>

<script setup lang="ts">
import {computed, PropType} from "vue";
import {useI18n} from "vue-i18n";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import {GenericModel} from "@/types/Models";
import {cellText} from "@/components/redesign/database/databaseModels";

/** eine Tabellenzelle der Datenbank-Liste */
const props = defineProps({
    item: {type: Object as PropType<any>, required: true},
    headerKey: {type: String, required: true},
    genericModel: {type: Object as PropType<GenericModel>, required: true},
})

const {t} = useI18n()

const modelName = computed(() => props.genericModel.model.name)
const column = computed(() => (props.genericModel.model.tableColumns ?? []).find(c => c.slot == props.headerKey))
</script>

<style scoped>
.rd-cell__btn {
    border: 0;
    cursor: pointer;
    min-height: 32px;
}
</style>
