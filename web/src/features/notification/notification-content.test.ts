import { describe, expect, it } from 'vitest'
import { resolveNotificationDisplay } from './notification-content'

describe('resolveNotificationDisplay', () => {
  it.each([
    ['en', 'Suite review submitted'],
    ['vi-VN', 'Đã gửi duyệt bộ kỹ năng'],
    ['ja', 'スイートレビュー申請'],
  ])('renders a Suite submission with its own title and bound version in %s', (language, title) => {
    const display = resolveNotificationDisplay({
      id: 1,
      category: 'REVIEW',
      eventType: 'SUITE_REVIEW_SUBMITTED',
      title: 'Suite review submitted',
      bodyJson: JSON.stringify({ suiteName: 'Writing suite', version: '2.0.0' }),
      status: 'UNREAD',
      createdAt: '2026-11-05T00:00:00Z',
    }, language)

    expect(display.title).toBe(title)
    expect(display.description).toContain('Writing suite')
    expect(display.description).toContain('2.0.0')
    expect(display.description).not.toContain('{{')
  })

  it.each([
    ['en', 'SUITE_REVIEW_APPROVED', 'Suite review approved'],
    ['vi', 'SUITE_REVIEW_REJECTED', 'Bộ kỹ năng bị từ chối'],
    ['ja', 'SUITE_REVIEW_APPROVED', 'スイートレビュー承認'],
  ])('renders a Suite result with its submitted version in %s', (language, eventType, title) => {
    const display = resolveNotificationDisplay({
      id: 2, category: 'REVIEW', eventType, title: 'Server title',
      bodyJson: JSON.stringify({ suiteName: 'Writing suite', version: '2.0.0' }),
      status: 'UNREAD', createdAt: '2026-11-06T00:00:00Z',
    }, language)
    expect(display.title).toBe(title)
    expect(display.description).toContain('Writing suite')
    expect(display.description).toContain('2.0.0')
  })

  it('renders review submitted content in English', () => {
    const display = resolveNotificationDisplay({
      category: 'REVIEW',
      eventType: 'REVIEW_SUBMITTED',
      title: 'New review submitted for: Calendar',
      bodyJson: JSON.stringify({ skillName: 'Calendar', version: '1.0.0' }),
      status: 'UNREAD',
      createdAt: '2026-03-20T00:00:00Z',
      id: 1,
    }, 'en')

    expect(display.title).toBe('Review submitted')
    expect(display.description).toContain('Calendar')
    expect(display.description).toContain('1.0.0')
  })

  it.each([
    ['REVIEW_SUBMITTED', 'Đã gửi duyệt'],
    ['REVIEW_APPROVED', 'Đã duyệt'],
    ['REVIEW_REJECTED', 'Bị từ chối'],
    ['PROMOTION_SUBMITTED', 'Đã gửi đề xuất'],
    ['PROMOTION_APPROVED', 'Đề xuất được duyệt'],
    ['PROMOTION_REJECTED', 'Đề xuất bị từ chối'],
    ['REPORT_SUBMITTED', 'Đã gửi báo cáo'],
    ['REPORT_RESOLVED', 'Đã xử lý báo cáo'],
    ['SKILL_PUBLISHED', 'Kỹ năng đã xuất bản'],
    ['SUBSCRIPTION_NEW_VERSION', 'Kỹ năng đăng ký có bản mới'],
    ['SUBSCRIPTION_VERSION_YANKED', 'Phiên bản đăng ký đã bị rút'],
  ])('localizes %s in Vietnamese', (eventType, title) => {
    const display = resolveNotificationDisplay({
      id: 1, category: 'REVIEW', eventType, title: 'Server title', status: 'UNREAD',
      createdAt: '2026-03-20T00:00:00Z',
      bodyJson: JSON.stringify({ skillName: 'Calendar', version: '1.0.0' }),
    }, 'vi-VN')
    expect(display.title).toBe(title)
    expect(display.description).toContain('Calendar')
    expect(display.description).toContain('Calendar')
    if (!eventType.startsWith('REPORT_')) expect(display.description).toContain('(1.0.0)')
  })

  it.each([undefined, 'invalid JSON', '{}', 'null'])('keeps a localized title with an absent or malformed body (%s)', (bodyJson) => {
    expect(resolveNotificationDisplay({
      id: 1, category: 'REVIEW', eventType: 'REVIEW_APPROVED', title: 'Server title',
      status: 'UNREAD', createdAt: '2026-03-20T00:00:00Z', bodyJson,
    }, 'vi')).toEqual({ title: 'Đã duyệt', description: '' })
  })

  it('omits version parentheses when a notification has no version', () => {
    const display = resolveNotificationDisplay({
      id: 1, category: 'REVIEW', eventType: 'REVIEW_APPROVED', title: 'Server title',
      status: 'UNREAD', createdAt: '2026-03-20T00:00:00Z',
      bodyJson: JSON.stringify({ skillName: 'Calendar' }),
    }, 'vi')
    expect(display.description).toBe('Calendar đã được duyệt.')
  })

  it('falls back to the backend title when the event type is unsupported', () => {
    const display = resolveNotificationDisplay({
      category: 'PUBLISH',
      eventType: 'CUSTOM_EVENT',
      title: 'Backend supplied title',
      status: 'UNREAD',
      createdAt: '2026-03-20T00:00:00Z',
      id: 2,
    }, 'en')

    expect(display.title).toBe('Backend supplied title')
    expect(display.description).toBe('')
  })
})
