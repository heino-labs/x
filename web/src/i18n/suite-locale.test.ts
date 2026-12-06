import { describe, expect, it } from 'vitest'
import en from './locales/en.json'
import viLocale from './locales/vi.json'
import jaLocale from './locales/ja.json'

describe('suite locales', () => {
  it('keeps Suite keys aligned in every supported locale', () => {
    const expected = Object.keys(en.suite).sort()
    expect(Object.keys(en.suite).sort()).toEqual(expected)
    expect(Object.keys(jaLocale.suite).sort()).toEqual(expected)
    expect(en.nav.suites).toBeTruthy()
    expect(jaLocale.nav.suites).toBeTruthy()
    expect(Object.keys(viLocale.suite).sort()).toEqual(expected)
    expect(viLocale.nav.suites).toBeTruthy()
  })
})
