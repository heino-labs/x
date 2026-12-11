import { describe, expect, it } from 'vitest'
import i18n, { loadLocale } from './config'

describe('loadLocale', () => {
    it('re-resolves the active language when its bundle loads after detection', async () => {
        // Mirrors a reload with a stored non-English preference: the language is set
        // before its bundle exists, so i18next first resolves to the English fallback.
        await i18n.changeLanguage('ja')
        expect(i18n.resolvedLanguage).toBe('en')

        await loadLocale('ja')

        expect(i18n.language).toBe('ja')
        expect(i18n.resolvedLanguage).toBe('ja')
    })

    it('leaves the active language alone when loading a different locale', async () => {
        await i18n.changeLanguage('en')
        await loadLocale('vi')

        expect(i18n.resolvedLanguage).toBe('en')
        expect(i18n.hasResourceBundle('vi', 'translation')).toBe(true)
    })
})
