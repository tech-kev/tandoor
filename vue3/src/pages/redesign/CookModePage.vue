<template>
    <!-- Kochmodus: Vollbild, unabhängig vom Theme immer dunkel (Farben aus design-tokens.json → cookMode) -->
    <v-theme-provider theme="dark">
        <div class="rd-root rd-cook" @keydown="onKeydown" tabindex="-1" ref="rootEl">
            <div class="rd-cook__inner">
                <header class="rd-cook__top">
                    <div class="rd-cook__bar">
                        <router-link :to="recipeRoute" class="rd-cook__round rd-focus" :aria-label="$t('rd_CloseCookMode')" :title="$t('rd_CloseCookMode')">
                            <rd-icon name="x" :size="20" :stroke-width="2.2"></rd-icon>
                        </router-link>
                        <span class="rd-cook__heading">{{ headerTitle }}</span>
                        <span class="rd-cook__round" role="img" :aria-label="wakeActive ? $t('rd_ScreenStaysOn') : $t('rd_ScreenMayTurnOff')"
                              :title="wakeActive ? $t('rd_ScreenStaysOn') : $t('rd_ScreenMayTurnOff')">
                            <rd-icon name="sun" :size="20" :class="wakeActive ? 'rd-cook__wake--on' : 'rd-cook__wake--off'"></rd-icon>
                        </span>
                    </div>
                    <nav class="rd-cook__progress" v-if="pages.length > 0" :aria-label="$t('rd_CookModeProgress')"
                         :style="{gridTemplateColumns: `repeat(${pages.length}, minmax(0, 1fr))`}">
                        <button v-for="(p, i) in pages" :key="p.key" type="button" class="rd-cook__seg rd-focus" @click="go(i)"
                                :aria-label="$t('rd_GoToStep', {n: i + 1})" :aria-current="i == index ? 'step' : undefined">
                            <span :class="{'rd-cook__seg-fill': i <= index || finished}"></span>
                        </button>
                    </nav>
                    <!-- läuft ein Timer in einem anderen Schritt, bleibt er hier sichtbar -->
                    <div class="rd-cook__pills" v-if="otherRunningTimers.length > 0">
                        <button v-for="o in otherRunningTimers" :key="o.index" type="button" class="rd-cook__pill rd-focus" @click="go(o.index)"
                                :aria-label="$t('rd_GoToStep', {n: o.index + 1})">
                            <rd-icon name="timer" :size="14"></rd-icon>
                            {{ o.title }} · <span class="rd-num">{{ formatClock(o.remaining) }}</span>
                        </button>
                    </div>
                </header>

                <!-- Laden -->
                <div class="rd-cook__body rd-cook__center" v-if="!loaded">
                    <v-progress-circular indeterminate color="#EA580C"></v-progress-circular>
                </div>

                <!-- keine Schritte -->
                <div class="rd-cook__body rd-cook__center" v-else-if="pages.length == 0">
                    <p class="rd-cook__text">{{ $t('rd_NoSteps') }}</p>
                </div>

                <!-- Schritt -->
                <template v-else-if="!finished">
                    <main class="rd-cook__body" @touchstart.passive="onTouchStart" @touchend.passive="onTouchEnd">
                        <div class="rd-cook__step-head" aria-live="polite">
                            <span class="rd-cook__kicker">
                                {{ $t('rd_StepOf', {n: index + 1, total: pages.length}) }}<template v-if="current.kicker"> · {{ current.kicker }}</template>
                            </span>
                            <h1 class="rd-cook__title">{{ current.title }}</h1>
                        </div>

                        <div class="rd-cook__text" v-if="current.step.instructionsMarkdown">
                            <instructions :key="current.key" :instructions_html="current.step.instructionsMarkdown" :ingredient_factor="factor"></instructions>
                        </div>

                        <div class="rd-cook__ings" v-if="currentIngredients.length > 0">
                            <span class="rd-cook__label">{{ $t('rd_ForThisStep') }}</span>
                            <div class="rd-cook__chips">
                                <span class="rd-cook__chip" v-for="c in currentIngredients" :key="c.key">
                                    <b v-html="c.amount" v-if="c.amount"></b> {{ c.name }}<span class="rd-cook__chip-note" v-if="c.note">, {{ c.note }}</span>
                                </span>
                            </div>
                        </div>

                        <img v-if="current.step.file && current.step.file.preview" :src="current.step.file.preview" alt="" class="rd-cook__img">

                        <div class="rd-cook__timer" v-if="currentTimer" :class="{'rd-cook__timer--done': currentTimer.finished}">
                            <div class="rd-cook__timer-text">
                                <span class="rd-cook__label">{{ currentTimer.finished ? $t('rd_TimerDone') : $t('rd_Timer') }}</span>
                                <span class="rd-cook__clock rd-num" role="timer" aria-live="off">{{ formatClock(currentTimer.remaining) }}</span>
                            </div>
                            <div class="rd-cook__timer-ctrl">
                                <button type="button" class="rd-cook__small rd-focus" v-if="currentTimer.remaining != currentTimer.total || currentTimer.running"
                                        :aria-label="$t('rd_ResetTimer')" :title="$t('rd_ResetTimer')" @click="resetTimer(index)">
                                    <rd-icon name="rotate-ccw" :size="18"></rd-icon>
                                </button>
                                <button type="button" class="rd-cook__small rd-cook__small--text rd-focus" v-if="currentTimer.running || currentTimer.finished"
                                        :aria-label="$t('rd_AddMinute')" :title="$t('rd_AddMinute')" @click="addMinute(index)">+1
                                </button>
                                <button type="button" class="rd-cook__play rd-focus" :aria-label="currentTimer.running ? $t('rd_PauseTimer') : $t('rd_StartTimer')"
                                        @click="toggleTimer(index)" v-if="!currentTimer.finished">
                                    <rd-icon :name="currentTimer.running ? 'pause' : 'play'" :size="24" filled></rd-icon>
                                </button>
                            </div>
                        </div>
                    </main>

                    <footer class="rd-cook__foot">
                        <button type="button" class="rd-cook__prev rd-focus" :aria-label="$t('rd_PreviousStep')" :disabled="index == 0" @click="go(index - 1)">
                            <rd-icon name="chevron-left" :size="24" :stroke-width="2.2"></rd-icon>
                        </button>
                        <button type="button" class="rd-cook__next rd-focus" @click="next()">
                            {{ index == pages.length - 1 ? $t('rd_Finish') : $t('rd_NextStep') }}
                            <rd-icon name="chevron-right" :size="22" :stroke-width="2.2"></rd-icon>
                        </button>
                    </footer>
                </template>

                <!-- Ende: Bewertung + als gekocht speichern -->
                <template v-else>
                    <main class="rd-cook__body rd-cook__done">
                        <div class="rd-cook__done-icon"><rd-icon name="check" :size="44" :stroke-width="3"></rd-icon></div>
                        <h1 class="rd-cook__title rd-cook__done-title">{{ $t('rd_EnjoyYourMeal') }}</h1>
                        <p class="rd-cook__done-text">
                            {{ cookedBefore != null ? $t('rd_CookedNthTime', {n: cookedBefore + 1, name: recipe.name}) : $t('rd_HowWasIt') }}
                        </p>
                        <div class="rd-cook__stars" role="radiogroup" :aria-label="$t('Rating')" v-if="isAuthenticated">
                            <button v-for="r in 5" :key="r" type="button" role="radio" class="rd-cook__star rd-focus" :aria-checked="rating == r"
                                    :aria-label="$t('rd_RateStars', {count: r}, r)" @click="rating = (rating == r ? 0 : r)">
                                <svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" :fill="r <= rating ? '#FBBF24' : 'none'" stroke="#FBBF24" stroke-width="1.6"
                                     stroke-linejoin="round">
                                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>
                                </svg>
                            </button>
                        </div>
                    </main>
                    <footer class="rd-cook__foot rd-cook__foot--col">
                        <button type="button" class="rd-cook__next rd-focus" v-if="isAuthenticated" :disabled="saving" @click="saveCookLog()">
                            <v-progress-circular v-if="saving" indeterminate size="20" width="2"></v-progress-circular>
                            {{ $t('rd_SaveAsCooked') }}
                        </button>
                        <router-link v-else :to="recipeRoute" class="rd-cook__next rd-focus">{{ $t('rd_BackToRecipe') }}</router-link>
                        <button type="button" class="rd-cook__ghost rd-focus" @click="go(pages.length - 1)">
                            {{ $t('rd_BackToStep', {n: pages.length}) }}
                        </button>
                    </footer>
                </template>
            </div>
        </div>
    </v-theme-provider>
