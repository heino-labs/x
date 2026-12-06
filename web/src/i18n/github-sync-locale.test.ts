import { describe, expect, it } from 'vitest'
import en from './locales/en.json'
import viLocale from './locales/vi.json'
import jaLocale from './locales/ja.json'

describe('GitHub sync status locales', () => {
  it('keeps the status and failure code keys aligned across locales', () => {
    const expected = Object.keys(en.githubSync.codes).sort()
    expect(Object.keys(en.githubSync.codes).sort()).toEqual(expected)
    expect(Object.keys(jaLocale.githubSync.codes).sort()).toEqual(expected)
    expect(Object.keys(viLocale.githubSync.codes).sort()).toEqual(expected)
  })

  it('describes known acquisition and archive failures for administrators', () => {
    for (const code of [
      'TREE_INCOMPLETE', 'SUBMODULE', 'SYMLINK', 'PACKAGE_TOO_LARGE',
      'MISSING_SKILL_MD', 'PACKAGE_ACQUISITION_FAILED', 'PACKAGE_DELIVERY_FAILED',
      'PACKAGE_STRUCTURE_INVALID', 'LICENSE_EVIDENCE_INVALID', 'NO_VALID_SKILL',
    ] as const) {
      expect(en.githubSync.codes[code]).toBeTruthy()
      expect(jaLocale.githubSync.codes[code]).toBeTruthy()
      expect(viLocale.githubSync.codes[code]).toBeTruthy()
    }
  })
})
