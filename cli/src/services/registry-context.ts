import { ConfigStore } from '../stores/config-store'
import { CredentialsStore } from '../stores/credentials-store'
import { resolveRegistry, resolveToken } from './registry-service'

type RegistryArgs = { registry?: string | undefined }
type TokenArgs = { token?: string | undefined }

/** Effective registry for a command: argument -> SKILLHUB_REGISTRY -> config -> built-in default. */
export async function resolveCommandRegistry(options: RegistryArgs, env: NodeJS.ProcessEnv = process.env): Promise<string> {
    return resolveRegistry(options, env, await new ConfigStore().read())
}

/**
 * Token lookup per registry: argument -> SKILLHUB_TOKEN -> that registry's stored credential.
 * The one place commands obtain tokens, so a new token source is added here, not per command.
 */
export function commandTokenResolver(
    options: TokenArgs,
    env: NodeJS.ProcessEnv = process.env
): (registry: string) => Promise<string | undefined> {
    const credentials = new CredentialsStore()
    return async registry => resolveToken(options, env, await credentials.getToken(registry))
}

/** Registry and its token for commands that talk to a single registry. */
export async function resolveCommandContext(
    options: RegistryArgs & TokenArgs,
    env: NodeJS.ProcessEnv = process.env
): Promise<{ registry: string; token: string | undefined }> {
    const registry = await resolveCommandRegistry(options, env)
    return { registry, token: await commandTokenResolver(options, env)(registry) }
}
