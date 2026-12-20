<template>
    <div class="rd-root rd-books" :class="{'rd-books--desktop': lgAndUp}">
        <header class="rd-books__head">
            <div class="d-flex flex-column ga-1">
                <span class="rd-meta" v-if="!loading">{{ $t('rd_NBooks', books.length) }} · {{ $t('rd_NRecipes', totalRecipes) }}</span>
                <h1 :class="lgAndUp ? 'rd-h1-desktop' : 'rd-h1'">{{ $t('rd_BooksTitle') }}</h1>
            </div>
            <button v-if="lgAndUp" type="button" class="rd-btn rd-btn--primary d-print-none" @click="openCreate()">
                <rd-icon name="plus" :size="20" stroke-width="2.4"></rd-icon>
                {{ $t('rd_NewBook') }}
            </button>
            <button v-else type="button" class="rd-books__add d-print-none" :aria-label="$t('rd_NewBook')" @click="openCreate()">
                <rd-icon name="plus" :size="22" stroke-width="2.4"></rd-icon>
            </button>
        </header>

        <div class="rd-books__chips d-print-none" role="group" :aria-label="$t('rd_BookFilter')">
            <button v-for="c in filterChips" :key="c.value" type="button" class="rd-books__chip" :class="{'rd-books__chip--on': filter == c.value}"
                    :aria-pressed="filter == c.value" @click="filter = c.value">{{ c.title }}
            </button>
        </div>

        <div class="rd-books__grid" v-if="loading">
            <div v-for="i in 4" :key="i" class="rd-books__tile rd-books__skeleton"></div>
        </div>

        <div class="rd-books__grid" v-else>
            <!-- hero: last opened book -->
            <div v-if="heroBook" class="rd-books__hero-wrap">
                <router-link :to="{name: 'BookViewPage', params: {bookId: heroBook.id}}" class="rd-books__hero rd-focus"
                             :style="{background: coverTone(heroBook.id).bg, color: coverTone(heroBook.id).ink}">
                    <div class="rd-books__hero-head">
                        <div class="d-flex flex-column ga-1" style="min-width: 0">
                            <span class="rd-books__eyebrow">{{ $t('rd_LastOpened') }}</span>
                            <span class="rd-books__hero-title">{{ heroBook.name }}</span>
                            <span class="rd-books__sub">{{ bookSubline(heroBook) }}</span>
                        </div>
                        <rd-icon name="book" :size="28"></rd-icon>
                    </div>
                    <div class="rd-books__hero-photos">
                        <div v-for="(img, i) in heroImages" :key="i" class="rd-photo rd-books__hero-photo"
                             :style="{background: COVER_TONES[(i + 4) % COVER_TONES.length].bg}">
                            <img v-if="img" :src="img" alt="" loading="lazy">
                        </div>
                    </div>
                </router-link>
                <book-tile-menu :book="heroBook" @edit="openEdit(heroBook)"></book-tile-menu>
            </div>

            <div v-for="b in gridBooks" :key="b.id" class="rd-books__tile-wrap">
                <router-link :to="{name: 'BookViewPage', params: {bookId: b.id}}" class="rd-books__tile rd-focus"
                             :style="{background: coverTone(b.id).bg, color: coverTone(b.id).ink}">
                    <rd-icon :name="coverIcon(b.id)" :size="24"></rd-icon>
                    <div class="d-flex flex-column ga-1">
                        <span class="rd-books__tile-title">{{ b.name }}</span>
                        <span class="rd-books__tile-sub">{{ bookSubline(b) }}</span>
                    </div>
                </router-link>
                <book-tile-menu :book="b" @edit="openEdit(b)"></book-tile-menu>
            </div>

            <button type="button" class="rd-books__new d-print-none" @click="openCreate()">
                <span class="rd-books__new-icon"><rd-icon name="plus" :size="22" stroke-width="2.4"></rd-icon></span>
                <span>{{ $t('rd_NewBook') }}</span>
            </button>
        </div>

        <p v-if="!loading && books.length == 0" class="rd-meta mt-4">{{ $t('rd_BooksEmpty') }}</p>

        <model-edit-dialog model="RecipeBook" v-model="editDialog" :item="editingItem"
                           @create="onCreate" @save="onSave" @delete="onDelete"></model-edit-dialog>
    </div>
