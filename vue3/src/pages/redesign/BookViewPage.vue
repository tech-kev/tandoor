<template>
    <div class="rd-root rd-book" :class="{'rd-book--desktop': lgAndUp}">
        <!-- hero with book colour -->
        <section class="rd-book__hero" :style="{background: tone.bg, color: tone.ink}">
            <div class="rd-book__hero-bar d-print-none">
                <router-link :to="{name: 'BooksPage'}" class="rd-book__round rd-focus" :aria-label="$t('rd_BackToBooks')" :style="{color: tone.ink}">
                    <rd-icon name="chevron-left" :size="22"></rd-icon>
                </router-link>
                <div class="d-flex ga-2">
                    <button type="button" class="rd-book__round rd-focus" :aria-label="$t('rd_ShareBook')" :style="{color: tone.ink}" @click="shareBook()">
                        <rd-icon name="share" :size="20"></rd-icon>
                    </button>
                    <button type="button" class="rd-book__round rd-focus" :aria-label="$t('rd_BookActions')" :style="{color: tone.ink}">
                        <rd-icon name="more" :size="20" stroke-width="2.5"></rd-icon>
                        <v-menu activator="parent" location="bottom end">
                            <v-list density="compact">
                                <v-list-item prepend-icon="$edit" :title="$t('rd_EditBook')" @click="openEditor('book')"></v-list-item>
                                <v-list-item prepend-icon="$create" :title="$t('rd_AddRecipes')" @click="openEditor('recipes')"></v-list-item>
                                <v-list-item v-if="viewMode == 'list'" prepend-icon="fa-solid fa-book-open" :title="$t('rd_ViewPages')"
                                             @click="viewMode = 'pages'"></v-list-item>
                                <v-list-item v-else prepend-icon="fa-solid fa-list" :title="$t('rd_ViewList')" @click="viewMode = 'list'"></v-list-item>
                                <v-list-item prepend-icon="$books" :title="$t('Books')" :to="{name: 'BooksPage'}"></v-list-item>
                            </v-list>
                        </v-menu>
                    </button>
                </div>
            </div>

            <div class="rd-book__hero-body">
                <div class="d-flex flex-column ga-2" style="min-width: 0">
                    <span class="rd-book__eyebrow">{{ $t('rd_RecipeBook') }}<template v-if="!loadingEntries"> · {{ $t('rd_NRecipes', recipes.length) }}</template></span>
                    <h1 :class="lgAndUp ? 'rd-h1-desktop' : 'rd-h1'">{{ book.name }}</h1>
                    <p v-if="book.description" class="rd-book__desc">{{ book.description }}</p>
                    <p v-if="book.filter" class="rd-book__desc rd-book__desc--small">{{ $t('rd_SavedSearchContent', {name: book.filter.name}) }}</p>
                </div>

                <div class="rd-book__people" v-if="sharedUsers.length > 0 || foreignOwner">
                    <div class="d-flex">
                        <span v-for="(u, i) in avatarUsers" :key="u.id" class="rd-book__avatar" :style="{borderColor: tone.bg, marginLeft: i ? '-8px' : '0'}">
                            {{ (u.displayName ?? '?').charAt(0).toUpperCase() }}
                        </span>
                    </div>
                    <span class="rd-book__people-text">
                        <template v-if="foreignOwner">{{ $t('rd_ByUser', {name: book.createdBy.displayName}) }}<template v-if="sharedUsers.length"> · </template></template>
                        <template v-if="sharedUsers.length">{{ $t('rd_SharedWith', {names: sharedUsers.map(u => u.displayName).join(', ')}) }}</template>
                    </span>
                </div>

                <button v-if="lgAndUp" type="button" class="rd-btn rd-btn--primary rd-book__hero-add d-print-none" @click="openEditor('recipes')">
                    <rd-icon name="plus" :size="20" stroke-width="2.4"></rd-icon>
                    {{ $t('rd_AddRecipes') }}
                </button>
            </div>
        </section>

        <div class="rd-book__content">
            <rd-segment v-model="sort" :items="sortItems" :label="$t('rd_Sorting')" class="rd-book__sort d-print-none"></rd-segment>

            <!-- list view (redesign) -->
            <template v-if="viewMode == 'list'">
                <div class="rd-book__list" v-if="loadingEntries && recipes.length == 0">
                    <div v-for="i in 4" :key="i" class="rd-book__skeleton"></div>
                </div>
                <div class="rd-book__list" v-else>
                    <book-recipe-row v-for="r in sortedRecipes" :key="r.id" :recipe="r"></book-recipe-row>
                </div>
            </template>

            <!-- page view (former book view with ingredients) -->
            <template v-else>
                <v-pagination :model-value="currentPageNumber" @update:model-value="(value: number) => page = (value - 1) * recipesPerPage"
                              :length="totalPages" density="comfortable" class="mb-2"></v-pagination>
                <v-window v-model="page" show-arrows>
                    <template #next>
                        <v-btn icon="fa-solid fa-chevron-right" variant="plain" :aria-label="$t('rd_NextPage')" @click="page = page + recipesPerPage"></v-btn>
                    </template>
                    <template #prev>
                        <v-btn icon="fa-solid fa-chevron-left" variant="plain" :aria-label="$t('rd_PrevPage')" @click="page = page - recipesPerPage"></v-btn>
                    </template>
                    <v-window-item v-for="(entry, i) in sortedRecipes" :key="entry.id">
                        <v-row>
                            <v-col cols="12" :md="recipesPerPage == 2 ? 6 : 12">
                                <book-entry-card :recipe-overview="sortedRecipes[i]"></book-entry-card>
                                <div class="text-center mt-1 rd-meta">{{ i + 1 }}</div>
                            </v-col>
                            <v-col cols="6" v-if="recipesPerPage == 2 && sortedRecipes.length > i + 1">
                                <book-entry-card :recipe-overview="sortedRecipes[i + 1]"></book-entry-card>
                                <div class="text-center mt-1 rd-meta">{{ i + 2 }}</div>
                            </v-col>
                        </v-row>
                    </v-window-item>
                </v-window>
            </template>

            <p v-if="!loadingEntries && recipes.length == 0" class="rd-meta text-center">{{ $t('rd_BookEmpty') }}</p>
        </div>

        <!-- mobile: sticky action above the tab bar -->
        <div v-if="!lgAndUp" class="rd-book__bottom d-print-none">
            <button type="button" class="rd-book__bottom-btn" @click="openEditor('recipes')">
                <rd-icon name="plus" :size="20" stroke-width="2.4"></rd-icon>
                {{ $t('rd_AddRecipes') }}
            </button>
        </div>

        <v-dialog max-width="1400" v-model="editorDialog" :persistent="editorChanged">
            <recipe-book-editor v-if="editorDialog" :item="book" :initial-tab="editorTab" dialog
                                @save="(b: RecipeBook) => { book = b }" @delete="onDelete" @close="closeEditor()"
                                @changed-state="(state: boolean) => editorChanged = state"></recipe-book-editor>
        </v-dialog>
    </div>
