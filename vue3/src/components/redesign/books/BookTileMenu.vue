<template>
    <button type="button" class="rd-book-tile-menu d-print-none" :aria-label="$t('rd_BookActions') + ': ' + book.name"
            :style="{color: coverTone(book.id).ink}">
        <rd-icon name="more" :size="20" stroke-width="2.5"></rd-icon>
        <v-menu activator="parent" location="bottom end">
            <v-list density="compact">
                <v-list-item prepend-icon="$books" :to="{name: 'BookViewPage', params: {bookId: book.id}}" :title="$t('Open')"></v-list-item>
                <v-list-item prepend-icon="$edit" @click="emit('edit')" :title="$t('Edit')"></v-list-item>
            </v-list>
        </v-menu>
    </button>
</template>

<script setup lang="ts">
import {RecipeBook} from "@/openapi";
import RdIcon from "@/components/redesign/RdIcon.vue";
import {coverTone} from "@/components/redesign/books/bookCover";

/**
 * Aktionsmenü (Öffnen, Bearbeiten inkl. Löschen im Editor) oben rechts auf einer Buch-Kachel
 */
defineProps<{ book: RecipeBook }>()
const emit = defineEmits(['edit'])
</script>

<style scoped>
.rd-book-tile-menu {
    position: absolute;
    top: 8px;
    right: 8px;
    width: 44px;
    height: 44px;
    border-radius: 22px;
    border: 0;
    background: rgba(255, 255, 255, .55);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
}

.rd-book-tile-menu:focus-visible {
    outline: 2px solid var(--accent-ink);
    outline-offset: 2px;
}
</style>