</template>

<script setup lang="ts">
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from "vue";
import {useRoute, useRouter} from "vue-router";
import {useI18n} from "vue-i18n";
import {useTitle, useWakeLock} from "@vueuse/core";
import {ApiApi, ApiRecipeRetrieveRequest, CookLog, Recipe, Step} from "@/openapi";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import {ErrorMessageType, PreparedMessage, useMessageStore} from "@/stores/MessageStore";
import RdIcon from "@/components/redesign/RdIcon.vue";
// @ts-ignore Instructions.vue ist eine JS-Komponente ohne Typen
import Instructions from "@/components/display/Instructions.vue";
import {
    amountUnitHtml,
    foodName,
    formatClock,
    formatServings,
    ingredientFactorFor,
    stepTitle,
    subRecipeSteps
} from "@/components/redesign/recipe/recipe_utils";

/**
 * Kochmodus (Redesign): Schritt für Schritt (Buttons, Wischen, Pfeiltasten), Zutaten des Schritts skaliert,
 * Timer je Schritt mit Signal, Wake-Lock, am Ende Bewertung und Kochprotokoll (apiCookLogCreate)
 */
const props = defineProps({
    id: {type: String, required: true},
})

const route = useRoute()
const router = useRouter()
const {t, locale} = useI18n()
const title = useTitle()
const wakeLock = useWakeLock()

