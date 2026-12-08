import { describe, expect, it } from 'vitest'
import { buildSkillhubInstallCommand, splitCommandSegments } from './install-command'
import { INSTALL_AGENTS, findInstallAgent, installTargetDir, resolveInstallScope } from './install-agents'

const BASE = 'https://hub.example.com'

describe('buildSkillhubInstallCommand', () => {
    it('keeps the auto-detect command unchanged without an agent', () => {
        expect(buildSkillhubInstallCommand('global', 'demo', BASE, '1.0.0')).toBe(
            'npx @htplus/skillhub@latest install @global/demo --version 1.0.0 --registry https://hub.example.com',
        )
    })

    it('adds --agent and --scope for a selected agent', () => {
        expect(buildSkillhubInstallCommand('team', 'demo', BASE, '1.0.0', { agent: 'claude-code', scope: 'project' })).toBe(
            'npx @htplus/skillhub@latest install @team/demo --version 1.0.0 --agent claude-code --scope project --registry https://hub.example.com',
        )
        expect(buildSkillhubInstallCommand('team', 'demo', BASE, undefined, { agent: 'codex', scope: 'user' })).toBe(
            'npx @htplus/skillhub@latest install @team/demo --agent codex --scope user --registry https://hub.example.com',
        )
    })

    it('forces user scope for agents without a project folder', () => {
        expect(buildSkillhubInstallCommand('global', 'demo', BASE, '1.0.0', { agent: 'astudio', scope: 'project' })).toContain(
            '--agent astudio --scope user',
        )
    })

    it('ignores unknown agent ids', () => {
        expect(buildSkillhubInstallCommand('global', 'demo', BASE, '1.0.0', { agent: 'rm -rf', scope: 'project' })).not.toContain('--agent')
    })

    it('refuses unsafe versions', () => {
        expect(buildSkillhubInstallCommand('global', 'demo', BASE, '1.0;rm', { agent: 'codex' })).toBe('')
    })
})

describe('splitCommandSegments', () => {
    it('keeps each flag with its value', () => {
        expect(splitCommandSegments('npx pkg install @a/b --version 1.0.0 --force --scope user')).toEqual([
            { value: 'npx' },
            { value: 'pkg' },
            { value: 'install' },
            { value: '@a/b' },
            { flag: '--version', value: '1.0.0' },
            { flag: '--force', value: undefined },
            { flag: '--scope', value: 'user' },
        ])
    })
})

describe('install agents', () => {
    it('resolves the target folder per scope', () => {
        const pi = findInstallAgent('pi')!
        expect(installTargetDir(pi, 'project')).toBe('.pi/skills/')
        expect(installTargetDir(pi, 'user')).toBe('~/.pi/agent/skills/')
        expect(resolveInstallScope(findInstallAgent('astudio')!, 'project')).toBe('user')
    })

    it('matches the CLI agent profiles', () => {
        const profileSources = import.meta.glob<string>('../../../../cli/src/agents/profiles/*.ts', {
            query: '?raw',
            import: 'default',
            eager: true,
        })
        expect(Object.keys(profileSources).length).toBeGreaterThan(0)
        const cliAgents = new Map<string, { project: string | null; user: string }>()
        for (const source of Object.values(profileSources)) {
            const match = source.match(/makeProfile\('([^']+)', '[^']*', '([^']+)', '([^']+)'\)/)
            if (match && match[1] !== 'generic') {
                cliAgents.set(match[1], { project: `${match[2]}/`, user: `~/${match[3]}/` })
            }
        }
        cliAgents.set('astudio', { project: null, user: '~/.acode/skills/' })

        const webAgents = new Map(INSTALL_AGENTS.map(agent => [agent.id, { project: agent.projectDir, user: agent.userDir }]))
        expect(webAgents).toEqual(cliAgents)
    })
})
