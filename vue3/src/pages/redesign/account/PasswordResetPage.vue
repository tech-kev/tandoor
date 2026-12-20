<template>
    <rd-auth-layout back :title="$t('rd_PasswordResetTitle')" :subtitle="key ? $t('rd_PasswordResetNewHint') : $t('rd_PasswordResetRequestHint')">
        <!-- Link anfordern -->
        <form v-if="!key" class="rd-auth-form" novalidate @submit.prevent="requestResetLink()">
            <rd-auth-field :label="$t('Email')" type="email" inputmode="email" autocomplete="email" v-model="email" :disabled="loading" required
                           @enter="requestResetLink()"></rd-auth-field>

            <button type="button" class="rd-auth-btn rd-auth-btn--primary" :disabled="loading" @click="requestResetLink()">
                <v-progress-circular v-if="loading" indeterminate :size="20" :width="2"></v-progress-circular>
                <template v-else>{{ $t('Send') }}</template>
            </button>
        </form>

        <!-- neues Passwort setzen -->
        <form v-if="key" class="rd-auth-form" novalidate @submit.prevent="resetPassword()">
            <rd-auth-field type="password" autofocus autocomplete="new-password" :label="$t('NewPassword')" v-model="newPassword1" :disabled="loading"></rd-auth-field>
            <rd-auth-field type="password" autocomplete="new-password" :label="$t('RepeatNewPassword')" v-model="newPassword2" :disabled="loading"
                           @enter="resetPassword()"></rd-auth-field>

            <button type="button" class="rd-auth-btn rd-auth-btn--primary" :disabled="loading" @click="resetPassword()">
                <v-progress-circular v-if="loading" indeterminate :size="20" :width="2"></v-progress-circular>
                <template v-else>{{ $t('rd_PasswordResetTitle') }}</template>
            </button>
        </form>

        <template #footer>
            <p class="rd-auth-note">
                <router-link :to="{name: 'LoginPage'}" class="rd-auth-link">{{ $t('rd_BackToLogin') }}</router-link>
            </p>
        </template>
    </rd-auth-layout>
</template>

<script setup lang="ts">
/**
 * Redesign „Passwort zurücksetzen“ (Link anfordern bzw. mit `key` neues Passwort setzen).
 * Logik unverändert aus pages/account/PasswordResetPage.vue übernommen.
 */
import {ref} from "vue";
import {AuthenticationPasswordResetApi} from "@/authapi";
import {ErrorMessageType, MessageType, PreparedMessage, useMessageStore} from "@/stores/MessageStore.ts";
import {useRouter} from "vue-router";
import {useI18n} from "vue-i18n";
import {useRouteQuery} from "@vueuse/router";
import RdAuthLayout from "@/components/redesign/account/RdAuthLayout.vue";
import RdAuthField from "@/components/redesign/account/RdAuthField.vue";

const router = useRouter()
const {t} = useI18n()

const loading = ref(false)

const key = useRouteQuery("key")

let newPassword1 = ref('')
let newPassword2 = ref('')

const email = ref('')

function requestResetLink() {
    let authenticationPasswordResetApi = new AuthenticationPasswordResetApi()
    loading.value = true

    authenticationPasswordResetApi.allauthClientV1AuthPasswordRequestPost({client: "browser", requestPassword: {email: email.value}}).then(r => {
        console.log(r)
        useMessageStore().addPreparedMessage(PreparedMessage.CREATE_SUCCESS)
    }).catch(err => {
        err.response.json().then((responseJson: any) => {
            if (responseJson.status == 429) {
                useMessageStore().addPreparedMessage(PreparedMessage.RATE_LIMIT)
            } else {
                let message = ''
                responseJson.errors.forEach((error: any) => {
                    message += error.message + ' (' + error.param + ')\n'
                })
                useMessageStore().addMessage(MessageType.ERROR, {title: t('UPDATE_ERROR'), text: message}, 7000, responseJson)
            }
        })
    }).finally(() => {
        loading.value = false
    })
}

function resetPassword() {
    const authenticationPasswordResetApi = new AuthenticationPasswordResetApi()

    if (newPassword1.value == newPassword2.value) {
        loading.value = true

        authenticationPasswordResetApi.allauthClientV1AuthPasswordResetPost({client: "browser", resetPassword: {key: key.value as string, password: newPassword1.value}}).then(r => {
            if (r.meta.isAuthenticated) {
                // this does not trigger because the response status is 401 and triggers the error block
                // leaving this in in case there is any case I missed
                router.push({name: 'StartPage'})
            } else {
                router.push({name: 'LoginPage'})
            }
        }).catch(err => {
            if (err.response.status == 401) {
                // 401 indicates successfull reset but no automatic login configured
                router.push({name: 'LoginPage'})
            } else {
                useMessageStore().addError(ErrorMessageType.UPDATE_ERROR, err)
            }
        }).finally(() => {
            loading.value = false
        })
    } else {
        useMessageStore().addPreparedMessage(PreparedMessage.PASSWORDS_DONT_MATCH)
    }
}
</script>
