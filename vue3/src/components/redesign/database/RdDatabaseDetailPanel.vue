<template>
    <aside class="rd-root rd-detail rd-card-lg" :aria-label="$t('rd_DbDetails')">
        <!-- nichts ausgewählt: Modell-Beschreibung -->
        <div v-if="item == null" class="rd-detail__empty">
            <span class="rd-detail__icon" aria-hidden="true"><v-icon :icon="genericModel.model.icon" size="22"></v-icon></span>
            <h3 class="rd-detail__title">{{ $t(genericModel.model.localizationKey) }}</h3>
            <p class="rd-detail__desc" v-if="genericModel.model.localizationKeyDescription">{{ $t(genericModel.model.localizationKeyDescription) }}</p>
            <p class="rd-detail__hint" v-if="hasEditor">{{ $t('rd_DbPanelEmpty') }}</p>
            <slot name="empty-actions"></slot>
        </div>

        <!-- eingebetteter Editor -->
        <component v-else-if="hasEditor" :is="genericModel.model.editorComponent" :item-id="item.id"
                   @save="(obj: any) => emit('saved', obj)" @delete="(obj: any) => emit('deleted', obj)"
                   @changed-state="(state: boolean) => emit('changedState', state)"></component>

        <!-- Modelle ohne Editor (z. B. Protokolle): nur lesen -->
        <div v-else class="rd-detail__read">
            <div class="rd-detail__head">
                <span class="rd-label">{{ $t('Selected') }}</span>
                <h3 class="rd-detail__title">{{ genericModel.getLabel(item) }}</h3>
            </div>
            <dl class="rd-detail__list">
                <template v-for="h in headers" :key="h.key">
                    <dt>{{ h.title }}</dt>
                    <dd>
                        <rd-model-cell :item="item" :header-key="h.key" :generic-model="genericModel"></rd-model-cell>
                    </dd>
                </template>
            </dl>
        </div>
    </aside>
</template>

<script setup lang="ts">
import {computed, PropType, provide} from "vue";
import {GenericModel} from "@/types/Models";
import RdModelCell from "@/components/redesign/database/RdModelCell.vue";
import {dataHeaders, RD_EDITOR_SHELL} from "@/components/redesign/database/databaseModels";

/**
 * Detail-Panel rechts in der Desktop-Datenbank: bettet den Modell-Editor ein (Editor-Hülle Variante „panel“)
 * oder zeigt bei Modellen ohne Editor die Werte nur an.
 */
const props = defineProps({
    genericModel: {type: Object as PropType<GenericModel>, required: true},
    item: {type: Object as PropType<any>, default: null},
})

const emit = defineEmits(['saved', 'deleted', 'changedState', 'merged'])

provide(RD_EDITOR_SHELL, {variant: 'panel', onMerged: () => emit('merged')})

const hasEditor = computed(() => !!props.genericModel.model.editorComponent
    && !(props.genericModel.model.disableCreate && props.genericModel.model.disableUpdate && props.genericModel.model.disableDelete))

const headers = computed(() => dataHeaders(props.genericModel))
</script>

<style scoped>
.rd-detail {
    padding: 24px;
    position: sticky;
    top: 92px;
    max-height: calc(100vh - 116px);
    overflow-y: auto;
    scrollbar-width: thin;
}

.rd-detail__empty {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.rd-detail__icon {
    width: 48px;
    height: 48px;
    border-radius: 14px;
    background: var(--accent-soft);
    color: var(--accent-ink);
    display: flex;
    align-items: center;
    justify-content: center;
}

.rd-detail__title {
    margin: 0;
    font-size: 22px;
    line-height: 28px;
    font-weight: 700;
    overflow-wrap: anywhere;
}

.rd-detail__desc {
    margin: 0;
    font-size: 14px;
    line-height: 21px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-detail__hint {
    margin: 0;
    font-size: 13px;
    font-weight: 500;
    color: var(--ink3);
}

.rd-detail__read {
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.rd-detail__head {
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.rd-detail__list {
    margin: 0;
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
    gap: 10px 12px;
    font-size: 14px;
}

.rd-detail__list dt {
    font-weight: 500;
    color: var(--ink2);
}

.rd-detail__list dd {
    margin: 0;
    font-weight: 700;
    overflow-wrap: anywhere;
}
</style>
