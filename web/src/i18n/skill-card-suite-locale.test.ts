import { describe, expect, it } from 'vitest'
import en from './locales/en.json'
import jaLocale from './locales/ja.json'

describe('Skill card Suite membership locales', () => {
  it('defines the passive membership label and explanation in every supported locale', () => {
    for (const locale of [en, jaLocale]) {
      expect(locale.skillCard.relatedSuites).toBeTruthy()
      expect(locale.skillCard.relatedSuitesHint).toBeTruthy()
    }
  })
})
