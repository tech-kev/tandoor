<template>
    <rd-auth-layout :title="$t('rd_EmailConfirmTitle')" :subtitle="invalidToken ? $t('rd_EmailConfirmInvalid') : $t('EmailConfirmWait')">
        <!-- Bestätigung läuft / allgemeiner Fehler -->
        <template v-if="!invalidToken">
            <div v-if="loading" class="rd-confirm__wait" role="status" :aria-label="$t('EmailConfirmWait')">
                <v-progress-circular indeterminate color="primary" :size="40" :width="3"></v-progress-circular>
            </div>

            <div v-if="generalError" class="rd-auth-alert" role="alert">
                <rd-icon name="alert" :size="20"></rd-icon>
                <span>{{ generalError }}</span>
            </div>
        </template>

        <!-- ungültiger oder abgelaufener Link -->
        <template v-if="invalidToken">
            <div class="rd-auth-alert" role="alert">
                <rd-icon name="alert" :size="20"></rd-icon>
                <span>{{ invalidToken }}</span>
            </div>
            <div class="rd-confirm__help">
                <p class="rd-auth-text">{{ $t('EmailConfirmFail1') }}</p>
                <p class="rd-auth-text">{{ $t('EmailConfirmFail2') }}</p>
                <p class="rd-auth-text">{{ $t('EmailConfirmFail3') }}</p>
            </div>
        </template>

        <div v-if="invalidToken || !loading" class="rd-auth-stack">
            <router-link :to="{name: 'LoginPage'}" class="rd-auth-btn rd-auth-btn--primary">{{ $t('Login') }}</router-link>
            <router-link :to="{name: 'PasswordResetPage'}" class="rd-auth-btn rd-auth-btn--outline">{{ $t('rd_PasswordResetTitle') }}</router-link>
        </div>
    </rd-auth-layout>
</template>

<script setup lang="ts">
/**
 * Redesign der E-Mail-Bestätigung. Logik unverändert aus pages/account/EmailConfirmPage.vue übernommen.
 */
import {onMounted, ref} from "vue";
import {AuthenticationAccountApi} from "@/authapi";
import {ErrorMessageType, PreparedMessage, useMessageStore} from "@/stores/MessageStore.ts";
import {useRouter} from "vue-router";
import {useI18n} from "vue-i18n";
import {useRouteQuery} from "@vueuse/router";
import RdAuthLayout from "@/components/redesign/account/RdAuthLayout.vue";
import RdIcon from "@/components/redesign/RdIcon.vue";

const router = useRouter()
const {t} = useI18n()

const invalidToken = ref('')
const generalError = ref('')

const loading = ref(false)

const key = useRouteQuery("key")

onMounted(() => {
    confirmEmail()
})

function confirmEmail() {
    let authenticationAccountApi = new AuthenticationAccountApi()

    loading.value = true
    authenticationAccountApi.allauthClientV1AuthEmailVerifyPost({client: "browser", verifyEmail: {key: key.value as string}}).then(r => {
        if (r.meta.isAuthenticated) {
            // this does not trigger because the response status is 401 and triggers the error block
            // leaving this in in case there is any case I missed
            router.push({name: 'StartPage'})
        } else {
            router.push({name: 'LoginPage'})
        }
    }).catch(err => {
        try {
            err.response.json().then((responseJson: any) => {
                if (responseJson.status == 429) {
                    useMessageStore().addPreparedMessage(PreparedMessage.RATE_LIMIT)
                } else if (responseJson.status == 401) {
                    if (responseJson.meta.isAuthenticated) {
                        router.push({name: 'StartPage'})
                    } else {
                        router.push({name: 'LoginPage'})
                    }
                } else if (responseJson.status == 400 && responseJson.errors[0].code == "invalid_or_expired_key") {
                    invalidToken.value = responseJson.errors[0].message
                } else if (responseJson.status == 400) {
                    try {
                        responseJson.errors.forEach((error: any) => {
                            generalError.value += error.message + "\n"
                        })
                    } catch (e) {
                        useMessageStore().addError(ErrorMessageType.UPDATE_ERROR, err)
                    }

                } else {
                    useMessageStore().addError(ErrorMessageType.UPDATE_ERROR, err)
                }
            })
        } catch (e) {
            console.error(e)
            useMessageStore().addError(ErrorMessageType.UPDATE_ERROR, err)
        }

    }).finally(() => {
        loading.value = false
    })
}
</script>

<style scoped>
.rd-confirm__wait {
    display: flex;
    justify-content: center;
    padding: 16px 0;
}

.rd-confirm__help {
    display: flex;
    flex-direction: column;
    gap: 12px;
}
</style>