</template>

<script setup lang="ts">
import {computed, onMounted, ref, watch} from "vue";
import {useDisplay} from "vuetify";
import {useI18n} from "vue-i18n";
import {useRouter} from "vue-router";
import {useStorage} from "@vueuse/core";
import {ApiApi, RecipeBook, RecipeOverview, User} from "@/openapi";
import {ErrorMessageType, MessageType, useMessageStore} from "@/stores/MessageStore";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import RdIcon from "@/components/redesign/RdIcon.vue";
import RdSegment from "@/components/redesign/RdSegment.vue";
import BookRecipeRow from "@/components/redesign/books/BookRecipeRow.vue";
import BookEntryCard from "@/components/display/BookEntryCard.vue";
import RecipeBookEditor from "@/components/model_editors/RecipeBookEditor.vue";
import {coverTone} from "@/components/redesign/books/bookCover";

/**
 * Buchansicht (Redesign): Kopf in Buchfarbe, Sortier-Segment, Rezeptliste. Die frühere Blätteransicht mit Zutaten
 * bleibt als Ansichtsmodus erhalten.
 */
type SortMode = 'order' | 'az' | 'recent'

const props = defineProps({
    bookId: {type: String, required: true}
})

const {lgAndUp} = useDisplay()
const {t, locale} = useI18n()
const router = useRouter()

