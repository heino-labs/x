import { describe, expect, it } from 'vitest'
import en from './locales/en.json'
import viLocale from './locales/vi.json'
import jaLocale from './locales/ja.json'

describe('skill detail lifecycle locales', () => {
  it('defines the unarchive label in both locales', () => {
    expect(en.skillDetail.unarchiveSkill).toBe('Restore Skill')
  })

  it('defines package relative link missing messages in both locales', () => {
    expect(en.skillDetail.packageLinkMissingTitle).toBe('File not found')
    expect(en.skillDetail.packageLinkMissingDescription).toBe('This link points to a file that is not included in the current skill version.')
  })
})

describe('GitHub upstream tag locales', () => {
  it('defines every upstream tag status in all locales', async () => {
    for (const locale of [en, viLocale, jaLocale]) {
      const keys = Object.keys(locale.skillDetail)
      for (const status of ['EXACT', 'NO_TAG', 'UNKNOWN', 'UNRECORDED']) {
        expect(keys).toContain(`githubUpstreamTag${status}`)
      }
      expect(keys.some(key => key.startsWith('githubUpstreamTagAFTER_TAG'))).toBe(true)
      expect(keys).toContain('githubUpstreamTagScope')
      expect(keys).toContain('githubDeclaredVersion')
      expect(keys).toContain('githubDeclaredVersionNone')
    }
  })

  it('pluralizes the distance with the real i18n configuration', async () => {
    const i18n = (await import('./config')).default
    const values = { tag: 'v1.3.2', commit: '4ae2317d' }
    expect(i18n.getFixedT('en')('skillDetail.githubUpstreamTagAFTER_TAG', { ...values, count: 1 }))
      .toBe('1 commit after v1.3.2 · 4ae2317d')
    expect(i18n.getFixedT('en')('skillDetail.githubUpstreamTagAFTER_TAG', { ...values, count: 3 }))
      .toBe('3 commits after v1.3.2 · 4ae2317d')
    expect(i18n.getFixedT('vi')('skillDetail.githubUpstreamTagAFTER_TAG', { ...values, count: 3 }))
      .toBe('3 commit sau v1.3.2 · 4ae2317d')
    expect(i18n.getFixedT('ja')('skillDetail.githubUpstreamTagAFTER_TAG', { ...values, count: 5 }))
      .toBe('v1.3.2 の 5 コミット後 · 4ae2317d')
  })
})
