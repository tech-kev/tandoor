<template>
    <rd-auth-layout>
        <form v-if="!useUserPreferenceStore().serverSettings.socialaccountOnly" class="rd-auth-form" novalidate @submit.prevent="login()">
            <div v-if="generalError" class="rd-auth-alert" role="alert">
                <rd-icon name="alert" :size="20"></rd-icon>
                <span>{{ generalError }}</span>
            </div>

            <rd-auth-field :label="$t('Username')" autocomplete="username" autofocus v-model="username" :disabled="loading" :error="usernameError"></rd-auth-field>
            <rd-auth-field :label="$t('Password')" type="password" autocomplete="current-password" v-model="password" :disabled="loading" :error="passwordError"
                           @enter="login()"></rd-auth-field>

            <div class="rd-auth-row">
                <router-link :to="{name: 'PasswordResetPage'}" class="rd-auth-link">{{ $t('ForgotPassword') }}</router-link>
            </div>

            <button type="button" class="rd-auth-btn rd-auth-btn--primary" :disabled="providerLoading != '' || loading" @click="login()">
                <v-progress-circular v-if="loading" indeterminate :size="20" :width="2"></v-progress-circular>
                <template v-else>{{ $t('Login') }}</template>
            </button>
        </form>

        <div v-if="socialProviders.length > 0 && !useUserPreferenceStore().serverSettings.socialaccountOnly" class="rd-auth-divider">{{ $t('or') }}</div>

        <div v-if="socialProviders.length > 0" class="rd-auth-stack">
            <button v-for="p in socialProviders" :key="p.id" type="button" class="rd-auth-btn rd-auth-btn--outline"
                    :disabled="providerLoading != '' || loading" @click="startProviderFlow(p.id)">
                <v-progress-circular v-if="providerLoading == p.id" indeterminate :size="20" :width="2"></v-progress-circular>
                <rd-icon v-else name="key" :size="20"></rd-icon>
                {{ $t('rd_LoginWithProvider', {provider: p.name}) }}
            </button>
        </div>

        <template #footer>
            <p class="rd-auth-note" v-if="useUserPreferenceStore().serverSettings.enableSignup && !useUserPreferenceStore().serverSettings.socialaccountOnly">
                {{ $t('rd_NoAccountYet') }}
                <router-link :to="{name: 'SignUpPage'}" class="rd-auth-link" :class="{'rd-auth-link--disabled': providerLoading != '' || loading}">{{ $t('SignUp') }}</router-link>
            </p>
        </template>
    </rd-auth-layout>
</template>

<script setup lang="ts">
/**
 * Redesign der Anmeldeseite. Logik unverändert aus pages/account/LoginPage.vue übernommen
 * (allauth-Login, Social-Login per POST-Formular mit CSRF, Fehlermeldungen).
 */
import {onMounted, ref} from "vue";
import {AuthenticationAccountApi, ConfigurationApi, Login, Provider} from "@/authapi";
import {ErrorMessageType, useMessageStore} from "@/stores/MessageStore.ts";
import {useRouter} from "vue-router";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore.ts";
import {useI18n} from "vue-i18n";
import {getCookie} from "@/utils/cookie.ts";
import {useDjangoUrls} from "@/composables/useDjangoUrls.ts";
import RdAuthLayout from "@/components/redesign/account/RdAuthLayout.vue";
import RdAuthField from "@/components/redesign/account/RdAuthField.vue";
import RdIcon from "@/components/redesign/RdIcon.vue";

const router = useRouter()
const {t} = useI18n()

const loading = ref(false)
const providerLoading = ref("")
const username = ref('')
const password = ref('')

const generalError = ref('')
const passwordError = ref('')
const usernameError = ref('')

const socialProviders = ref<Provider[]>([] as Provider[])

const next = useRouter().currentRoute.value.query.next

onMounted(() => {
    loadProviders()

    useUserPreferenceStore().loadServerSettings()
})

function login() {
    let accountApi = new AuthenticationAccountApi()
    loading.value = true

    generalError.value = ''
    passwordError.value = ''
    usernameError.value = ''

    accountApi.allauthClientV1AuthLoginPost({client: 'browser', login: {username: username.value, password: password.value} as Login}).then(r => {
        useUserPreferenceStore().init().then(r => {
            if (next && typeof next === 'string') {
                router.push(next)
            } else {
                router.push({name: 'StartPage'})
            }
        })

    }).catch(err => {
        try {
            err.response.json().then((responseJson: any) => {
                if (responseJson.status == 429) {
                    generalError.value = t('RateLimitHelp')
                } else if (responseJson.status == 401) {
                    generalError.value = t('AwaitingEmailConfirmation')
                } else {
                    responseJson.errors.forEach((error: any) => {
                        if (error.param == 'password') {
                            passwordError.value = error.message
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
            useMessageStore().addError(ErrorMessageType.UPDATE_ERROR, err)
        }
        loading.value = false
    })
}

function loadProviders() {
    const configurationApi = new ConfigurationApi()

    configurationApi.allauthClientV1ConfigGet({client: "browser"}).then(r => {
        if (r.data.socialaccount) {
            socialProviders.value = r.data.socialaccount.providers
        }
    }).catch(err => {
        useMessageStore().addError(ErrorMessageType.FETCH_ERROR, err)
    })
}

function startProviderFlow(provider: string) {

    providerLoading.value = provider

    const form = document.createElement('form');
    form.method = 'POST';
    form.action = useDjangoUrls().getDjangoUrl(`/_allauth/browser/v1/auth/provider/redirect`, false);

    const fields: Record<string, string> = {
        provider: provider,
        process: 'login',
        callback_url: useDjangoUrls().getDjangoUrl(`/account/social-signup/`),
    };

    const csrfToken = getCookie('csrftoken');
    if (csrfToken) {
        fields['csrfmiddlewaretoken'] = csrfToken;
    }

    for (const [name, value] of Object.entries(fields)) {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = name;
        input.value = value;
        form.appendChild(input);
    }

    document.body.appendChild(form);
    form.submit();
    document.body.removeChild(form);
}
</script>

<style scoped>
.rd-auth-link--disabled {
    pointer-events: none;
    opacity: .5;
}
</style>
