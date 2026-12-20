<template>
    <recipe-editor-redesign :key="editorKey" :item-id="id" @create="objectCreated" @delete="objectDeleted"
                            @changed-state="(changed: boolean) => isChanged = changed"></recipe-editor-redesign>
</template>

<script setup lang="ts">
import {ref, watch} from "vue";
import {onBeforeRouteUpdate, useRouter} from "vue-router";
import {useI18n} from "vue-i18n";
import RecipeEditorRedesign from "@/components/redesign/editor/RecipeEditorRedesign.vue";

/**
 * Seite /edit/recipe/:id? (ersetzt für Rezepte die generische ModelEditPage): nach dem Anlegen auf die URL mit ID,
 * nach dem Löschen zur Startseite. Wechselt die ID von außen (z. B. „Neues Rezept“ aus dem Editor), wird der Editor neu aufgebaut.
 */
const props = defineProps({
    id: {type: String, required: false, default: undefined},
})

const router = useRouter()
const {t} = useI18n()

const isChanged = ref(false)
const editorKey = ref(props.id ?? 'new')
/** id of a recipe created in this editor, the URL change after creation must not rebuild the editor */
let createdId: string | null = null

watch(() => props.id, (newId) => {
    if (newId != undefined && newId == createdId) {
        return
    }
    createdId = null
    editorKey.value = (newId ?? 'new') + '-' + Date.now()
})

/**
 * the leave guard of ModelEditorBase only covers leaving the route, changing the id (e.g. "new recipe") reuses this page
 */
onBeforeRouteUpdate((to) => {
    if (isChanged.value && String(to.params.id ?? '') != (createdId ?? '') && !window.confirm(t('WarnPageLeave'))) {
        return false
    }
    isChanged.value = false
    return true
})

function objectCreated(obj: any) {
    if (obj.id) {
        createdId = String(obj.id)
        isChanged.value = false
        router.replace({name: 'RecipeEditPage', params: {id: obj.id}})
    }
}

function objectDeleted() {
    router.push({name: 'StartPage'})
}
</script>
