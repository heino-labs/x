import { useMemo, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { Check, Copy, FolderOpen, FolderTree, Sparkles, UserRound } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { cn } from '@/shared/lib/utils'
import { useCopyToClipboard } from '@/shared/lib/clipboard'
import { resolvePublicRegistryUrl } from '@/shared/lib/registry-url'
import {
    AUTO_INSTALL_AGENT,
    INSTALL_AGENTS,
    findInstallAgent,
    installTargetDir,
    resolveInstallScope,
    supportedScopes,
    type InstallScope,
} from './install-agents'

interface InstallCommandProps {
    analyticsId?: string
    skillhubAnalyticsId?: string
    namespace: string
    slug: string
    version?: string
}

export function buildSkillhubCoordinate(namespace: string, slug: string): string {
    return `@${namespace}/${slug}`
}

/** Restrict copied commands to version tokens that are safe across common shells. */
export function isPortableSkillVersion(value: string): boolean {
    return /^[A-Za-z0-9][A-Za-z0-9._+-]{0,63}$/.test(value)
}

export function getBaseUrl(): string {
    if (typeof window === 'undefined') {
        return ''
    }
    const runtimeConfig = window.__SKILLHUB_RUNTIME_CONFIG__
    return resolvePublicRegistryUrl(runtimeConfig?.appBaseUrl, `${window.location.protocol}//${window.location.host}`)
}

export interface InstallTargetOptions {
    agent?: string
    scope?: InstallScope
}

export function buildSkillhubInstallCommand(
    namespace: string,
    slug: string,
    baseUrl: string,
    version?: string,
    target: InstallTargetOptions = {},
): string {
    if (version && !isPortableSkillVersion(version)) {
        return ''
    }
    const coordinate = buildSkillhubCoordinate(namespace, slug)
    const versionArg = version ? ` --version ${version}` : ''
    const agent = findInstallAgent(target.agent)
    const targetArgs = agent
        ? ` --agent ${agent.id} --scope ${resolveInstallScope(agent, target.scope ?? 'project')}`
        : ''
    return `npx @htplus/skillhub@latest install ${coordinate}${versionArg}${targetArgs} --registry ${baseUrl}`
}

const INSTALL_TARGET_STORAGE_KEY = 'htplus.install-target'

interface StoredInstallTarget {
    agent: string
    scope: InstallScope
}

function readStoredInstallTarget(): StoredInstallTarget {
    const fallback: StoredInstallTarget = { agent: AUTO_INSTALL_AGENT, scope: 'project' }
    if (typeof window === 'undefined') {
        return fallback
    }
    try {
        const parsed = JSON.parse(window.localStorage.getItem(INSTALL_TARGET_STORAGE_KEY) ?? 'null') as Partial<StoredInstallTarget> | null
        return {
            agent: parsed?.agent && findInstallAgent(parsed.agent) ? parsed.agent : AUTO_INSTALL_AGENT,
            scope: parsed?.scope === 'user' ? 'user' : 'project',
        }
    } catch {
        return fallback
    }
}

/** Remembers the last agent and scope so the next skill page opens with the same choice. */
function useInstallTarget() {
    const [target, setTarget] = useState<StoredInstallTarget>(readStoredInstallTarget)

    const update = (next: Partial<StoredInstallTarget>) => {
        setTarget(current => {
            const merged = { ...current, ...next }
            try {
                window.localStorage.setItem(INSTALL_TARGET_STORAGE_KEY, JSON.stringify(merged))
            } catch {
                // Storage can be unavailable (private mode, quota); the choice still applies to this page.
            }
            return merged
        })
    }

    return [target, update] as const
}

interface CommandBlockProps {
    analyticsId?: string
    command: string
}

const installMethodTabTriggerClass =
    "relative border-b-0 px-1 py-2 text-xs after:absolute after:bottom-[-1px] after:left-1/2 after:h-0.5 after:w-6 after:-translate-x-1/2 after:rounded-full after:bg-transparent after:content-[''] data-[state=active]:after:bg-primary"

interface CommandSegment {
    flag?: string
    value?: string
}

export function splitCommandSegments(command: string): CommandSegment[] {
    const tokens = command.split(' ').filter(Boolean)
    const segments: CommandSegment[] = []
    for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i]
        if (token.startsWith('--')) {
            const next = tokens[i + 1]
            const hasValue = next !== undefined && !next.startsWith('--')
            segments.push({ flag: token, value: hasValue ? next : undefined })
            if (hasValue) i++
        } else {
            segments.push({ value: token })
        }
    }
    return segments
}

