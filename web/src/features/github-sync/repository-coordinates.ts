export const MAX_REPOSITORIES_PER_BATCH = 50

export type RepositoryCoordinate = { ownerLogin: string; repositoryName: string; line: string }

export type ParsedRepositoryList = {
    valid: RepositoryCoordinate[]
    invalid: string[]
    duplicates: number
    overLimit: boolean
}

/** Accepts `owner/repository` or a `https://github.com/owner/repository` URL. */
export function parseRepositoryCoordinate(value: string): RepositoryCoordinate | null {
    const line = value.trim()
    const parts = line
        .replace(/^https:\/\/github\.com\//i, '')
        .replace(/\/$/, '')
        .replace(/\.git$/i, '')
        .split('/')
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
        return null
    }
    return { ownerLogin: parts[0], repositoryName: parts[1], line }
}

/** One repository per line; blank lines are ignored and repeats are dropped case-insensitively. */
export function parseRepositoryList(text: string, limit = MAX_REPOSITORIES_PER_BATCH): ParsedRepositoryList {
    const valid: RepositoryCoordinate[] = []
    const invalid: string[] = []
    const seen = new Set<string>()
    let duplicates = 0
    for (const raw of text.split(/\r?\n/)) {
        const line = raw.trim()
        if (!line) {
            continue
        }
        const coordinate = parseRepositoryCoordinate(line)
        if (!coordinate) {
            invalid.push(line)
            continue
        }
        const key = `${coordinate.ownerLogin}/${coordinate.repositoryName}`.toLowerCase()
        if (seen.has(key)) {
            duplicates += 1
            continue
        }
        seen.add(key)
        valid.push(coordinate)
    }
    return { valid, invalid, duplicates, overLimit: valid.length > limit }
}
