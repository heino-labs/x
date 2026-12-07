import { useEffect, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { Brain, FileText, FolderGit2, PackageCheck, Play, Search, TerminalSquare } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useInView } from '@/shared/hooks/use-in-view'
import { APP_FRAME_CLASS_NAME } from '@/shared/lib/layout-frame'
import { cn } from '@/shared/lib/utils'

type TreeKey = 'entry' | 'references' | 'scripts' | 'assets'
type CodeKey = 'name' | 'description' | 'body'
type FlowKey = 'install' | 'discover' | 'match' | 'load'

const TREE: TreeKey[] = ['entry', 'references', 'scripts', 'assets']

const CODE: Array<{ text: string; key?: CodeKey }> = [
    { text: '---' },
    { text: 'name: my-skill', key: 'name' },
    { text: 'description: When to use it', key: 'description' },
    { text: '---' },
    { text: '' },
    { text: '# Instructions the model reads', key: 'body' },
]

const FLOW: Array<{ key: FlowKey; icon: typeof Search }> = [
    { key: 'install', icon: TerminalSquare },
    { key: 'discover', icon: Search },
    { key: 'match', icon: Brain },
    { key: 'load', icon: Play },
]

// What each flow step actually touches in the package, following the SKILL.md protocol.
const FOCUS: Record<FlowKey, { tree: TreeKey[]; code: CodeKey[] }> = {
    install: { tree: ['entry', 'references', 'scripts', 'assets'], code: [] },
    discover: { tree: ['entry'], code: ['name', 'description'] },
    match: { tree: ['entry'], code: ['description'] },
    load: { tree: ['references', 'scripts', 'assets'], code: ['body'] },
}

const STEP_MS = 2800

function delay(ms: number) {
    return { '--reveal-delay': `${ms}ms` } as CSSProperties
}

/**
 * Explains what a skill package contains and how an agent moves from discovery to
 * loading it into the model context. Content mirrors the SKILL.md protocol, so the
 * page describes real behaviour instead of a generic "AI" diagram.
 * The flow plays step by step once visible; hovering a step pins it.
 */
