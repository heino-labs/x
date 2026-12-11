import { describe, expect, test } from 'bun:test'
import { stat } from 'node:fs/promises'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { applyCredentialPermissions, isSameOrWithin, pathsOverlap, userStateDir } from '../../../src/platform/paths'

describe('userStateDir', () => {
    test('throws when home is empty string', () => {
        expect(() => userStateDir('')).toThrow('Cannot resolve user home directory')
    })
})

describe('applyCredentialPermissions', () => {
    test('sets 0o600 on unix', async () => {
        const tempDir = await mkdtemp(join(tmpdir(), 'skillhub-test-'))
        const tempFile = join(tempDir, 'credential.json')
        await writeFile(tempFile, '{}')

        await applyCredentialPermissions(tempFile)

        if (process.platform !== 'win32') {
            const stats = await stat(tempFile)
            expect(stats.mode & 0o777).toBe(0o600)
        }
    })
})

describe('isSameOrWithin', () => {
    test('matches the same path and descendants by segment', () => {
        expect(isSameOrWithin('/a/b', '/a/b')).toBe(true)
        expect(isSameOrWithin('/a/b', '/a/b/c')).toBe(true)
        expect(isSameOrWithin('/a/b', '/a/b/..x')).toBe(true)
    })

    test('rejects parents, siblings and string-prefix neighbours', () => {
        expect(isSameOrWithin('/a/b', '/a')).toBe(false)
        expect(isSameOrWithin('/a/b', '/a/c')).toBe(false)
        expect(isSameOrWithin('/a/b', '/a/bc')).toBe(false)
    })

    test.if(process.platform === 'win32')('rejects another drive', () => {
        expect(isSameOrWithin('C:\\skills', 'D:\\skills')).toBe(false)
    })
})

describe('pathsOverlap', () => {
    test('is symmetric', () => {
        expect(pathsOverlap('/a', '/a/b')).toBe(true)
        expect(pathsOverlap('/a/b', '/a')).toBe(true)
        expect(pathsOverlap('/a/b', '/a/c')).toBe(false)
    })
})
