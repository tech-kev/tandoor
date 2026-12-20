<template>
    <v-bottom-navigation :height="64" class="rd-bottom-nav d-print-none" :aria-label="$t('rd_MainNavigation')" tag="nav">
        <div class="rd-root rd-bottom-nav__grid">
            <router-link v-for="item in items" :key="item.name" :to="{name: item.name}" class="rd-bottom-nav__item rd-focus"
                         :class="{'rd-bottom-nav__item--active': item.active}" :aria-current="item.active ? 'page' : undefined">
                <span class="rd-bottom-nav__icon">
                    <rd-icon :name="item.icon" :size="24"></rd-icon>
                    <span v-if="item.badge" class="rd-bottom-nav__badge rd-num" :aria-label="$t('rd_OpenItems', {count: item.badge})">{{ item.badge > 99 ? '99+' : item.badge }}</span>
                </span>
                {{ item.title }}
            </router-link>
        </div>
    </v-bottom-navigation>
</template>

<script setup lang="ts">
import {computed, onMounted} from "vue";
import {useRoute} from "vue-router";
import {useI18n} from "vue-i18n";
import RdIcon from "@/components/redesign/RdIcon.vue";
import {activeMainSection} from "@/components/redesign/shell/navigation";
import {useShoppingStore} from "@/stores/ShoppingStore";

/**
 * mobile Tab-Leiste: Rezepte, Suche, Plan, Einkauf (Badge = offene Lebensmittel der Einkaufsliste)
 */
const route = useRoute()
const {t} = useI18n()

onMounted(() => {
    // load shopping list once so the badge can show the number of open items
    if (!useShoppingStore().initialized && !useShoppingStore().currentlyUpdating) {
        useShoppingStore().refreshFromAPI()
    }
})

const items = computed(() => {
    const section = activeMainSection(route)
    return [
        {name: 'StartPage', title: t('rd_NavRecipes'), icon: 'home', active: section == 'recipes', badge: 0},
        {name: 'SearchPage', title: t('rd_NavSearch'), icon: 'search', active: section == 'search', badge: 0},
        {name: 'MealPlanPage', title: t('rd_Plan'), icon: 'calendar', active: section == 'mealplan', badge: 0},
        {name: 'ShoppingListPage', title: t('rd_Shopping'), icon: 'cart', active: section == 'shopping', badge: useShoppingStore().totalFoods},
    ]
})
</script>

<style scoped>
.rd-bottom-nav {
    background: var(--nav-bg) !important;
    backdrop-filter: blur(16px);
    border-top: 1px solid var(--line);
    box-shadow: none !important;
    height: calc(64px + env(safe-area-inset-bottom)) !important;
    padding-bottom: env(safe-area-inset-bottom);
}

.rd-bottom-nav__grid {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    padding: 6px 8px;
}

.rd-bottom-nav__item {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-height: 52px;
    border-radius: 14px;
    font-size: 12px;
    font-weight: 500;
    color: var(--ink2) !important;
    text-decoration: none !important;
}

.rd-bottom-nav__item:hover {
    opacity: 1;
}

.rd-bottom-nav__item--active {
    color: var(--accent-ink) !important;
    font-weight: 700;
}

.rd-bottom-nav__icon {
    position: relative;
    display: flex;
}

.rd-bottom-nav__badge {
    position: absolute;
    top: -6px;
    left: 50%;
    margin-left: 6px;
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    border-radius: 9px;
    background: var(--accent);
    color: #fff;
    font-size: 11px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
}
</style>
