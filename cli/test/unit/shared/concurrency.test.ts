import { describe, expect, test } from 'bun:test'
import { mapWithConcurrency } from '../../../src/shared/concurrency'

describe('mapWithConcurrency', () => {
    test('keeps input order and never exceeds the limit', async () => {
        let inFlight = 0
        let peak = 0
        const results = await mapWithConcurrency([30, 5, 20, 1, 10, 15], 2, async delay => {
            inFlight += 1
            peak = Math.max(peak, inFlight)
            await new Promise(resolve => setTimeout(resolve, delay))
            inFlight -= 1
            return delay * 2
        })
        expect(results).toEqual([60, 10, 40, 2, 20, 30])
        expect(peak).toBe(2)
    })

    test('returns an empty list without calling fn', async () => {
        let calls = 0
        expect(await mapWithConcurrency([], 4, async () => ++calls)).toEqual([])
        expect(calls).toBe(0)
    })
})