function CommandBlock({ command, analyticsId }: CommandBlockProps) {
    const { t } = useTranslation()
    const [copied, copy] = useCopyToClipboard()

    const handleCopy = async () => {
        try {
            await copy(command)
        } catch (err) {
            console.error('Failed to copy:', err)
        }
    }

    return (
        <div className="relative overflow-hidden rounded-xl border border-border/60 bg-muted/50">
            <Button
                data-analytics-id={analyticsId}
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleCopy}
                title={copied ? t('copyButton.copied') : t('copyButton.copy')}
                aria-label={copied ? t('copyButton.copied') : t('copyButton.copy')}
                className="absolute right-2 top-2 z-10 h-8 w-8 rounded-md bg-background/80 backdrop-blur hover:bg-background"
            >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
            <pre className="px-4 py-3 pr-14 whitespace-pre-wrap">
                <code className="font-mono text-[13px] leading-relaxed text-foreground whitespace-pre-wrap sm:text-sm">
                    {splitCommandSegments(command).map((segment, index) => (
                        <span key={index}>
                            {index > 0 && ' '}
                            <span className="inline-block max-w-full [overflow-wrap:anywhere]">
                                {segment.flag && <span className="text-muted-foreground">{segment.flag}</span>}
                                {segment.flag && segment.value && ' '}
                                {segment.value}
                            </span>
                        </span>
                    ))}
                </code>
            </pre>
        </div>
    )
}

const scopeIcons = { project: FolderTree, user: UserRound } as const

interface ScopeToggleProps {
    value: InstallScope
    available: InstallScope[]
    onChange: (scope: InstallScope) => void
}

function ScopeToggle({ value, available, onChange }: ScopeToggleProps) {
    const { t } = useTranslation()
    const scopes: InstallScope[] = ['project', 'user']

    return (
        <div
            role="radiogroup"
            aria-label={t('skillDetail.installTarget.scopeLabel')}
            className="grid grid-cols-2 gap-1 rounded-lg border border-border/60 bg-muted/40 p-1"
        >
            {scopes.map(scope => {
                const Icon = scopeIcons[scope]
                const active = value === scope
                const disabled = !available.includes(scope)
                return (
                    <button
                        key={scope}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        disabled={disabled}
                        data-analytics-id={`skill.command.scope.${scope}`}
                        onClick={() => onChange(scope)}
                        className={cn(
                            'flex min-w-0 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors',
                            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                            'disabled:cursor-not-allowed disabled:opacity-40',
                            active
                                ? 'bg-background text-foreground shadow-sm ring-1 ring-border/70'
                                : 'text-muted-foreground hover:text-foreground',
                        )}
                    >
                        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{t(`skillDetail.installTarget.scope.${scope}`)}</span>
                    </button>
                )
            })}
        </div>
    )
}

function InstallDestination({ agentId, scope }: { agentId: string; scope: InstallScope }) {
    const agent = findInstallAgent(agentId)
    const code = <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px] text-foreground" />
    let i18nKey: string
    let dir: string
    if (!agent) {
        i18nKey = 'skillDetail.installTarget.destination.auto'
        dir = '.agents/skills/'
    } else {
        const resolvedScope = resolveInstallScope(agent, scope)
        i18nKey = `skillDetail.installTarget.destination.${resolvedScope}`
        dir = installTargetDir(agent, resolvedScope)
    }

    return (
        <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground" data-testid="install-destination">
            <FolderOpen className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="min-w-0 [overflow-wrap:anywhere]">
                <Trans i18nKey={i18nKey} values={{ dir }} components={{ code }} />
            </span>
        </p>
    )
}

