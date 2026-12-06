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

import { TermsOfServicePage } from './terms'

describe('TermsOfServicePage', () => {
  it('renders the english terms of service for the English locale', () => {
    mockI18n.resolvedLanguage = 'en'
    const html = renderToStaticMarkup(<TermsOfServicePage />)

    expect(html).toContain('Terms of Service')
    expect(html).toContain('These terms apply')
  })

  it.each(['vi', 'ja'])('falls back to the English legal text for %s', (language) => {
    mockI18n.resolvedLanguage = language
    const html = renderToStaticMarkup(<TermsOfServicePage />)
    expect(html).toContain('Terms of Service')
    expect(html).toContain('9. Termination, Changes, and Contact')
    expect(html).toContain('March 14, 2026')
  })

  it('preserves the English fallback for other languages', () => {
    mockI18n.resolvedLanguage = 'ja'
    expect(renderToStaticMarkup(<TermsOfServicePage />)).toContain('Terms of Service')
  })
})
