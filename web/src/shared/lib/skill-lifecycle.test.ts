import { describe, expect, it } from 'vitest'
import { formatVersionLabel } from './skill-lifecycle'

const t = (key: string, options?: Record<string, unknown>) => `${key}:${String(options?.count)}`

describe('formatVersionLabel', () => {
    it('shows the sync revision instead of the generated GitHub version', () => {
        const version = { version: '0.0.0-gc79b062033fba92ce27c6027a997dc79623a88e4-b5433d3c6e5444e4', syncRevision: 2 }
        expect(formatVersionLabel(version, t)).toBe('review.githubRevisionValue:2')
    })

    it('keeps the semantic version for regular skills', () => {
        expect(formatVersionLabel({ version: '1.2.0', syncRevision: null }, t)).toBe('v1.2.0')
        expect(formatVersionLabel({ version: '1.2.0' }, t)).toBe('v1.2.0')
    })
})
