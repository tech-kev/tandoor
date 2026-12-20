<template>
    <rd-auth-layout back :title="$t('SignUp')" :subtitle="$t('rd_SignUpSubtitle')">
        <form v-if="!awaitingEmailConfirmation" class="rd-auth-form" novalidate @submit.prevent="createAccount()">
            <div v-if="generalError" class="rd-auth-alert" role="alert">
                <rd-icon name="alert" :size="20"></rd-icon>
                <span>{{ generalError }}</span>
            </div>

            <rd-auth-field :label="$t('Email')" type="email" inputmode="email" autocomplete="email" v-model="email" :error="emailError"></rd-auth-field>
            <rd-auth-field :label="$t('Username')" autocomplete="username" v-model="username" :error="usernameError"
                           @change="usernameManuallyChanged = true"></rd-auth-field>

            <div v-if="showAcceptCheckbox" class="rd-signup__consent">
                <label class="rd-signup__check">
                    <input type="checkbox" v-model="consent" :aria-invalid="!!consentError">
                    <span class="rd-signup__box" aria-hidden="true"><rd-icon name="check" :size="14" :stroke-width="3.5"></rd-icon></span>
                    <span>{{ $t('AcceptPrivacyTerms') }}</span>
                </label>
                <div class="rd-signup__links">
                    <a :href="useUserPreferenceStore().serverSettings.privacyUrl" v-if="useUserPreferenceStore().serverSettings.privacyUrl" target="_blank"
                       class="rd-auth-link">{{ $t('PrivacyPolicy') }}</a>
                    <a :href="useUserPreferenceStore().serverSettings.termsUrl" v-if="useUserPreferenceStore().serverSettings.termsUrl" target="_blank"
                       class="rd-auth-link">{{ $t('TermsOfService') }}</a>
                </div>
                <span v-if="consentError" class="rd-signup__error" role="alert">{{ consentError }}</span>
            </div>

            <button type="button" class="rd-auth-btn rd-auth-btn--primary" :disabled="loading" @click="createAccount()">
                <v-progress-circular v-if="loading" indeterminate :size="20" :width="2"></v-progress-circular>
                <template v-else>{{ $t('SignUp') }}</template>
            </button>
        </form>

        <div v-if="awaitingEmailConfirmation" class="rd-auth-alert rd-auth-alert--info" role="status">
            <rd-icon name="mail" :size="20"></rd-icon>
            <span>{{ $t('PleaseConfirmMail') }}</span>
        </div>

        <template #footer>
            <p class="rd-auth-note">
                {{ $t('rd_HaveAccount') }}
                <router-link :to="{name: 'LoginPage'}" class="rd-auth-link">{{ $t('Login') }}</router-link>
            </p>
        </template>
    </rd-auth-layout>
</template>

<script setup lang="ts">
/**
 * Redesign der Registrierung. Logik unverändert aus pages/account/SignUpPage.vue übernommen
 * (kein Passwortfeld, Benutzername aus E-Mail vorschlagen, Zustimmung zu Datenschutz/AGB).
 */
import {computed, onMounted, ref, watch} from "vue";
import {AuthenticationAccountApi, Signup} from "@/authapi";
import {ErrorMessageType, useMessageStore} from "@/stores/MessageStore.ts";
import {useI18n} from "vue-i18n";
import {useRouter} from "vue-router";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore.ts";
import RdAuthLayout from "@/components/redesign/account/RdAuthLayout.vue";
import RdAuthField from "@/components/redesign/account/RdAuthField.vue";
import RdIcon from "@/components/redesign/RdIcon.vue";

const router = useRouter()
const {t} = useI18n()

const loading = ref(false)

const email = ref('')
const username = ref('')
const consent = ref(false)
const usernameManuallyChanged = ref(false)

const generalError = ref('')
const emailError = ref('')
const usernameError = ref('')
const consentError = ref('')

const awaitingEmailConfirmation = ref(false)

const showAcceptCheckbox = computed(() => {
    return (useUserPreferenceStore().serverSettings.termsUrl || useUserPreferenceStore().serverSettings.privacyUrl)
})

watch(() => email.value, (newValue) => {
    if (!usernameManuallyChanged.value && email.value.length > 0 && email.value.split('@').length > 0) {
        username.value = email.value.split('@')[0]
    }
})

onMounted(() => {
    useUserPreferenceStore().loadServerSettings()
})

function createAccount() {
    if ((useUserPreferenceStore().serverSettings.termsUrl || useUserPreferenceStore().serverSettings.privacyUrl) && !consent.value) {
        consentError.value = t('FieldRequired')
    } else {
        let authenticationAccountApi = new AuthenticationAccountApi()
        loading.value = true

        authenticationAccountApi.allauthClientV1AuthSignupPost({client: 'browser', signup: {email: email.value, username: username.value, password: ''} as Signup}).then(r => {
            if (r.meta.isAuthenticated) {
                setTimeout(() => {
                    router.push({name: 'StartPage'})
                    loading.value = false
                }, 1000)
            }
        }).catch(err => {
            try {
                err.response.json().then((responseJson: any) => {
                    if (responseJson.status == 429) {
                        generalError.value = t('RateLimitHelp')
                    } else if (responseJson.status == 403) {
                        generalError.value = t('SignupDisabled')
                    } else if (responseJson.status == 401) {
                        if (responseJson.meta.is_authenticated) {
                            router.push({name: 'StartPage'})
                        } else {
                            awaitingEmailConfirmation.value = true
                        }
                    } else {
                        responseJson.errors.forEach((error: any) => {
                            if (error.param == 'email') {
                                emailError.value = error.message
                            } else if (error.param == 'username') {
                                usernameError.value = error.message
                            } else {
                                generalError.value += error.message + ' (' + error.param + ')\n'
                            }
                        })

                    }
                })
            } catch (e) {
                console.error(e)
                useMessageStore().addError(ErrorMessageType.CREATE_ERROR, err)
            }
            loading.value = false
        })
    }
}
</script>

<style scoped>
.rd-signup__consent {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.rd-signup__check {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    cursor: pointer;
    font-size: 14px;
    line-height: 20px;
    font-weight: 500;
    color: var(--ink);
    min-height: 44px;
    position: relative;
}

.rd-signup__check input {
    position: absolute;
    opacity: 0;
    width: 24px;
    height: 24px;
    margin: 0;
}

.rd-signup__box {
    width: 24px;
    height: 24px;
    border-radius: 8px;
    border: 2px solid var(--line-strong);
    background: var(--surface);
    display: flex;
    align-items: center;
    justify-content: center;
    flex: none;
    color: transparent;
    box-sizing: border-box;
}

.rd-signup__check input:checked + .rd-signup__box {
    background: var(--accent);
    border-color: var(--accent);
    color: #fff;
}

.rd-signup__check input:focus-visible + .rd-signup__box {
    outline: 2px solid var(--accent-ink);
    outline-offset: 2px;
}

.rd-signup__links {
    display: flex;
    gap: 16px;
    padding-left: 36px;
    font-size: 14px;
}

.rd-signup__error {
    font-size: 13px;
    font-weight: 500;
    color: var(--red-ink);
    padding-left: 36px;
}
</style>
