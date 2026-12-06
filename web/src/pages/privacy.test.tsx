import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

const mockI18n = vi.hoisted(() => ({ resolvedLanguage: 'en' }))

vi.mock('react-i18next', async () => {
  const actual = await vi.importActual<typeof import('react-i18next')>('react-i18next')
  return {
    ...actual,
    useTranslation: () => ({
      t: (key: string) => key,
      i18n: mockI18n,
    }),
  }
})

import { PrivacyPolicyPage } from './privacy'

describe('PrivacyPolicyPage', () => {
  it('renders the english privacy policy for the English locale', () => {
    mockI18n.resolvedLanguage = 'en'
    const html = renderToStaticMarkup(<PrivacyPolicyPage />)

    expect(html).toContain('Privacy Policy')
    expect(html).toContain('This policy explains')
  })

  it.each(['vi', 'ja'])('falls back to the English legal text for %s', (language) => {
    mockI18n.resolvedLanguage = language
    const html = renderToStaticMarkup(<PrivacyPolicyPage />)
    expect(html).toContain('Privacy Policy')
    expect(html).toContain('8. Policy Updates and Contact')
    expect(html).toContain('March 14, 2026')
  })

  it('preserves the English fallback for other languages', () => {
    mockI18n.resolvedLanguage = 'ja'
    expect(renderToStaticMarkup(<PrivacyPolicyPage />)).toContain('Privacy Policy')
  })
})
