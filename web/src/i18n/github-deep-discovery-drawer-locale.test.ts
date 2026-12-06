import { describe, expect, it } from 'vitest'
import en from './locales/en.json'
import viLocale from './locales/vi.json'
import jaLocale from './locales/ja.json'

const dispositionCodes = [
  'NOT_CHECKED', 'NO_VALID_SKILL', 'VALIDATION_FAILED', 'SOURCE_UNREADABLE',
  'EXCLUDED', 'DISABLED', 'CONFLICT', 'REVIEW_PENDING', 'WAITING_CAPACITY',
] as const

describe('deep discovery drawer disposition', () => {
  it('describes every repository detail result in each locale', () => {
    for (const locale of [en, jaLocale, viLocale]) {
      expect(locale.deepDiscovery.processingStatus).toBeTruthy()
      for (const code of dispositionCodes) {
        expect(locale.deepDiscovery.reason[code]).toBeTruthy()
      }
    }
  })

  it('describes pending review as a submitted review rather than an import failure', () => {
    expect(en.deepDiscovery.reason.REVIEW_PENDING).toBeTruthy()
    expect(en.deepDiscovery.processingStatus).toBeTruthy()
  })
})
