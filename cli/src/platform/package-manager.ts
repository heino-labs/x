import { realpathSync } from 'node:fs'
import { CLI_PACKAGE_NAME } from '../shared/constants'

export type InstallMode = 'npx' | 'npm-global' | 'bun-global' | 'unknown'

/** Self-update command per global install mode; a new package manager adds its mode, detection rule and command here. */
export const GLOBAL_UPDATE_COMMANDS: Readonly<Partial<Record<InstallMode, readonly string[]>>> = {
    'npm-global': ['npm', 'install', '-g', `${CLI_PACKAGE_NAME}@latest`],
    'bun-global': ['bun', 'add', '-g', `${CLI_PACKAGE_NAME}@latest`]
}

export interface DetectInstallModeOptions {
    platform?: NodeJS.Platform
    realpath?: (path: string) => string
}

function defaultRealpath(path: string): string {
    try {
        return realpathSync(path)
    } catch {
        return path
    }
}

/**
 * Detect how the CLI was installed from the real path of the running script.
 * Anything not clearly global is `unknown`: a wrong global guess would run a
 * global install instead of updating a project-local or custom installation.
 */
export function detectInstallMode(
    argv: string[] = process.argv,
    env: NodeJS.ProcessEnv = process.env,
    options: DetectInstallModeOptions = {}
): InstallMode {
    const platform = options.platform ?? process.platform
    const script = argv[1] ?? ''
    if (!script) return 'unknown'
    const toSlash = (path: string) => path.replace(/\\/g, '/').replace(/\/+$/, '')
    const raw = toSlash(script)
    const real = toSlash((options.realpath ?? defaultRealpath)(script))
    const has = (segment: string) => raw.includes(segment) || real.includes(segment)

    if (has('/_npx/') || (env.npm_execpath ?? '').includes('npx')) return 'npx'

    const bunInstall = env.BUN_INSTALL ? toSlash(env.BUN_INSTALL) : ''
    if (
        (bunInstall && (raw.startsWith(`${bunInstall}/bin/`) || real.startsWith(`${bunInstall}/install/global/`))) ||
        has('/.bun/bin/') ||
        has('/.bun/install/global/')
    )
        return 'bun-global'

    // Global roots: <prefix>/lib/node_modules on POSIX, <prefix>/node_modules on Windows
    // (default prefix %APPDATA%\npm). A project's own node_modules is never global.
    const pkg = `/node_modules/${CLI_PACKAGE_NAME}/`
    const globalPkg = platform === 'win32' ? `/npm${pkg}` : `/lib${pkg}`
    const prefix = env.npm_config_prefix ? toSlash(env.npm_config_prefix) : ''
    const underPrefix = prefix && real.startsWith(platform === 'win32' ? `${prefix}${pkg}` : `${prefix}/lib${pkg}`)
    if (underPrefix || real.includes(globalPkg)) return 'npm-global'

    return 'unknown'
}