export function InstallCommand({ namespace, slug, version, analyticsId, skillhubAnalyticsId }: InstallCommandProps) {
    const { t } = useTranslation()
    const baseUrl = useMemo(() => getBaseUrl(), [])
    const [target, setTarget] = useInstallTarget()
    const agent = findInstallAgent(target.agent)
    const scope = agent ? resolveInstallScope(agent, target.scope) : target.scope
    const skillhubCommand = useMemo(
        () => buildSkillhubInstallCommand(namespace, slug, baseUrl, version, { agent: agent?.id, scope }),
        [agent?.id, baseUrl, namespace, scope, slug, version],
    )
    const popularAgents = INSTALL_AGENTS.filter(item => item.popular)
    const otherAgents = INSTALL_AGENTS.filter(item => !item.popular)

    return (
        <Tabs defaultValue="skillhub" className="space-y-3">
            <TabsList className="w-full gap-6 border-border/70 bg-transparent p-0 text-xs">
                <TabsTrigger data-analytics-id={skillhubAnalyticsId} value="skillhub" className={installMethodTabTriggerClass}>
                    {t('skillDetail.installMethodSkillhub')}
                </TabsTrigger>
            </TabsList>
            <TabsContent value="skillhub" className="space-y-3">
                <div className="space-y-1.5">
                    <span id="install-agent-label" className="text-xs font-medium text-muted-foreground">
                        {t('skillDetail.installTarget.agentLabel')}
                    </span>
                    <Select value={target.agent} onValueChange={value => setTarget({ agent: value })}>
                        <SelectTrigger
                            aria-labelledby="install-agent-label"
                            data-analytics-id="skill.command.agent.select"
                            data-testid="install-agent-select"
                        >
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={AUTO_INSTALL_AGENT}>
                                <span className="flex items-center gap-2">
                                    <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                                    {t('skillDetail.installTarget.auto')}
                                </span>
                            </SelectItem>
                            <SelectSeparator />
                            <SelectGroup>
                                <SelectLabel className="text-xs font-medium text-muted-foreground">
                                    {t('skillDetail.installTarget.popular')}
                                </SelectLabel>
                                {popularAgents.map(item => (
                                    <SelectItem key={item.id} value={item.id}>
                                        {item.label}
                                    </SelectItem>
                                ))}
                            </SelectGroup>
                            <SelectSeparator />
                            <SelectGroup>
                                <SelectLabel className="text-xs font-medium text-muted-foreground">
                                    {t('skillDetail.installTarget.others')}
                                </SelectLabel>
                                {otherAgents.map(item => (
                                    <SelectItem key={item.id} value={item.id}>
                                        {item.label}
                                    </SelectItem>
                                ))}
                            </SelectGroup>
                        </SelectContent>
                    </Select>
                </div>

                {agent && (
                    <div className="space-y-1.5">
                        <span className="text-xs font-medium text-muted-foreground">
                            {t('skillDetail.installTarget.scopeLabel')}
                        </span>
                        <ScopeToggle value={scope} available={supportedScopes(agent)} onChange={next => setTarget({ scope: next })} />
                    </div>
                )}

                {skillhubCommand ? (
                    <>
                        <CommandBlock analyticsId={analyticsId} command={skillhubCommand} />
                        <InstallDestination agentId={target.agent} scope={scope} />
                    </>
                ) : (
                    <p role="alert" className="text-sm text-destructive">
                        {t('skillDetail.installCommandUnsafeVersion')}
                    </p>
                )}
            </TabsContent>
        </Tabs>
    )
}
