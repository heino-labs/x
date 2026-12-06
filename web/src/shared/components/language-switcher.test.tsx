// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LanguageSwitcher } from './language-switcher'

const mockI18n = vi.hoisted(() => ({
  language: undefined as string | undefined,
  resolvedLanguage: undefined as string | undefined,
  changeLanguage: vi.fn(),
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ i18n: mockI18n }),
}))

describe('LanguageSwitcher', () => {
  beforeEach(() => {
    mockI18n.language = undefined
    mockI18n.resolvedLanguage = undefined
    mockI18n.changeLanguage.mockImplementation((language: string) => {
      mockI18n.language = language
      mockI18n.resolvedLanguage = language
      return Promise.resolve()
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('exports the LanguageSwitcher component', () => {
    expect(LanguageSwitcher).toBeTypeOf('function')
  })

  it('falls back to English when i18next has not resolved a language yet', () => {
    render(<LanguageSwitcher />)

    expect(screen.getByRole('button', { name: /English/i })).toBeTruthy()
  })

  it('uses the resolved language before the raw detected language', () => {
    mockI18n.language = 'ja-JP'
    mockI18n.resolvedLanguage = 'en'

    render(<LanguageSwitcher />)

    expect(screen.getByRole('button', { name: /English/i })).toBeTruthy()
  })

  it('selects Vietnamese and closes the menu', () => {
    mockI18n.language = 'en'
    mockI18n.resolvedLanguage = 'en'
    render(<LanguageSwitcher />)
    fireEvent.click(screen.getByRole('button', { name: /English/i }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Tiếng Việt' }))
    expect(mockI18n.changeLanguage).toHaveBeenCalledWith('vi')
    expect(screen.getByRole('button', { name: /Tiếng Việt/ })).toBeTruthy()
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('shows Vietnamese for the regional locale vi-VN', () => {
    mockI18n.language = 'vi-VN'
    render(<LanguageSwitcher />)
    expect(screen.getByRole('button', { name: /Tiếng Việt/ })).toBeTruthy()
  })

  it('updates the displayed language after selecting English', () => {
    mockI18n.language = 'ja'
    mockI18n.resolvedLanguage = 'ja'

    render(<LanguageSwitcher />)

    fireEvent.click(screen.getByRole('button', { name: /日本語/ }))
    fireEvent.click(screen.getByRole('menuitem', { name: /English/i }))

    expect(mockI18n.changeLanguage).toHaveBeenCalledWith('en')
    expect(screen.getByRole('button', { name: /English/i })).toBeTruthy()
  })
})