</template>

<script setup lang="ts">
import {computed, onMounted, reactive, ref} from "vue";
import {useDisplay} from "vuetify";
import {useI18n} from "vue-i18n";
import {useStorage} from "@vueuse/core";
import {useRouter} from "vue-router";
import {ApiApi, RecipeBook} from "@/openapi";
import {ErrorMessageType, useMessageStore} from "@/stores/MessageStore";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import ModelEditDialog from "@/components/dialogs/ModelEditDialog.vue";
import RdIcon from "@/components/redesign/RdIcon.vue";
import BookTileMenu from "@/components/redesign/books/BookTileMenu.vue";
import {COVER_TONES, coverIcon, coverTone} from "@/components/redesign/books/bookCover";

/**
 * Übersicht der Rezeptbücher als Cover-Raster (Redesign)
 */
type BookStats = { count: number, images: string[] }
type BookFilter = 'all' | 'mine' | 'shared'

const {lgAndUp} = useDisplay()
const {t} = useI18n()
const router = useRouter()

const loading = ref(true)
const books = ref([] as RecipeBook[])
const stats = reactive({} as Record<number, BookStats>)
const filter = ref<BookFilter>('all')
const lastBookId = useStorage('TANDOOR_RD_LAST_BOOK', 0)

const editDialog = ref(false)
const editingBook = ref<RecipeBook | null>(null)
// ModelEditDialog types its item prop as null
const editingItem = computed<any>(() => editingBook.value)

const filterChips = computed(() => [
    {title: t('All'), value: 'all' as BookFilter},
    {title: t('rd_Mine'), value: 'mine' as BookFilter},
    {title: t('rd_Shared'), value: 'shared' as BookFilter},
])

const userId = computed(() => useUserPreferenceStore().userSettings.user?.id)

function isShared(b: RecipeBook) {
    return (b.shared?.length ?? 0) > 0 || (b.createdBy?.id != undefined && b.createdBy.id != userId.value)
}

const filteredBooks = computed(() => books.value.filter(b => {
    if (filter.value == 'mine') return b.createdBy?.id == userId.value
    if (filter.value == 'shared') return isShared(b)
    return true
}))

const heroBook = computed(() => filteredBooks.value.find(b => b.id == lastBookId.value) ?? null)
const gridBooks = computed(() => filteredBooks.value.filter(b => b.id != heroBook.value?.id))

const heroImages = computed(() => {
    const images = heroBook.value ? (stats[heroBook.value.id!]?.images ?? []) : []
    return [0, 1, 2].map(i => images[i] ?? '')
})

const totalRecipes = computed(() => books.value.reduce((sum, b) => sum + (stats[b.id!]?.count ?? 0), 0))

onMounted(() => {
    loadBooks()
})

function loadBooks() {
    loading.value = true
    new ApiApi().apiRecipeBookList({pageSize: 100}).then(r => {
        books.value = r.results
        books.value.forEach(b => loadStats(b))
    }).catch(err => {
        useMessageStore().addError(ErrorMessageType.FETCH_ERROR, err)
    }).finally(() => {
        loading.value = false
    })
}

/**
 * number of recipes (manual entries + saved search) and first recipe images of a book
 */
function loadStats(b: RecipeBook) {
    const api = new ApiApi()
    api.apiRecipeBookEntryList({book: b.id!, pageSize: 3}).then(r => {
        stats[b.id!] = {
            count: r.count,
            images: r.results.map(e => e.recipeContent?.image ?? '').filter(i => i != ''),
        }
        if (b.filter) {
            api.apiRecipeList({filter: b.filter.id!, pageSize: 3}).then(fr => {
                stats[b.id!].count += fr.count
                fr.results.forEach(rec => {
                    if (rec.image && stats[b.id!].images.length < 3) stats[b.id!].images.push(rec.image)
                })
            }).catch(() => {
            })
        }
    }).catch(() => {
    })
}