const isAuthenticated = computed(() => useUserPreferenceStore().isAuthenticated)
const share = computed(() => typeof route.query.share == 'string' ? route.query.share : undefined)

const recipe = ref({} as Recipe)
const loaded = ref(false)
const rootEl = ref<HTMLElement | null>(null)

// ---------- Portionen ----------
const servings = ref(1)
const factor = computed(() => ingredientFactorFor(servings.value, recipe.value))
const headerTitle = computed(() => loaded.value ? `${recipe.value.name} · ${t('rd_ServingsShort', {count: formatServings(servings.value, locale.value)})}` : '')

const recipeRoute = computed(() => {
    const query: Record<string, string> = {servings: String(servings.value)}
    if (share.value) query.share = share.value
    return {name: 'RecipeViewPage', params: {id: props.id}, query: query}
})

// ---------- Schritte (Unterrezepte werden eingereiht) ----------
type CookPage = { key: string, step: Step, title: string, kicker: string }

const pages = computed<CookPage[]>(() => {
    if (!loaded.value) return []
    const list: CookPage[] = []
    recipe.value.steps.forEach((step, i) => {
        const hasOwnContent = (step.instructionsMarkdown ?? '').trim() != '' || step.ingredients.length > 0 || (step.time ?? 0) > 0 || !!step.file
        if (hasOwnContent || !step.stepRecipeData) {
            list.push({key: `s${step.id ?? i}`, step: step, title: stepTitle(step, i, t), kicker: ''})
        }
        subRecipeSteps(step).forEach((sub, si) => {
            list.push({key: `s${step.id ?? i}-${sub.id ?? si}`, step: sub, title: stepTitle(sub, si, t), kicker: step.stepRecipeData?.name ?? ''})
        })
    })
    return list
})

const index = ref(0)
const finished = ref(false)
const current = computed(() => pages.value[Math.min(index.value, pages.value.length - 1)])

const currentIngredients = computed(() => {
    if (!current.value) return []
    return current.value.step.ingredients.filter(i => !i.isHeader && (i.food || i.note)).map((i, idx) => ({
        key: `${i.id ?? idx}`,
        amount: amountUnitHtml(i, factor.value),
        name: i.food ? foodName(i, factor.value) : (i.note ?? ''),
        note: i.food ? (i.note ?? '') : '',
    }))
})

function go(target: number) {
    if (pages.value.length == 0) return
    finished.value = false
    index.value = Math.max(0, Math.min(pages.value.length - 1, target))
    nextTick(() => rootEl.value?.querySelector('.rd-cook__body')?.scrollTo?.({top: 0}))
}

function next() {
    if (index.value >= pages.value.length - 1) {
        finished.value = true
        loadCookedBefore()
    } else {
        go(index.value + 1)
    }
}

function prev() {
    if (finished.value) {
        go(pages.value.length - 1)
    } else if (index.value > 0) {
        go(index.value - 1)
    }
}

// Pfeiltasten (nicht in Eingabefeldern)
function onKeydown(e: KeyboardEvent) {
    const target = e.target as HTMLElement
    if (target && (target.tagName == 'INPUT' || target.tagName == 'TEXTAREA' || target.isContentEditable)) return
    if (e.key == 'ArrowRight') {
        e.preventDefault()
        if (!finished.value) next()
    } else if (e.key == 'ArrowLeft') {
        e.preventDefault()
        prev()
    }
}