const lastBookId = useStorage('TANDOOR_RD_LAST_BOOK', 0)
const viewMode = useStorage<'list' | 'pages'>('TANDOOR_RD_BOOK_VIEW', 'list')

const loading = ref(false)
const loadingEntries = ref(false)
const book = ref({} as RecipeBook)
const recipes = ref([] as RecipeOverview[])
const manualItems = ref(0)

const sort = ref<SortMode>('order')
const sortItems = computed(() => [
    {title: t('Order'), value: 'order' as SortMode},
    {title: t('rd_SortAZ'), value: 'az' as SortMode},
    {title: t('rd_SortRecent'), value: 'recent' as SortMode},
])

const editorDialog = ref(false)
const editorTab = ref('book')
const editorChanged = ref(false)

// page view
const page = ref(0)
const recipesPerPage = computed(() => lgAndUp.value ? 2 : 1)
const totalPages = computed(() => Math.ceil(recipes.value.length / recipesPerPage.value))
const currentPageNumber = computed(() => Math.floor(page.value / recipesPerPage.value) + 1)

const tone = computed(() => coverTone(book.value.id ?? Number(props.bookId)))
const userId = computed(() => useUserPreferenceStore().userSettings.user?.id)
const sharedUsers = computed(() => (book.value.shared ?? []) as User[])
const foreignOwner = computed(() => book.value.createdBy != undefined && book.value.createdBy.id != userId.value)
const avatarUsers = computed(() => {
    const users = [] as User[]
    if (book.value.createdBy) users.push(book.value.createdBy)
    sharedUsers.value.forEach(u => {
        if (!users.find(x => x.id == u.id)) users.push(u)
    })
    return users.slice(0, 4)
})

const sortedRecipes = computed(() => {
    const list = recipes.value.slice()
    if (sort.value == 'az') {
        list.sort((a, b) => a.name.localeCompare(b.name, locale.value))
    } else if (sort.value == 'recent') {
        const time = (r: RecipeOverview) => r.lastCooked ? new Date(r.lastCooked).getTime() : 0
        list.sort((a, b) => time(b) - time(a))
    }
    return list
})

watch(sort, () => page.value = 0)

onMounted(() => {
    loadBook()
})

watch(() => props.bookId, () => loadBook())

/**
 * load the given book and trigger loading its entries
 */
function loadBook() {
    loading.value = true
    lastBookId.value = Number(props.bookId)

    new ApiApi().apiRecipeBookRetrieve({id: Number(props.bookId)}).then(r => {
        book.value = r
        reloadEntries()
    }).catch(err => {
        useMessageStore().addError(ErrorMessageType.FETCH_ERROR, err)
    }).finally(() => {
        loading.value = false
    })
}

function reloadEntries() {
    recipes.value = []
    manualItems.value = 0
    recLoadEntries(1)
}

/**
 * recursively load the book entries and trigger loading all entries from a saved custom filter
 * (same logic as the former BookViewPage)
 */
function recLoadEntries(page: number) {
    loadingEntries.value = true

    new ApiApi().apiRecipeBookEntryList({book: Number(props.bookId), page: page, pageSize: 50}).then(r => {
        r.results.forEach(rBE => {
            recipes.value.push(rBE.recipeContent)
        })
        manualItems.value = r.count
        if (r.next) {
            recLoadEntries(page + 1)
        } else if (book.value.filter) {
            recLoadFilter(book.value.filter.id!, 1)
        } else {
            loadingEntries.value = false
        }
    }).catch(err => {
        useMessageStore().addError(ErrorMessageType.FETCH_ERROR, err)
        loadingEntries.value = false
    })
}

/**
 * recursively load the recipes matched by the custom filter configured in the book, without duplicates
 */
