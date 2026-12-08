/**
 * Install targets supported by the HT PLUS CLI (`--agent <id>`).
 *
 * Mirrors the agent profiles in `cli/src/agents/profiles/` and the
 * "Agent Directories" table in `cli/README.md`. Keep the three in sync.
 */

export type InstallScope = 'project' | 'user'

export interface InstallAgent {
    id: string
    label: string
    projectDir: string | null
    userDir: string
    popular?: boolean
}

export const AUTO_INSTALL_AGENT = 'auto'

export const INSTALL_AGENTS: readonly InstallAgent[] = [
    { id: 'claude-code', label: 'Claude Code', projectDir: '.claude/skills/', userDir: '~/.claude/skills/', popular: true },
    { id: 'codex', label: 'Codex', projectDir: '.codex/skills/', userDir: '~/.codex/skills/', popular: true },
    { id: 'cursor', label: 'Cursor', projectDir: '.cursor/skills/', userDir: '~/.cursor/skills/', popular: true },
    {
        id: 'github-copilot',
        label: 'GitHub Copilot',
        projectDir: '.github-copilot/skills/',
        userDir: '~/.github-copilot/skills/',
        popular: true,
    },
    { id: 'gemini-cli', label: 'Gemini CLI', projectDir: '.gemini/skills/', userDir: '~/.gemini/skills/', popular: true },
    { id: 'windsurf', label: 'Windsurf', projectDir: '.windsurf/skills/', userDir: '~/.windsurf/skills/', popular: true },
    { id: 'astudio', label: 'AStudio', projectDir: null, userDir: '~/.acode/skills/' },
    { id: 'dsh', label: 'DeepSeek Harness', projectDir: '.dsh/skills/', userDir: '~/.dsh/skills/' },
    { id: 'kilo', label: 'Kilo', projectDir: '.kilo/skills/', userDir: '~/.kilo/skills/' },
    { id: 'kiro-cli', label: 'Kiro CLI', projectDir: '.kiro/skills/', userDir: '~/.kiro/skills/' },
    { id: 'opencode', label: 'OpenCode', projectDir: '.opencode/skills/', userDir: '~/.opencode/skills/' },
    { id: 'openhands', label: 'OpenHands', projectDir: '.openhands/skills/', userDir: '~/.openhands/skills/' },
    { id: 'pi', label: 'Pi', projectDir: '.pi/skills/', userDir: '~/.pi/agent/skills/' },
    { id: 'roo', label: 'Roo', projectDir: '.roo/skills/', userDir: '~/.roo/skills/' },
    { id: 'trae', label: 'Trae', projectDir: '.trae/skills/', userDir: '~/.trae/skills/' },
    { id: 'trae-cn', label: 'Trae CN', projectDir: '.trae-cn/skills/', userDir: '~/.trae-cn/skills/' },
    { id: 'zcode', label: 'ZCode', projectDir: '.zcode/skills/', userDir: '~/.zcode/skills/' },
]

export function findInstallAgent(id: string | null | undefined): InstallAgent | undefined {
    return INSTALL_AGENTS.find(agent => agent.id === id)
}

/** Scopes the CLI accepts for an agent; AStudio only has a user folder. */
export function supportedScopes(agent: InstallAgent): InstallScope[] {
    return agent.projectDir ? ['project', 'user'] : ['user']
}

/** Returns the scope to use, falling back to one the agent supports. */
export function resolveInstallScope(agent: InstallAgent, preferred: InstallScope): InstallScope {
    const scopes = supportedScopes(agent)
    return scopes.includes(preferred) ? preferred : scopes[0]
}

export function installTargetDir(agent: InstallAgent, scope: InstallScope): string {
    return scope === 'project' && agent.projectDir ? agent.projectDir : agent.userDir
}
