// Tandoor Redesign – Vuetify-3-Theme (Quelle: docs/redesign/tandoor-theme.ts)
// Die Theme-Namen bleiben 'light' und 'dark', damit UserPreferenceStore.updateTheme() unverändert funktioniert.
import type {ThemeDefinition} from 'vuetify'

export const tandoorLight: ThemeDefinition = {
    "dark": false,
    "colors": {
        "background": "#F7F7F5",
        "surface": "#FFFFFF",
        "surface-variant": "#ECEAE6",
        "on-surface-variant": "#57534E",
        "on-background": "#1A1A17",
        "on-surface": "#1A1A17",
        "primary": "#C2410C",
        "on-primary": "#FFFFFF",
        "secondary": "#1A1A17",
        "on-secondary": "#FFFFFF",
        "success": "#3F6212",
        "info": "#1D4ED8",
        "warning": "#B45309",
        "error": "#B91C1C",
        "tandoor": "#C2410C",
        "save": "#C2410C",
        "create": "#3F6212",
        "edit": "#1A1A17",
        "delete": "#B91C1C",
        "cancel": "#716A65",
        "recipeImagePlaceholderBg": "#F3D9B8",
        "surface2": "#ECEAE6",
        "ink2": "#57534E",
        "ink3": "#716A65",
        "accent-ink": "#C2410C",
        "accent-soft": "#FFF1EA",
        "green-ink": "#3F6212",
        "green-soft": "#EEF4E4",
        "blue-ink": "#1D4ED8",
        "blue-soft": "#EAF0FD",
        "yellow-ink": "#854D0E",
        "yellow-soft": "#FDF6DD",
        "red-ink": "#B91C1C",
        "red-soft": "#FDECEC",
        "hero-bg": "#1A1A17",
        "on-hero": "#FFFFFF"
    },
    "variables": {
        "border-color": "#1A1A17",
        "border-opacity": 0.12,
        "high-emphasis-opacity": 1,
        "medium-emphasis-opacity": 0.72
    }
}

export const tandoorDark: ThemeDefinition = {
    "dark": true,
    "colors": {
        "background": "#121211",
        "surface": "#1E1E1C",
        "surface-variant": "#2A2A27",
        "on-surface-variant": "#C4C0BA",
        "on-background": "#F5F5F4",
        "on-surface": "#F5F5F4",
        "primary": "#C2410C",
        "on-primary": "#FFFFFF",
        "secondary": "#F5F5F4",
        "on-secondary": "#1A1A17",
        "success": "#4D7C0F",
        "info": "#2563EB",
        "warning": "#F59E0B",
        "error": "#DC2626",
        "tandoor": "#C2410C",
        "save": "#C2410C",
        "create": "#4D7C0F",
        "edit": "#F5F5F4",
        "delete": "#DC2626",
        "cancel": "#A8A29E",
        "recipeImagePlaceholderBg": "#F3D9B8",
        "surface2": "#2A2A27",
        "ink2": "#C4C0BA",
        "ink3": "#A8A29E",
        "accent-ink": "#FB923C",
        "accent-soft": "#3A2216",
        "green-ink": "#A3E635",
        "green-soft": "#233016",
        "blue-ink": "#93C5FD",
        "blue-soft": "#1E2A44",
        "yellow-ink": "#FCD34D",
        "yellow-soft": "#3A3014",
        "red-ink": "#FCA5A5",
        "red-soft": "#3B1A1A",
        "hero-bg": "#2C2824",
        "on-hero": "#F5F5F4"
    },
    "variables": {
        "border-color": "#F5F5F4",
        "border-opacity": 0.16,
        "high-emphasis-opacity": 1,
        "medium-emphasis-opacity": 0.72
    }
}

// Komponenten-Defaults passend zum Redesign (in createVuetify({defaults}) mergen)
// Abweichung von der Vorlage: kein globales `height: 44` am VBtn, sonst werden alle size="small"-Buttons
// in noch nicht umgebauten Seiten 44 px hoch. Neue Komponenten setzen Touch-Ziele >= 44 px selbst.
export const redesignDefaults = {
    VBtn: {rounded: 'lg', class: 'text-none font-weight-bold', elevation: 0},
    VCard: {rounded: 'xl', elevation: 0},
    VChip: {rounded: 'pill'},
    VTextField: {variant: 'solo-filled', flat: true, rounded: 'lg', density: 'comfortable'},
    VSelect: {variant: 'solo-filled', flat: true, rounded: 'lg', density: 'comfortable'},
    VSwitch: {color: 'success', inset: true},
    VBottomNavigation: {height: 64, elevation: 0},
}
