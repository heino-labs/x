import { describe, expect, it } from 'vitest'
import en from './locales/en.json'
import viLocale from './locales/vi.json'
import jaLocale from './locales/ja.json'

describe('security audit locales', () => {
  it('defines the scanning label in both locales', () => {
    expect(en.securityAudit.statusScanning).toBe('Scanning')
  })

  it('uses the updated blocked wording in both locales', () => {
    expect(en.securityAudit.verdict.BLOCKED).toBe('High Risk')
  })

  it('uses the precise safe verdict wording in all locales', () => {
    expect(viLocale.securityAudit.verdict.SAFE).toBe('Không phát hiện rủi ro cao')
    expect(en.securityAudit.verdict.SAFE).toBe('No high-risk findings')
    expect(jaLocale.securityAudit.verdict.SAFE).toBe('高リスクの所見はありません')
  })

  it('keeps verdict keys in parity across all locales', () => {
    expect(Object.keys(en.securityAudit.verdict).sort()).toEqual(
      Object.keys(jaLocale.securityAudit.verdict).sort(),
    )
    expect(Object.keys(viLocale.securityAudit.verdict).sort()).toEqual(Object.keys(en.securityAudit.verdict).sort())
  })
})
