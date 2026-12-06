/** @vitest-environment jsdom */

import { afterEach, describe, expect, it } from 'vitest'
import { syncDocumentLanguage } from './document-language'

describe('syncDocumentLanguage', () => {
  afterEach(() => {
    document.documentElement.lang = ''
    document.documentElement.removeAttribute('translate')
    document.documentElement.classList.remove('notranslate')
    document.body.innerHTML = ''
  })

  it('sets the primary language and marks html/root as notranslate', () => {
    document.body.innerHTML = '<div id="root"></div>'
    syncDocumentLanguage('ja-JP')
    expect(document.documentElement.lang).toBe('ja')
    expect(document.documentElement.getAttribute('translate')).toBe('no')
    expect(document.documentElement.classList.contains('notranslate')).toBe(true)
    expect(document.getElementById('root')?.getAttribute('translate')).toBe('no')
  })

  it('updates the document language when switching from Vietnamese back to English', () => {
    document.body.innerHTML = '<div id="root"></div>'
    syncDocumentLanguage('vi-VN')
    expect(document.documentElement.lang).toBe('vi')
    syncDocumentLanguage('en')
    expect(document.documentElement.lang).toBe('en')
    expect(document.getElementById('root')?.getAttribute('translate')).toBe('no')
  })

  it('uses the primary subtag for other locales', () => {
    document.body.innerHTML = '<div id="root"></div>'
    syncDocumentLanguage('ja-JP')
    expect(document.documentElement.lang).toBe('ja')
  })
})
