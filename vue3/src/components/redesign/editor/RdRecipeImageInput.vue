<template>
    <div class="rd-img" :class="{'rd-img--drag': dragging}">
        <button type="button" class="rd-img__slot rd-photo rd-focus" :style="{aspectRatio: aspectRatio}"
                :aria-label="previewUrl ? $t('rd_ChangePhoto') : $t('rd_AddPhoto')"
                @click="fileInput?.click()"
                @dragover.prevent="dragging = true" @dragleave.prevent="dragging = false" @drop.prevent="onDrop">
            <img v-if="previewUrl" :src="previewUrl" alt="">
            <span v-if="previewUrl" class="rd-img__badge">
                <rd-icon name="camera" :size="16"></rd-icon>
                {{ $t('rd_ChangePhoto') }}
            </span>
            <span v-else class="rd-img__empty">
                <rd-icon name="image" :size="24"></rd-icon>
                {{ desktop ? $t('rd_DropPhoto') : $t('rd_ChangePhoto') }}
            </span>
        </button>
        <button v-if="file || existingImage" type="button" class="rd-img__remove rd-focus"
                :aria-label="file ? $t('rd_DiscardPhoto') : $t('rd_RemovePhoto')" :title="file ? $t('rd_DiscardPhoto') : $t('rd_RemovePhoto')"
                @click="file ? (file = null) : emit('delete')">
            <rd-icon :name="file ? 'x' : 'trash'" :size="18"></rd-icon>
        </button>
        <input ref="fileInput" type="file" accept="image/*" class="rd-sr-only" tabindex="-1" aria-hidden="true" @change="onFileSelected">
        <p v-if="file" class="rd-img__hint" role="status">{{ $t('rd_PhotoUploadOnSave') }}</p>
    </div>
</template>

<script setup lang="ts">
import {computed, onBeforeUnmount, ref, useTemplateRef, watch} from "vue";
import RdIcon from "@/components/redesign/RdIcon.vue";

/**
 * Foto-Feld des Rezept-Editors: Klick oder Drag & Drop wählt eine Datei (Upload passiert beim Speichern
 * über die bestehende Logik im Editor), vorhandenes Bild kann gelöscht werden.
 */
const file = defineModel<File | null>({required: true})
const props = defineProps({
    existingImage: {type: String, required: false, default: null},
    aspectRatio: {type: String, default: '16 / 9'},
    desktop: {type: Boolean, default: false},
})
const emit = defineEmits(['delete'])

const fileInput = useTemplateRef<HTMLInputElement>('fileInput')
const dragging = ref(false)
const objectUrl = ref<string | null>(null)

watch(file, (newFile) => {
    if (objectUrl.value) {
        URL.revokeObjectURL(objectUrl.value)
        objectUrl.value = null
    }
    if (newFile) {
        objectUrl.value = URL.createObjectURL(newFile)
    } else if (fileInput.value) {
        fileInput.value.value = ''
    }
})

onBeforeUnmount(() => {
    if (objectUrl.value) {
        URL.revokeObjectURL(objectUrl.value)
    }
})

const previewUrl = computed(() => objectUrl.value ?? props.existingImage)

function onFileSelected(e: Event) {
    const input = e.target as HTMLInputElement
    if (input.files && input.files.length > 0) {
        file.value = input.files[0]
    }
}

function onDrop(e: DragEvent) {
    dragging.value = false
    const dropped = e.dataTransfer?.files?.[0]
    if (dropped && dropped.type.startsWith('image/')) {
        file.value = dropped
    }
}
</script>

<style scoped>
.rd-img {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.rd-img__slot {
    width: 100%;
    border-radius: 20px;
    border: 0;
    padding: 0;
    cursor: pointer;
    position: relative;
    font-size: 13px;
}

.rd-img--drag .rd-img__slot {
    outline: 3px dashed var(--accent-ink);
    outline-offset: -3px;
}

.rd-img__empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    font-weight: 500;
}

.rd-img__badge {
    position: absolute;
    left: 12px;
    bottom: 12px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 36px;
    padding: 0 12px;
    border-radius: 999px;
    background: var(--nav-bg);
    color: var(--ink);
    font-size: 13px;
    font-weight: 700;
    backdrop-filter: blur(12px);
}

.rd-img__remove {
    position: absolute;
    top: 12px;
    right: 12px;
    width: 44px;
    height: 44px;
    border-radius: 22px;
    border: 0;
    background: var(--nav-bg);
    color: var(--red-ink);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    backdrop-filter: blur(12px);
}

.rd-img__hint {
    margin: 0;
    font-size: 12px;
    font-weight: 500;
    color: var(--ink2);
}
</style>
