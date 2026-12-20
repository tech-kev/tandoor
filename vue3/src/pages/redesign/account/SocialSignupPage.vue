<template>
    <rd-auth-layout back :title="$t('Login')" :subtitle="loading ? $t('rd_SocialSignupChecking') : $t('rd_SocialSignupFailed')">
        <div v-if="loading" class="rd-social__wait" role="status" :aria-label="$t('rd_SocialSignupChecking')">
            <v-progress-circular indeterminate color="primary" :size="40" :width="3"></v-progress-circular>
        </div>

        <template v-else>
            <div class="rd-auth-alert" role="alert">
                <rd-icon name="alert" :size="20"></rd-icon>
                <span>{{ $t('GenericSocialSignupError') }}</span>
            </div>
            <router-link :to="{name: 'LoginPage'}" class="rd-auth-btn rd-auth-btn--primary">{{ $t('rd_BackToLogin') }}</router-link>
        </template>
    </rd-auth-layout>
</template>

<script setup lang="ts">
/**
 * Redesign der Social-Signup-Fehlerseite. Logik unverändert aus pages/account/SocialSignupPage.vue übernommen.
 */
import {AuthenticationCurrentSessionApi} from "@/authapi";
import {onMounted, ref} from "vue";
import {useRouter} from "vue-router";
import RdAuthLayout from "@/components/redesign/account/RdAuthLayout.vue";
import RdIcon from "@/components/redesign/RdIcon.vue";

const router = useRouter()

const loading = ref(true)

onMounted(() => {
    authStatus()
})

function authStatus() {
    // siehe pages/account/SocialSignupPage.vue: angemeldet → Startseite, sonst Fehlerhinweis
    let authenticationCurrentSessionApi = new AuthenticationCurrentSessionApi();
    authenticationCurrentSessionApi.allauthClientV1AuthSessionGet({client: "browser"}).then((response) => {
        if (response.meta.isAuthenticated) {
            router.push({name: 'StartPage'})
        }
    }).catch((error) => {
        console.log(error);
    }).finally(() => {
        setTimeout(() => {
            loading.value = false
        }, 400)
    })
}
</script>

<style scoped>
.rd-social__wait {
    display: flex;
    justify-content: center;
    padding: 16px 0;
}
</style>
