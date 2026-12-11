import { SkillHubClient } from '../clients/htplus-client'
import { resolveCommandContext } from '../services/registry-context'

export interface SearchCommandOptions {
    registry?: string
    token?: string
    limit?: number
    json?: boolean
}

export async function searchCommand(query: string, options: SearchCommandOptions): Promise<string> {
    const { registry, token } = await resolveCommandContext(options)
    const client = new SkillHubClient(registry, token)
    const result = await client.search(query ?? '', options.limit ?? 20)
    if (options.json) {
        return JSON.stringify({ ok: true, items: result.items, total: result.total })
    }
    if (result.items.length === 0) return 'No skills found.'
    return result.items.map(item => `${item.namespace}/${item.slug}  ${item.latestVersion ?? '-'}  ${item.summary ?? ''}`).join('\n')
}
