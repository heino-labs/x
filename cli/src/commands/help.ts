import { printResult } from '../shared/output'
import { EXIT } from '../shared/constants'
import { CliError } from '../shared/errors'

export const commands = {
    help: {
        summary: 'Show available commands',
        usage: 'htplus help [command] [--json]',
        examples: ['htplus help', 'htplus help install', 'htplus help --json']
    },
    version: {
        summary: 'Show installed CLI version',
        usage: 'htplus version [--json]',
        examples: ['htplus version', 'htplus version --json', 'htplus --version', 'htplus -v']
    },
    login: {
        summary: 'Log in with OAuth Device Flow or an API token',
        usage: 'htplus login [--token <token>] [--no-open] [--registry <url>] [--json]',
        examples: [
            'htplus login --registry https://skillhub.example.com',
            'htplus login --registry https://skillhub.example.com --no-open',
            'htplus login --token sk_xxx'
        ]
    },
    logout: {
        summary: 'Remove local token',
        usage: 'htplus logout [--registry <url>] [--json]',
        examples: ['htplus logout']
    },
    whoami: {
        summary: 'Verify current token',
        usage: 'htplus whoami [--token <token>] [--registry <url>] [--json]',
        examples: ['htplus whoami', 'htplus whoami --json']
    },
    search: {
        summary: 'Search published skills',
        usage: 'htplus search [query] [--limit <n>] [--registry <url>] [--token <token>] [--json]',
        examples: ['htplus search', 'htplus search pdf', 'htplus search pdf --token sk_xxx']
    },
    install: {
        summary: 'Install a skill locally',
        usage: 'htplus install <coordinate> [--scope <user|project>] [--namespace <slug>] [--version <v>] [--agent <profile>] [--dir <path>] [--force] [--registry <url>] [--token <token>] [--json]',
        examples: [
            'htplus install pdf-parser',
            'htplus install team/my-skill',
            'htplus install @team/my-skill',
            'htplus install team--my-skill',
            'htplus install pdf-parser --scope user',
            'htplus install pdf-parser --scope project --agent codex'
        ]
    },
    repository: {
        summary: 'Install, check or upgrade GitHub repository skills on compatible registries',
        usage: 'htplus repository <install|check|upgrade> <repository-id> [--scope <user|project> (install only)] [--agent <profile>] [--dir <path>] [--registry <url>] [--token <token>] [--check (upgrade only)] [--json]',
        examples: [
            'htplus repository install 123456 --scope project --agent codex',
            'htplus repository install 123456 --dir ./skills --json',
            'htplus repository check 123456 --json',
            'htplus repository upgrade 123456 --agent codex --check'
        ]
    },
    suite: {
        summary: 'Manage Skill Suites on compatible registries',
        usage: 'htplus suite <install|check|upgrade|remove> <coordinate> [options]',
        examples: [
            'htplus suite install @global/marketing --scope user',
            'htplus suite check @global/marketing',
            'htplus suite upgrade @global/marketing --check',
            'htplus suite remove @global/marketing'
        ]
    },
    upgrade: {
        summary: 'Upgrade explicitly selected installed skills',
        usage: 'htplus upgrade <coordinate...> [--namespace <slug>] [--agent <profile>] [--dir <path>] [--registry <url>] [--token <token>] [--check] [--force] [--json]',
        examples: [
            'htplus upgrade @global/htplus-cli',
            'htplus upgrade @team/code-review @team/java-guide --check --json',
            'htplus upgrade code-review --namespace team --agent codex'
        ]
    },
    outdated: {
        summary: 'List installed skills with newer registry versions (read-only)',
        usage: 'htplus outdated [--namespace <slug>] [--agent <profile>] [--dir <path>] [--registry <url>] [--token <token>] [--json]',
        examples: ['htplus outdated', 'htplus outdated --namespace team --agent codex', 'htplus outdated --json']
    },
    sync: {
        summary: 'Synchronize and maintain namespace workspaces',
        usage: 'htplus sync pull --namespace <slug> [--skill <slug>] [options] | htplus sync <status|diff|push> --namespace <slug> [options]',
        examples: [
            'htplus sync pull --namespace team-a --skill code-review',
            'htplus sync status --namespace team-a --json',
            'htplus sync push --all --namespace team-a --submit-review'
        ]
    },
    list: {
        summary: 'List local installs',
        usage: 'htplus list [--agent <profile>] [--dir <path>] [--registry <url>] [--json]',
        examples: ['htplus list', 'htplus list --agent codex']
    },
    remove: {
        summary: 'Remove local or remote skill',
        usage: 'htplus remove <coordinate> [--agent <profile>] [--all] [--remote] [--hard] [--namespace <slug>] [--registry <url>] [--token <token>] [--json]',
        examples: [
            'htplus remove pdf-parser',
            'htplus remove team/my-skill',
            'htplus remove my-skill --namespace team',
            'htplus remove pdf-parser --remote --hard'
        ]
    },
    doctor: {
        summary: 'Maintain inventory, or run explicit read-only health diagnosis',
        usage: 'htplus doctor [--json] | htplus doctor --health [--offline] [--registry <url>] [--token <token>] [--json]',
        examples: ['htplus doctor', 'htplus doctor --json', 'htplus doctor --health', 'htplus doctor --health --offline --json']
    },
    publish: {
        summary: 'Publish a local skill package',
        usage: 'htplus publish <path> [--namespace <slug>] [--visibility <public|namespace-only|private>] [--changelog <text>] [--dry-run] [--registry <url>] [--token <token>] [--json]',
        examples: [
            'htplus publish ./my-skill',
            'htplus publish ./my-skill --namespace myspace',
            'htplus publish ./my-skill --changelog "Fixed the parser"'
        ]
    },
    update: {
        summary: 'Check or update CLI itself',
        usage: 'htplus update [--check] [--json]',
        examples: ['htplus update --check', 'htplus update']
    }
} as const

export function formatCommandList(): string {
    return Object.entries(commands)
        .map(([name, detail]) => `${name.padEnd(10)} ${detail.summary}`)
        .join('\n')
}

export async function helpCommand(args: string[]): Promise<string> {
    const json = args.includes('--json')
    const topic = args.find(arg => !arg.startsWith('--'))
    const detail = topic ? commands[topic as keyof typeof commands] : undefined
    if (topic && !detail) {
        throw new CliError(`unknown help topic: ${topic}`, EXIT.usage, {
            topic,
            next: 'run `htplus help` to list available commands'
        })
    }
    if (json) {
        if (topic && detail) {
            return printResult({ ok: true, command: topic, ...detail }, true)
        }
        return printResult(
            {
                ok: true,
                commands: Object.entries(commands).map(([name, detail]) => ({ name, description: detail.summary }))
            },
            true
        )
    }
    if (topic && detail) {
        return [
            `${topic} - ${detail.summary}`,
            `Usage: ${detail.usage}`,
            'Examples:',
            ...detail.examples.map(example => `  ${example}`)
        ].join('\n')
    }
    return formatCommandList()
}
