<template>
    <div class="rd-root rd-auth" :class="{'rd-auth--desk': lgAndUp}">
        <div class="rd-auth__panel" :class="{'rd-auth__panel--back': back}">
            <!-- Zurück zur Anmeldung (Unterseiten) -->
            <router-link v-if="back" :to="{name: 'LoginPage'}" class="rd-auth__back rd-focus">
                <rd-icon name="chevron-left" :size="20"></rd-icon>
                {{ $t('Login') }}
            </router-link>

            <!-- Markenkopf -->
            <header class="rd-auth__brand">
                <span class="rd-auth__mark" aria-hidden="true"><rd-icon name="flame" :size="32" style="color: #fff"></rd-icon></span>
                <div class="rd-auth__titles">
                    <h1 class="rd-h1">{{ title || 'Tandoor' }}</h1>
                    <p class="rd-auth__tagline">{{ subtitle || $t('rd_LoginTagline') }}</p>
                </div>
            </header>

            <slot></slot>

            <div class="rd-auth__foot" v-if="$slots.footer || hasLegalLinks">
                <slot name="footer"></slot>
                <nav class="rd-auth__legal" v-if="hasLegalLinks" :aria-label="$t('rd_LegalLinks')">
                    <a :href="serverSettings.privacyUrl" v-if="serverSettings.privacyUrl">{{ $t('PrivacyPolicy') }}</a>
                    <a :href="serverSettings.termsUrl" v-if="serverSettings.termsUrl">{{ $t('TermsOfService') }}</a>
                    <a :href="serverSettings.imprintUrl" v-if="serverSettings.imprintUrl">{{ $t('Imprint') }}</a>
                </nav>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import {computed} from "vue";
import {useDisplay} from "vuetify";
import {useUserPreferenceStore} from "@/stores/UserPreferenceStore";
import RdIcon from "@/components/redesign/RdIcon.vue";

/**
 * Gemeinsamer Rahmen der Konto-Seiten (Anmelden, Registrieren, Passwort, E-Mail-Bestätigung):
 * Markenkopf, Inhalt, Fußzeile mit Datenschutz/AGB/Impressum (wenn konfiguriert).
 */
const props = defineProps({
    title: {type: String, default: ''},
    subtitle: {type: String, default: ''},
    back: {type: Boolean, default: false},
    showLegal: {type: Boolean, default: true},
})

const {lgAndUp} = useDisplay()

const serverSettings = computed(() => useUserPreferenceStore().serverSettings)
const hasLegalLinks = computed(() => props.showLegal && !!(serverSettings.value.privacyUrl || serverSettings.value.termsUrl || serverSettings.value.imprintUrl))
</script>

<style scoped>
.rd-auth {
    min-height: 100vh;
    min-height: 100dvh;
    background: var(--bg);
    display: flex;
    justify-content: center;
}

.rd-auth__panel {
    width: 100%;
    max-width: 480px;
    padding: 80px 24px 32px;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: 32px;
    position: relative;
}

.rd-auth--desk {
    align-items: center;
    padding: 48px 24px;
    box-sizing: border-box;
}

.rd-auth--desk .rd-auth__panel {
    max-width: 460px;
    min-height: 0;
    padding: 48px 40px 40px;
    background: var(--surface);
    border-radius: 24px;
    box-shadow: var(--shadow);
}

.rd-auth__back {
    position: absolute;
    top: 24px;
    left: 16px;
    min-height: 44px;
    padding: 0 12px 0 4px;
    border-radius: 14px;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 14px;
    font-weight: 700;
    color: var(--ink2) !important;
    text-decoration: none !important;
}

.rd-auth__back:hover {
    color: var(--ink) !important;
    opacity: 1 !important;
}

.rd-auth--desk .rd-auth__panel--back {
    padding-top: 72px;
}

.rd-auth--desk .rd-auth__back {
    top: 16px;
    left: 16px;
}

.rd-auth__brand {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    text-align: center;
}

.rd-auth__mark {
    width: 64px;
    height: 64px;
    border-radius: 20px;
    background: var(--accent);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 12px 32px rgba(194, 65, 12, .3);
}

.rd-auth__titles {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.rd-auth__tagline {
    margin: 0;
    font-size: 16px;
    line-height: 24px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-auth__foot {
    margin-top: auto;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    text-align: center;
}

.rd-auth__legal {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 4px 16px;
}

.rd-auth__legal a {
    font-size: 13px;
    font-weight: 500;
    color: var(--ink3) !important;
    text-decoration: none !important;
    min-height: 32px;
    display: inline-flex;
    align-items: center;
}

.rd-auth__legal a:hover {
    color: var(--ink2) !important;
}
</style>

<style>
/* gemeinsame Bausteine der Konto-Seiten (nicht scoped, damit die Seiten sie im Slot nutzen können) */
.rd-auth .rd-auth-form {
    display: flex;
    flex-direction: column;
    gap: 16px;
    margin: 0;
}

.rd-auth .rd-auth-btn {
    height: 56px;
    border-radius: 18px;
    border: 0;
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    font-size: 16px;
    font-weight: 700;
    cursor: pointer;
    text-decoration: none !important;
}

.rd-auth .rd-auth-btn:disabled {
    opacity: .6;
    cursor: default;
}

.rd-auth .rd-auth-btn--primary {
    background: var(--accent);
    color: #fff !important;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .25), 0 8px 20px rgba(194, 65, 12, .28);
}

.rd-auth .rd-auth-btn--outline {
    border: 1px solid var(--line-strong);
    background: var(--surface);
    color: var(--ink) !important;
    box-shadow: var(--shadow-sm);
}

.rd-auth .rd-auth-btn:hover {
    opacity: 1 !important;
    filter: brightness(1.04);
}

.rd-auth .rd-auth-divider {
    display: flex;
    align-items: center;
    gap: 12px;
    color: var(--ink3);
    font-size: 12px;
    font-weight: 700;
    letter-spacing: .08em;
    text-transform: uppercase;
}

.rd-auth .rd-auth-divider::before, .rd-auth .rd-auth-divider::after {
    content: '';
    flex: 1;
    height: 1px;
    background: var(--line-strong);
}

.rd-auth .rd-auth-stack {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.rd-auth .rd-auth-alert {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    padding: 14px 16px;
    border-radius: 16px;
    background: var(--yellow-soft);
    color: var(--yellow-ink);
    font-size: 14px;
    line-height: 20px;
    font-weight: 500;
    white-space: pre-line;
}

.rd-auth .rd-auth-alert--info {
    background: var(--green-soft);
    color: var(--green-ink);
}

.rd-auth .rd-auth-text {
    margin: 0;
    font-size: 15px;
    line-height: 22px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-auth .rd-auth-note {
    margin: 0;
    font-size: 14px;
    font-weight: 500;
    color: var(--ink2);
}

.rd-auth .rd-auth-link {
    color: var(--accent-ink) !important;
    font-weight: 700;
    text-decoration: none !important;
}

.rd-auth .rd-auth-link:hover {
    opacity: .85;
}

.rd-auth .rd-auth-row {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 16px;
    min-height: 44px;
}

.rd-auth .rd-auth-row a {
    font-size: 14px;
    min-height: 44px;
    display: inline-flex;
    align-items: center;
}
</style>