// Wischen
let touchX = 0
let touchY = 0

function onTouchStart(e: TouchEvent) {
    touchX = e.changedTouches[0].clientX
    touchY = e.changedTouches[0].clientY
}

function onTouchEnd(e: TouchEvent) {
    const dx = e.changedTouches[0].clientX - touchX
    const dy = e.changedTouches[0].clientY - touchY
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        if (dx < 0) next(); else prev()
    }
}

// ---------- Timer ----------
type CookTimer = { total: number, remaining: number, running: boolean, endAt: number, finished: boolean }
const timers = ref<Record<number, CookTimer>>({})
let tickHandle: number | undefined = undefined
let audioCtx: AudioContext | null = null

function timerFor(i: number): CookTimer | undefined {
    return timers.value[i]
}

/** ein Timer je Schritt mit Zeitangabe */
watch(pages, (list) => {
    const result: Record<number, CookTimer> = {}
    list.forEach((page, i) => {
        if (page.step.time && page.step.time > 0) {
            const total = page.step.time * 60
            result[i] = {total: total, remaining: total, running: false, endAt: 0, finished: false}
        }
    })
    timers.value = result
})

const currentTimer = computed(() => (loaded.value && !finished.value) ? timerFor(index.value) : undefined)

const otherRunningTimers = computed(() => Object.entries(timers.value)
    .filter(([i, tm]) => tm.running && (Number(i) != index.value || finished.value))
    .map(([i, tm]) => ({index: Number(i), title: pages.value[Number(i)]?.title ?? '', remaining: tm.remaining})))

function ensureAudio() {
    // AudioContext muss durch eine Nutzeraktion entstehen, sonst blockiert der Browser den Ton
    try {
        if (!audioCtx) {
            const Ctx = window.AudioContext ?? (window as any).webkitAudioContext
            if (Ctx) audioCtx = new Ctx()
        }
        audioCtx?.resume()
    } catch (e) {
        audioCtx = null
    }
}

function toggleTimer(i: number) {
    const tm = timerFor(i)
    if (!tm) return
    ensureAudio()
    if (tm.running) {
        tm.remaining = Math.max(0, (tm.endAt - Date.now()) / 1000)
        tm.running = false
    } else {
        if (tm.remaining <= 0) tm.remaining = tm.total
        tm.endAt = Date.now() + tm.remaining * 1000
        tm.running = true
        tm.finished = false
    }
}

function resetTimer(i: number) {
    const tm = timerFor(i)
    if (!tm) return
    tm.running = false
    tm.finished = false
    tm.remaining = tm.total
}

function addMinute(i: number) {
    const tm = timerFor(i)
    if (!tm) return
    ensureAudio()
    if (tm.finished || tm.remaining <= 0) {
        tm.finished = false
        tm.remaining = 60
        tm.endAt = Date.now() + 60000
        tm.running = true
    } else if (tm.running) {
        tm.endAt += 60000
        tm.remaining += 60
    } else {
        tm.remaining += 60
    }
}

function tick() {
    const now = Date.now()
    for (const tm of Object.values(timers.value)) {
        if (!tm.running) continue
        tm.remaining = Math.max(0, (tm.endAt - now) / 1000)
        if (tm.remaining <= 0) {
            tm.running = false
            tm.finished = true
            signal()
        }
    }
}

/** Signal am Ende: Vibration (falls möglich) und drei kurze Töne */
function signal() {
    try {
        navigator.vibrate?.([300, 150, 300, 150, 300])
    } catch (e) {
        // nicht unterstützt
    }
    if (!audioCtx) return
    try {
        const start = audioCtx.currentTime
        for (let k = 0; k < 3; k++) {
            const osc = audioCtx.createOscillator()
            const gain = audioCtx.createGain()
            osc.type = 'sine'
            osc.frequency.value = 880
            const t0 = start + k * 0.45
            gain.gain.setValueAtTime(0.0001, t0)
            gain.gain.exponentialRampToValueAtTime(0.4, t0 + 0.02)
            gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3)
            osc.connect(gain).connect(audioCtx.destination)
            osc.start(t0)
            osc.stop(t0 + 0.32)
        }
    } catch (e) {
        // Ton ist optional
    }
}

// ---------- Ende: Bewertung + Kochprotokoll ----------
const rating = ref(0)
const saving = ref(false)
const cookedBefore = ref<number | null>(null)

