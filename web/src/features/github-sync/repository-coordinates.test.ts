import { describe, expect, it } from 'vitest'
import { parseRepositoryCoordinate, parseRepositoryList } from './repository-coordinates'

describe('parseRepositoryCoordinate', () => {
    it('accepts owner/repository and GitHub URLs', () => {
        expect(parseRepositoryCoordinate('obra/superpowers')).toMatchObject({ ownerLogin: 'obra', repositoryName: 'superpowers' })
        expect(parseRepositoryCoordinate('https://github.com/obra/superpowers')).toMatchObject({
            ownerLogin: 'obra',
            repositoryName: 'superpowers',
        })
        expect(parseRepositoryCoordinate('https://GitHub.com/obra/superpowers.git')).toMatchObject({ repositoryName: 'superpowers' })
        expect(parseRepositoryCoordinate('https://github.com/obra/superpowers/')).toMatchObject({ repositoryName: 'superpowers' })
        expect(parseRepositoryCoordinate('  obra/superpowers  ')?.line).toBe('obra/superpowers')
    })

    it('rejects malformed values', () => {
        expect(parseRepositoryCoordinate('obra')).toBeNull()
        expect(parseRepositoryCoordinate('obra/superpowers/tree/main')).toBeNull()
        expect(parseRepositoryCoordinate('/superpowers')).toBeNull()
        expect(parseRepositoryCoordinate('obra/')).toBeNull()
    })
})

describe('parseRepositoryList', () => {
    it('splits lines, skips blanks, keeps invalid lines and drops repeats', () => {
        const parsed = parseRepositoryList(
            'obra/superpowers\n\n  bad-line \r\nOBRA/Superpowers\nhttps://github.com/mattpocock/skills.git\n',
        )
        expect(parsed.valid.map(item => `${item.ownerLogin}/${item.repositoryName}`)).toEqual(['obra/superpowers', 'mattpocock/skills'])
        expect(parsed.invalid).toEqual(['bad-line'])
        expect(parsed.duplicates).toBe(1)
        expect(parsed.overLimit).toBe(false)
    })

    it('flags lists above the limit', () => {
        expect(parseRepositoryList('a/one\nb/two\nc/three', 2).overLimit).toBe(true)
        expect(parseRepositoryList('a/one\nb/two', 2).overLimit).toBe(false)
    })
})