function recLoadFilter(filterId: number, page: number) {
    new ApiApi().apiRecipeList({filter: filterId, page: page, pageSize: 50}).then(r => {
        const existingIds = new Set(recipes.value.map(rec => rec.id))
        recipes.value = recipes.value.concat(r.results.filter(rec => !existingIds.has(rec.id)))
        if (r.next) {
            recLoadFilter(filterId, page + 1)
        } else {
            loadingEntries.value = false
        }
    }).catch(err => {
        useMessageStore().addError(ErrorMessageType.FETCH_ERROR, err)
        loadingEntries.value = false
    })
}

function openEditor(tab: string) {
    editorTab.value = tab
    editorChanged.value = false
    editorDialog.value = true
}

function closeEditor() {
    editorDialog.value = false
    // entries might have been added or removed in the editor
    reloadEntries()
}

function onDelete() {
    editorDialog.value = false
    lastBookId.value = 0
    router.push({name: 'BooksPage'})
}

/**
 * share the link to this book (system share sheet or clipboard)
 */
function shareBook() {
    const url = window.location.href
    if (navigator.share) {
        navigator.share({title: book.value.name, url: url}).catch(() => {
        })
    } else {
        navigator.clipboard.writeText(url).then(() => {
            useMessageStore().addMessage(MessageType.SUCCESS, t('rd_LinkCopied'), 3000)
        })
    }
}
</script>

<style scoped>
.rd-book {
    padding-bottom: 96px;
}

.rd-book--desktop {
    max-width: 1280px;
    margin: 0 auto;
    padding: 24px 32px 64px;
}

.rd-book__hero {
    padding: calc(16px + env(safe-area-inset-top)) 16px 32px;
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.rd-book--desktop .rd-book__hero {
    border-radius: 24px;
    padding: 24px 32px 32px;
    box-shadow: var(--shadow);
}

.rd-book__hero-bar {
    display: flex;
    justify-content: space-between;
}

.rd-book__round {
    width: 44px;
    height: 44px;
    border-radius: 22px;
    border: 0;
    background: rgba(255, 255, 255, .7);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    text-decoration: none !important;
}

.rd-book__hero-body {
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.rd-book--desktop .rd-book__hero-body {
    max-width: 760px;
}

.rd-book__eyebrow {
    font-size: 12px;
    font-weight: 700;
    letter-spacing: .08em;
    text-transform: uppercase;
    opacity: .75;
}

.rd-book__desc {
    margin: 0;
    font-size: 16px;
    line-height: 22px;
    font-weight: 500;
    opacity: .85;
}

.rd-book__desc--small {
    font-size: 14px;
}

.rd-book__people {
    display: flex;
    align-items: center;
    gap: 10px;
}

.rd-book__avatar {
    width: 32px;
    height: 32px;
    border-radius: 16px;
    background: var(--inverse);
    color: var(--on-inverse);
    font-size: 12px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 2px solid;
}

.rd-book__avatar:nth-child(2n) {
    background: #7C4A1E;
    color: #fff;
}

.rd-book__people-text {
    font-size: 14px;
    font-weight: 500;
}

.rd-book__hero-add {
    align-self: flex-start;
}

.rd-book__content {
    padding: 24px 16px 0;
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.rd-book--desktop .rd-book__content {
    padding: 32px 0 0;
}

.rd-book--desktop .rd-book__sort {
    max-width: 480px;
}

.rd-book__list {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
}

.rd-book--desktop .rd-book__list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
}

.rd-book__skeleton {
    height: 84px;
    border-radius: 20px;
    background: var(--surface2);
}

.rd-book__bottom {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
    background: var(--nav-bg);
    backdrop-filter: blur(16px);
    border-top: 1px solid var(--line);
    z-index: 5;
}

.rd-book__bottom-btn {
    width: 100%;
    min-height: 52px;
    border-radius: 18px;
    border: 0;
    background: var(--accent);
    color: #fff;
    font-size: 16px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    cursor: pointer;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .25);
}

.rd-book__bottom-btn:focus-visible {
    outline: 2px solid var(--accent-ink);
    outline-offset: 2px;
}
</style>