function loadCookedBefore() {
    if (!isAuthenticated.value || cookedBefore.value != null) return
    const userId = useUserPreferenceStore().userSettings?.user?.id
    new ApiApi().apiCookLogList({recipe: Number(props.id), pageSize: 100}).then(r => {
        cookedBefore.value = (r.results ?? []).filter(c => userId == undefined || c.createdBy?.id == userId).length
    }).catch(() => {
        cookedBefore.value = null
    })
}

function saveCookLog() {
    saving.value = true
    const cookLog = {
        recipe: Number(props.id),
        servings: servings.value,
        rating: rating.value > 0 ? rating.value : null,
        createdAt: new Date(),
    } as CookLog
    new ApiApi().apiCookLogCreate({cookLog: cookLog}).then(() => {
        useMessageStore().addPreparedMessage(PreparedMessage.CREATE_SUCCESS)
        router.push(recipeRoute.value)
    }).catch(err => {
        useMessageStore().addError(ErrorMessageType.CREATE_ERROR, err)
    }).finally(() => {
        saving.value = false
    })
}

// ---------- Laden ----------
function loadRecipe() {
    loaded.value = false
    const params: ApiRecipeRetrieveRequest = {id: Number(props.id)}
    if (share.value) params.share = share.value
    new ApiApi().apiRecipeRetrieve(params).then(r => {
        recipe.value = r
        const q = parseFloat(String(route.query.servings ?? ''))
        servings.value = (Number.isFinite(q) && q > 0) ? q : (r.servings && r.servings > 0 ? r.servings : 1)
        title.value = r.name
        index.value = 0
        finished.value = false
        loaded.value = true
    }).catch(err => {
        useMessageStore().addError(ErrorMessageType.FETCH_ERROR, err)
    })
}

watch(() => props.id, () => loadRecipe())

const wakeActive = computed(() => wakeLock.isActive.value)

onMounted(() => {
    loadRecipe()
    wakeLock.request('screen').catch(() => {
        // nicht erlaubt oder nicht unterstützt, Anzeige zeigt das an
    })
    tickHandle = window.setInterval(tick, 250)
    rootEl.value?.focus()
})

onBeforeUnmount(() => {
    if (tickHandle != undefined) window.clearInterval(tickHandle)
    wakeLock.release()
    audioCtx?.close().catch(() => {
    })
})
</script>

<style scoped>
.rd-cook {
    position: fixed;
    inset: 0;
    z-index: 1010;
    background: #161614;
    color: #F5F5F4;
    display: flex;
    justify-content: center;
    outline: none;
}

.rd-cook__inner {
    width: 100%;
    max-width: 760px;
    height: 100%;
    display: flex;
    flex-direction: column;
}

.rd-cook__top {
    padding: calc(16px + env(safe-area-inset-top)) 16px 0;
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.rd-cook__bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
}

.rd-cook__round {
    width: 44px;
    height: 44px;
    border-radius: 22px;
    background: #2A2A27;
    color: #F5F5F4 !important;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    text-decoration: none !important;
}

.rd-cook__heading {
    flex: 1;
    min-width: 0;
    text-align: center;
    font-size: 14px;
    font-weight: 700;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.rd-cook__wake--on {
    color: #FBBF24;
}

.rd-cook__wake--off {
    color: #78716C;
}

.rd-cook__progress {
    display: grid;
    gap: 6px;
    padding: 0 8px;
}

.rd-cook__seg {
    height: 20px;
    border: 0;
    background: none;
    padding: 0;
    display: flex;
    align-items: center;
    cursor: pointer;
}

.rd-cook__seg span {
    display: block;
    width: 100%;
    height: 4px;
    border-radius: 2px;
    background: #3A3A36;
}

.rd-cook__seg span.rd-cook__seg-fill {
    background: #EA580C;
}

.rd-cook__pills {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding: 0 8px;
}

.rd-cook__pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 36px;
    padding: 0 12px;
    border: 0;
    border-radius: 999px;
    background: #22221F;
    color: #FBBF24;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
}

.rd-cook__body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    scrollbar-width: none;
    display: flex;
    flex-direction: column;
    padding: 32px 24px 16px;
    gap: 24px;
}

.rd-cook__center {
    align-items: center;
    justify-content: center;
}

