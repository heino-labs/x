import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import en from './locales/en.json'

/**
 * Only English is bundled eagerly: it is the fallback language and is needed on
 * every page. Other locales are loaded on demand to keep the initial JS small.
 */
const lazyLocales = {
    vi: () => import('./locales/vi.json'),
    ja: () => import('./locales/ja.json'),
} as const

type LazyLocale = keyof typeof lazyLocales

function primaryLanguage(language: string | undefined): string {
    return (language ?? 'en').split('-')[0]
}

/**
 * Initializes i18next for the browser app. Language preference is restored from
 * localStorage first so the UI stays stable across reloads before falling back
 * to the browser locale.
 */
i18n.use(LanguageDetector)
    .use(initReactI18next)
    .init({
        resources: {
            en: { translation: en },
        },
        fallbackLng: 'en',
        partialBundledLanguages: true,
        interpolation: {
            escapeValue: false,
        },
        detection: {
            order: ['localStorage', 'navigator'],
            caches: ['localStorage'],
        },
    })

/**
 * Loads a non-English locale into i18next if it is not available yet.
 * Falls back silently to English when the locale is unknown or fails to load.
 */
export async function loadLocale(language: string | undefined): Promise<void> {
    const code = primaryLanguage(language)
    const loader = lazyLocales[code as LazyLocale]
    if (!loader || i18n.hasResourceBundle(code, 'translation')) return
    try {
        const module = await loader()
        i18n.addResourceBundle(code, 'translation', module.default, true, true)
        if (primaryLanguage(i18n.language) === code && i18n.resolvedLanguage !== code) {
            await i18n.changeLanguage(i18n.language)
        }
    } catch (error) {
        console.error(error)
    }
}

export default i18n
