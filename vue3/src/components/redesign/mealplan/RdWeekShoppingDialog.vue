<template>
    <component :is="lgAndUp ? VDialog : VBottomSheet" v-model="open" :max-width="lgAndUp ? 560 : undefined" scrollable>
        <div class="rd-root rd-week-shop">
            <div class="rd-week-shop__head">
                <h2 class="rd-section-title">{{ $t('rd_WeekToShopping') }}</h2>
                <button type="button" class="rd-icon-btn rd-focus rd-week-shop__close" :aria-label="$t('Close')" @click="open = false">
                    <rd-icon name="x"></rd-icon>
                </button>
            </div>
            <p class="rd-meta rd-week-shop__hint">{{ recipePlans.length ? $t('rd_WeekShoppingHint') : $t('rd_WeekNoRecipes') }}</p>

            <ul class="rd-week-shop__list">
                <li v-for="p in recipePlans" :key="p.id" class="rd-week-shop__row">
                    <span class="rd-week-shop__photo rd-photo" :style="{background: photoTint(p.recipe!.id)}">
                        <img v-if="p.recipe!.image" :src="p.recipe!.image" alt="" loading="lazy">
                        <span v-else aria-hidden="true">{{ p.recipe!.name.charAt(0).toUpperCase() }}</span>
                    </span>
                    <span class="rd-week-shop__text">
                        <span class="rd-week-shop__name">{{ planTitle(p) }}</span>
                        <span class="rd-week-shop__meta">{{ dayLabel(p) }} · {{ p.mealType?.name }}</span>
                    </span>
                    <span v-if="p.shopping" class="rd-chip rd-chip--green">
                        <rd-icon name="check" :size="14" :stroke-width="3"></rd-icon>{{ $t('rd_OnShoppingListShort') }}
                    </span>
                    <button v-else type="button" class="rd-btn rd-btn--soft rd-week-shop__add" :aria-label="$t('rd_AddNamedToShopping', {name: planTitle(p)})">
                        <rd-icon name="plus" :size="16" :stroke-width="2.5"></rd-icon>{{ $t('Add') }}
                        <!-- bestehender Dialog: Zutaten wählen, Portionen, Einkaufslisten; verknüpft den Einkauf mit dem Plan-Eintrag -->
                        <add-to-shopping-dialog :recipe="p.recipe!" :meal-plan="p" @created="onCreated(p)"></add-to-shopping-dialog>
                    </button>
                </li>
            </ul>

            <router-link :to="{name: 'ShoppingListPage'}" class="rd-btn rd-btn--outline rd-week-shop__link">
                <rd-icon name="cart" :size="18"></rd-icon>{{ $t('rd_FullShoppingList') }}
            </router-link>
        </div>
    </component>
</template>

<script setup lang="ts">
import {computed, PropType} from "vue";
import {useDisplay} from "vuetify";
import {VBottomSheet, VDialog} from "vuetify/components";
import {useI18n} from "vue-i18n";
import {DateTime} from "luxon";
import {MealPlan} from "@/openapi";
import RdIcon from "@/components/redesign/RdIcon.vue";
import AddToShoppingDialog from "@/components/dialogs/AddToShoppingDialog.vue";
import {useShoppingStore} from "@/stores/ShoppingStore";
import {photoTint, planTitle} from "@/components/redesign/mealplan/mealPlanUtils";

/**
 * „Zutaten der Woche auf die Einkaufsliste“: listet die Rezepte der Woche; noch nicht eingekaufte lassen sich
 * einzeln über den bestehenden AddToShoppingDialog (mit Bezug zum Plan-Eintrag) hinzufügen.
 */
const props = defineProps({
    plans: {type: Array as PropType<MealPlan[]>, required: true},
})

const open = defineModel<boolean>({default: false})

const {lgAndUp} = useDisplay()
const {locale} = useI18n()

const recipePlans = computed(() => props.plans.filter(p => p.recipe != null)
    .sort((a, b) => a.fromDate.getTime() - b.fromDate.getTime() || (a.mealType?.order ?? 0) - (b.mealType?.order ?? 0)))

function dayLabel(p: MealPlan) {
    return DateTime.fromJSDate(p.fromDate).setLocale(locale.value).toLocaleString({weekday: 'short', day: 'numeric', month: 'short'})
}

function onCreated(p: MealPlan) {
    Object.assign(p, {shopping: true})
    useShoppingStore().refreshFromAPI()
}
</script>

<style scoped>
.rd-week-shop {
    background: var(--surface);
    border-radius: 24px;
    padding: 20px 24px 24px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    max-height: 85vh;
    overflow-y: auto;
}

.v-bottom-sheet .rd-week-shop {
    border-radius: 24px 24px 0 0;
}

.rd-week-shop__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
}

.rd-week-shop__close {
    background: transparent;
    margin-right: -10px;
}

.rd-week-shop__hint {
    margin: 0;
}

.rd-week-shop__list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.rd-week-shop__row {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 56px;
}

.rd-week-shop__photo {
    width: 44px;
    height: 44px;
    border-radius: 12px;
    flex-shrink: 0;
    font-size: 16px;
    font-weight: 700;
    color: #7C4A1E;
}

.rd-week-shop__text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.rd-week-shop__name {
    font-size: 15px;
    font-weight: 700;
    overflow-wrap: break-word;
}

.rd-week-shop__meta {
    font-size: 13px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-week-shop__add {
    padding: 0 14px;
    font-size: 14px;
    flex-shrink: 0;
}

.rd-week-shop__link {
    margin-top: 8px;
    width: 100%;
}
</style>