.rd-cook__step-head {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.rd-cook__kicker {
    font-size: 14px;
    font-weight: 700;
    color: #FB923C;
}

.rd-cook__title {
    margin: 0;
    font-size: 32px;
    line-height: 38px;
    font-weight: 700;
    letter-spacing: -0.02em;
    overflow-wrap: anywhere;
}

.rd-cook__text {
    margin: 0;
    font-size: 22px;
    line-height: 32px;
    font-weight: 500;
    color: #E7E5E4;
    overflow-wrap: anywhere;
}

.rd-cook__text :deep(p) {
    margin: 0 0 12px;
    padding: 0;
}

.rd-cook__text :deep(> div > :last-child) {
    margin-bottom: 0;
}

.rd-cook__text :deep(a) {
    color: #FDBA74;
}

.rd-cook__text :deep(img) {
    max-width: 100%;
    border-radius: 16px;
}

.rd-cook__ings {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.rd-cook__label {
    font-size: 12px;
    font-weight: 700;
    letter-spacing: .08em;
    text-transform: uppercase;
    color: #A8A29E;
}

.rd-cook__chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.rd-cook__chip {
    font-size: 16px;
    font-weight: 500;
    background: #2A2A27;
    padding: 8px 12px;
    border-radius: 12px;
}

.rd-cook__chip b {
    font-weight: 700;
    color: #FDBA74;
}

.rd-cook__chip-note {
    color: #A8A29E;
}

.rd-cook__img {
    max-width: 100%;
    border-radius: 16px;
}

.rd-cook__timer {
    background: #22221F;
    border: 1px solid #33332F;
    border-radius: 24px;
    padding: 16px 16px 16px 24px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
}

.rd-cook__timer--done {
    border-color: #EA580C;
    box-shadow: 0 0 0 4px rgba(234, 88, 12, .25);
}

.rd-cook__timer--done .rd-cook__label {
    color: #FB923C;
}

.rd-cook__timer-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.rd-cook__clock {
    font-size: 40px;
    line-height: 48px;
    font-weight: 700;
    letter-spacing: -0.02em;
}

.rd-cook__timer-ctrl {
    display: flex;
    align-items: center;
    gap: 8px;
}

.rd-cook__small {
    width: 44px;
    height: 44px;
    border-radius: 22px;
    border: 0;
    background: #2A2A27;
    color: #F5F5F4;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
}

.rd-cook__small--text {
    font-size: 14px;
    font-weight: 700;
}

.rd-cook__play {
    width: 64px;
    height: 64px;
    border-radius: 32px;
    border: 0;
    background: #FBBF24;
    color: #161614;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
}

.rd-cook__foot {
    padding: 16px 16px calc(32px + env(safe-area-inset-bottom));
    display: flex;
    gap: 12px;
}

.rd-cook__foot--col {
    flex-direction: column;
    gap: 8px;
}

.rd-cook__prev {
    width: 72px;
    height: 64px;
    border-radius: 20px;
    border: 0;
    background: #2A2A27;
    color: #F5F5F4;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
}

.rd-cook__prev:disabled {
    opacity: .4;
    cursor: default;
}

.rd-cook__next {
    flex: 1;
    min-height: 64px;
    border-radius: 20px;
    border: 0;
    background: #EA580C;
    color: #fff !important;
    font-size: 18px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    cursor: pointer;
    text-decoration: none !important;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .25);
}

.rd-cook__next:disabled {
    opacity: .7;
}

.rd-cook__ghost {
    min-height: 48px;
    border: 0;
    background: none;
    color: #D6D3D1;
    font-size: 15px;
    font-weight: 700;
    cursor: pointer;
}

.rd-cook__done {
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 16px;
    padding: 0 32px;
}

.rd-cook__done-icon {
    width: 96px;
    height: 96px;
    border-radius: 48px;
    background: #3F6212;
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 0 0 12px rgba(63, 98, 18, .25), 0 0 48px rgba(132, 204, 22, .35);
}

.rd-cook__done-title {
    margin-top: 8px;
}

.rd-cook__done-text {
    margin: 0;
    font-size: 16px;
    line-height: 24px;
    font-weight: 500;
    color: #D6D3D1;
}

.rd-cook__stars {
    display: flex;
    gap: 4px;
}

.rd-cook__star {
    width: 48px;
    height: 48px;
    border: 0;
    background: none;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
}

.rd-cook :focus-visible {
    outline: 2px solid #FB923C;
    outline-offset: 2px;
}

@media (min-width: 1280px) {
    .rd-cook__top {
        padding-top: 24px;
    }

    .rd-cook__body {
        padding: 48px 24px 16px;
    }

    .rd-cook__title {
        font-size: 44px;
        line-height: 50px;
    }

    .rd-cook__text {
        font-size: 24px;
        line-height: 36px;
    }
}
</style>