function bookSubline(b: RecipeBook) {
    const parts = [] as string[]
    const count = stats[b.id!]?.count
    if (count != undefined) parts.push(t('rd_NRecipes', count))
    if (b.createdBy?.id != undefined && b.createdBy.id != userId.value) {
        parts.push(t('rd_ByUser', {name: b.createdBy.displayName}))
    } else if ((b.shared?.length ?? 0) > 0) {
        parts.push(t('rd_SharedLower'))
    }
    return parts.join(' · ')
}

function openCreate() {
    editingBook.value = null
    editDialog.value = true
}

function openEdit(b: RecipeBook) {
    editingBook.value = b
    editDialog.value = true
}

function onCreate(b: RecipeBook) {
    books.value.push(b)
    loadStats(b)
    router.push({name: 'BookViewPage', params: {bookId: b.id}})
}

function onSave(b: RecipeBook) {
    const i = books.value.findIndex(x => x.id == b.id)
    if (i >= 0) books.value.splice(i, 1, b)
    loadStats(b)
}

function onDelete(b: RecipeBook) {
    const i = books.value.findIndex(x => x.id == b.id)
    if (i >= 0) books.value.splice(i, 1)
}
</script>

<style scoped>
.rd-books {
    padding: calc(24px + env(safe-area-inset-top)) 16px 32px;
}

.rd-books--desktop {
    max-width: 1280px;
    margin: 0 auto;
    padding: 24px 32px 64px;
}

.rd-books__head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
}

.rd-books__add {
    width: 44px;
    height: 44px;
    border-radius: 22px;
    border: 0;
    background: var(--accent);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    cursor: pointer;
}

.rd-books__chips {
    display: flex;
    gap: 8px;
    padding-top: 20px;
    flex-wrap: wrap;
}

.rd-books__chip {
    min-height: 44px;
    padding: 0 16px;
    border-radius: 999px;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    background: var(--surface);
    color: var(--ink);
    border: 1px solid var(--line-strong);
}

.rd-books__chip--on {
    background: var(--inverse);
    color: var(--on-inverse);
    border-color: var(--inverse);
}

.rd-books__grid {
    padding-top: 20px;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
}

.rd-books--desktop .rd-books__grid {
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 16px;
}

.rd-books__hero-wrap, .rd-books__tile-wrap {
    position: relative;
    min-width: 0;
}

.rd-books__hero-wrap {
    grid-column: span 2;
}

.rd-books__hero {
    height: 100%;
    border-radius: 24px;
    padding: 20px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 16px;
    box-shadow: var(--shadow);
    text-decoration: none !important;
}

.rd-books__eyebrow {
    font-size: 12px;
    font-weight: 700;
    letter-spacing: .08em;
    text-transform: uppercase;
    opacity: .75;
}

.rd-books__hero-title {
    font-size: 22px;
    line-height: 28px;
    font-weight: 700;
}

.rd-books__hero-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
    padding-right: 48px;
}

.rd-books__sub {
    font-size: 14px;
    font-weight: 500;
    opacity: .8;
}

.rd-books__hero-photos {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
}

.rd-books__hero-photo {
    aspect-ratio: 1 / 1;
    border-radius: 14px;
}

.rd-books__tile {
    aspect-ratio: 3 / 4;
    border-radius: 20px;
    padding: 16px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    box-shadow: var(--shadow-sm);
    text-decoration: none !important;
    height: 100%;
}

.rd-books__tile-title {
    font-size: 18px;
    line-height: 22px;
    font-weight: 700;
    hyphens: auto;
    overflow-wrap: anywhere;
}

.rd-books__tile-sub {
    font-size: 12px;
    font-weight: 500;
    opacity: .8;
}

.rd-books__skeleton {
    background: var(--surface2);
    box-shadow: none;
}

.rd-books__new {
    aspect-ratio: 3 / 4;
    border-radius: 20px;
    border: 2px dashed var(--line-strong);
    background: transparent;
    color: var(--ink2);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 700;
}

.rd-books__new-icon {
    width: 44px;
    height: 44px;
    border-radius: 22px;
    background: var(--accent-soft);
    color: var(--accent-ink);
    display: flex;
    align-items: center;
    justify-content: center;
}
</style>