export function LandingSkillAnatomy() {
    const { t } = useTranslation()
    const { ref, inView } = useInView()
    const [active, setActive] = useState(0)
    const [pinned, setPinned] = useState(false)
    const [reducedMotion] = useState(
        () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true,
    )
    const playing = inView && !pinned && !reducedMotion

    useEffect(() => {
        if (!playing) return
        const timer = window.setInterval(() => setActive(index => (index + 1) % FLOW.length), STEP_MS)
        return () => window.clearInterval(timer)
    }, [playing])

    const focus = FOCUS[FLOW[active].key]

    return (
        <section
            ref={ref}
            className={cn(`${APP_FRAME_CLASS_NAME} max-w-5xl py-12 md:py-14`, inView && 'in-view')}
            style={{ '--landing-step-ms': `${STEP_MS}ms` } as CSSProperties}
        >
            <div className="landing-reveal mb-8 max-w-2xl space-y-2">
                <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
                    {t('portal.anatomy.eyebrow')}
                </span>
                <h2 className="text-xl font-semibold tracking-tight text-foreground md:text-2xl">{t('portal.anatomy.title')}</h2>
                <p className="text-sm text-muted-foreground md:text-base">{t('portal.anatomy.subtitle')}</p>
            </div>

            <div className="grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                <div className="landing-reveal rounded-2xl border border-border/70 bg-card p-5 shadow-sm" style={delay(100)}>
                    <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        <FolderGit2 className="h-4 w-4" aria-hidden="true" />
                        {t('portal.anatomy.tree.label')}
                    </div>
                    <div
                        className={cn(
                            'rounded-xl border bg-secondary/40 p-3 font-mono text-[13px] leading-7 transition-[border-color,box-shadow] duration-500',
                            focus.tree.length === TREE.length
                                ? 'border-primary/40 shadow-[0_0_0_4px_hsl(var(--primary)/0.08)]'
                                : 'border-border/60',
                        )}
                    >
                        <div className="px-2 text-muted-foreground">my-skill/</div>
                        {TREE.map((key, index) => (
                            <div key={key} className="landing-reveal" style={delay(250 + index * 90)}>
                                <HighlightLine active={focus.tree.includes(key)} className="pl-6">
                                    <span className={key === 'entry' ? 'font-semibold' : undefined}>{t(`portal.anatomy.tree.${key}`)}</span>
                                </HighlightLine>
                            </div>
                        ))}
                    </div>

                    <div className="mt-4 rounded-xl border border-border/60 bg-background p-3">
                        <div className="mb-2 flex items-center gap-2 px-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                            {t('portal.anatomy.tree.frontmatter')}
                        </div>
                        <div className="overflow-x-auto whitespace-pre font-mono text-[12px] leading-6 text-foreground">
                            {CODE.map((line, index) => (
                                <div key={index} className="landing-reveal" style={delay(400 + index * 70)}>
                                    <HighlightLine active={line.key !== undefined && focus.code.includes(line.key)}>
                                        {line.text || ' '}
                                        {line.key === 'body' && (
                                            <span
                                                aria-hidden="true"
                                                className="landing-caret ml-0.5 inline-block h-3.5 w-[7px] translate-y-0.5 bg-primary/70"
                                            />
                                        )}
                                    </HighlightLine>
                                </div>
                            ))}
                        </div>
                        <dl className="mt-3 space-y-1.5 px-2 text-xs text-muted-foreground">
                            <div className="flex gap-2">
                                <dt className="min-w-24 shrink-0 font-mono text-foreground">name</dt>
                                <dd>{t('portal.anatomy.tree.nameHint')}</dd>
                            </div>
                            <div className="flex gap-2">
                                <dt className="min-w-24 shrink-0 font-mono text-foreground">description</dt>
                                <dd>{t('portal.anatomy.tree.descriptionHint')}</dd>
                            </div>
                        </dl>
                    </div>
                </div>

                <div>
                    <div className="relative">
                        <span aria-hidden="true" className="pointer-events-none absolute bottom-6 left-[19px] top-6 w-px bg-border">
                            <span
                                className="absolute inset-x-0 top-0 bg-gradient-to-b from-primary/40 to-primary transition-[height] duration-700 ease-out"
                                style={{ height: `${(active / (FLOW.length - 1)) * 100}%` }}
                            />
                        </span>
                        <ol className="space-y-3" onMouseLeave={() => setPinned(false)}>
                            {FLOW.map((step, index) => {
                                const Icon = step.icon
                                const isActive = index === active
                                const isDone = index < active
                                return (
                                    <li
                                        key={step.key}
                                        className="landing-reveal relative flex gap-4"
                                        style={delay(200 + index * 120)}
                                        onMouseEnter={() => {
                                            setActive(index)
                                            setPinned(true)
                                        }}
                                    >
                                        <span className="relative z-10 h-10 w-10 flex-shrink-0 self-start">
                                            {isActive && (
                                                <span
                                                    aria-hidden="true"
                                                    className="landing-pulse absolute inset-0 rounded-xl ring-2 ring-primary/50"
                                                />
                                            )}
                                            <span
                                                className={cn(
                                                    'relative flex h-10 w-10 items-center justify-center rounded-xl ring-1 transition-colors duration-300',
                                                    isActive
                                                        ? 'bg-primary text-primary-foreground ring-primary/40'
                                                        : isDone
                                                          ? 'bg-primary/15 text-primary ring-primary/30'
                                                          : 'bg-card text-muted-foreground ring-border',
                                                )}
                                            >
                                                <Icon className="h-4 w-4" aria-hidden="true" />
                                            </span>
                                        </span>
                                        <div
                                            className={cn(
                                                'relative min-w-0 flex-1 overflow-hidden rounded-2xl border bg-card p-4 shadow-sm transition-[border-color,box-shadow,transform] duration-300',
                                                isActive
                                                    ? 'translate-x-1 border-primary/40 shadow-[0_14px_32px_-20px_hsl(var(--primary)/0.6)] motion-reduce:translate-x-0'
                                                    : 'border-border/70',
                                            )}
                                        >
                                            <div className="flex items-baseline gap-2">
                                                <span
                                                    className={cn(
                                                        'font-mono text-[10px] font-semibold uppercase tracking-[0.16em] transition-colors duration-300',
                                                        isActive ? 'text-primary' : 'text-muted-foreground',
                                                    )}
                                                >
                                                    {t('portal.anatomy.flow.label')} 0{index + 1}
                                                </span>
                                                <h3 className="text-sm font-semibold text-foreground">
                                                    {t(`portal.anatomy.flow.steps.${step.key}.title`)}
                                                </h3>
                                            </div>
                                            <p className="mt-1.5 text-[13px] leading-6 text-muted-foreground">
                                                {t(`portal.anatomy.flow.steps.${step.key}.description`)}
                                            </p>
                                            {isActive && playing && (
                                                <span
                                                    key={active}
                                                    aria-hidden="true"
                                                    className="landing-progress absolute inset-x-0 bottom-0 h-0.5 origin-left bg-primary/70"
                                                />
                                            )}
                                        </div>
                                    </li>
                                )
                            })}
                        </ol>
                    </div>
                    <p
                        className="landing-reveal mt-4 flex items-start gap-2 rounded-xl bg-secondary/50 p-4 text-xs leading-6 text-muted-foreground"
                        style={delay(700)}
                    >
                        <PackageCheck className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" aria-hidden="true" />
                        {t('portal.anatomy.flow.note')}
                    </p>
                </div>
            </div>
        </section>
    )
}

function HighlightLine({ active, className, children }: { active: boolean; className?: string; children: ReactNode }) {
    return (
        <div
            className={cn(
                'relative rounded-md px-2 transition-colors duration-300',
                active ? 'bg-primary/10 text-foreground' : 'text-muted-foreground',
                className,
            )}
        >
            <span
                aria-hidden="true"
                className={cn(
                    'absolute inset-y-1 left-0 w-0.5 rounded-full bg-primary transition-opacity duration-300',
                    active ? 'opacity-100' : 'opacity-0',
                )}
            />
            {children}
        </div>
    )
}
