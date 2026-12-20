<template>
    <button type="button" class="rd-avatar-btn rd-focus" :style="{width: `${size}px`, height: `${size}px`, fontSize: `${Math.round(size * 0.38)}px`}"
            :aria-label="$t('rd_UserMenu')">
        {{ initial }}
        <v-menu activator="parent" location="bottom end" :offset="8" max-height="80vh">
            <v-list density="compact" class="rd-user-menu" nav>
                <menu-user-info></menu-user-info>
                <v-divider class="mb-1"></v-divider>

                <v-list-item prepend-icon="$create" :to="{name: 'ModelEditPage', params: {model: 'recipe'}}" :title="$t('Create Recipe')"></v-list-item>
                <v-list-item prepend-icon="$import" :to="{name: 'RecipeImportPage', params: {}}" :title="$t('Import Recipe')"></v-list-item>
                <v-divider class="my-1"></v-divider>

                <!-- former navigation drawer entries that are not part of the main navigation -->
                <component :is="item.component" :="item" :key="item.title" v-for="item in moreNavigation"></component>
                <!-- page specific entries (e.g. meal plan tools) -->
                <navigation-drawer-context-menu></navigation-drawer-context-menu>
                <v-divider class="my-1"></v-divider>

                <component :is="item.component" :="item" :key="item.title" v-for="item in useNavigation().getUserNavigation()"></component>
                <v-list-item prepend-icon="fa-solid fa-heart" link>
                    Tandoor {{ useUserPreferenceStore().serverSettings.version }}
                    <help-dialog></help-dialog>
                </v-list-item>
                <v-list-item prepend-icon="fa-solid fa-arrow-right-from-bracket" @click="logout()" :title="$t('Logout')"></v-list-item>
            </v-list>
        </v-menu>
    </button>
</template>

<script setup lang="ts">
import {computed} from "vue";
import {useRouter} from "vue-router";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import {useNavigation} from "@/composables/useNavigation";
import MenuUserInfo from "@/components/display/MenuUserInfo.vue";
import NavigationDrawerContextMenu from "@/components/display/NavigationDrawerContextMenu.vue";
import HelpDialog from "@/components/dialogs/HelpDialog.vue";
import {AuthenticationCurrentSessionApi} from "@/authapi";

/**
 * Avatar-Button mit dem Benutzermenü. Enthält alles, was früher in Drawer, Bottom-Sheet und Avatar-Menü stand,
 * außer den Zielen der Hauptnavigation (`exclude`).
 */
const props = withDefaults(defineProps<{
    size?: number,
    /** route names already reachable through the main navigation */
    exclude?: string[],
}>(), {
    size: 40,
    exclude: () => [],
})

const router = useRouter()

const initial = computed(() => useUserPreferenceStore().userSettings.user?.displayName?.charAt(0)?.toUpperCase() ?? '?')

const moreNavigation = computed(() => {
    return useNavigation().getNavigationDrawer().filter(item => {
        const name = (item as any).to?.name
        return !(name && (name == 'StartPage' || name == 'RecipeImportPage' || props.exclude.includes(name)))
    })
})

function logout() {
    new AuthenticationCurrentSessionApi().allauthClientV1AuthSessionDelete({client: "browser"}).catch(() => {
    }).finally(() => {
        useUserPreferenceStore().isAuthenticated = false
        router.push({name: 'LoginPage'})
    })
}
</script>

<style scoped>
.rd-avatar-btn {
    border: 0;
    border-radius: 999px;
    background: var(--inverse);
    color: var(--on-inverse);
    font-family: inherit;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex: none;
    min-width: 40px;
    min-height: 40px;
}

.rd-user-menu {
    min-width: 260px;
}
</style>
