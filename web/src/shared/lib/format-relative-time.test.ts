import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n/config'
import { formatRelativeTime } from './format-relative-time'

const now = new Date('2026-06-15T12:00:00Z')
const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString()

describe('formatRelativeTime', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(now)
  })
  afterEach(() => vi.useRealTimers())

  it.each([
    [0, 'vừa xong'], [0.5, 'vừa xong'], [1, '1 phút trước'], [59, '59 phút trước'],
    [60, '1 giờ trước'], [1439, '23 giờ trước'], [1440, '1 ngày trước'], [29 * 1440, '29 ngày trước'],
  ])('formats %s minutes ago in Vietnamese', (minutes, expected) => {
    expect(formatRelativeTime(ago(minutes), 'vi-VN')).toBe(expected)
  })

  it.each([['en', '5m'], ['vi-VN', '5 phút trước'], ['ja-JP', '5分']])('preserves compact %s output', (locale, expected) => {
    expect(formatRelativeTime(ago(5), locale)).toBe(expected)
  })

  it('uses the selected locale for older dates', () => {
    const date = ago(30 * 1440)
    expect(formatRelativeTime(date, 'vi')).toBe(new Date(date).toLocaleDateString('vi'))
  })

  it.each([0, 5, 60, 1440, 30 * 1440])('does not append a second suffix in Vietnamese notifications (%s minutes)', (minutes) => {
    const time = formatRelativeTime(ago(minutes), 'vi')
    expect(i18n.getFixedT('vi')('notification.timeAgo', { time })).toBe(time)
  })
})
