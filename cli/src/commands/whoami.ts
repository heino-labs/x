import { SkillHubClient } from '../clients/htplus-client'
import { resolveCommandContext } from '../services/registry-context'
import { CliError } from '../shared/errors'
import { EXIT } from '../shared/constants'

export interface WhoamiCommandOptions {
    registry?: string
    token?: string
    json?: boolean
}

export async function whoamiCommand(options: WhoamiCommandOptions): Promise<string> {
    const { registry, token } = await resolveCommandContext(options)
    if (!token) {
        throw new CliError('not logged in', EXIT.auth, { registry, next: 'run `htplus login`' })
    }
    const user = await new SkillHubClient(registry, token).whoami()
    if (options.json) {
        return JSON.stringify({
            ok: true,
            registry,
            handle: user.handle,
            displayName: user.displayName,
            capabilities: user.capabilities ?? null,
            legacyCompat: user.legacyCompat ?? false,
            expiresAt: user.expiresAt ?? null
        })
    }
    return [
        `Registry: ${registry}`,
        `Handle: ${user.handle}`,
        `Name: ${user.displayName}`,
        `Capabilities: ${user.capabilities?.join(', ') ?? 'unavailable (older server or session)'}`,
        `Legacy compatibility: ${user.legacyCompat ? 'yes' : 'no'}`,
        `Expires: ${user.expiresAt ?? 'not reported'}`
    ].join('\n')
}
