import { useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Code2, Gem, Github, MessageSquare, MousePointer2, Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib/utils'

type Tone = 'info' | 'warning' | 'success' | 'primary' | 'pink' | 'neutral'

interface ClientNode {
    name: string
    icon: LucideIcon
    tone: Tone
    left: string
    top: string
}

const REGISTRY = { left: '50%', top: '50%' }

const TONES: Record<Tone, { card: string; icon: string }> = {
    info: { card: 'border-info/40 bg-info/10', icon: 'bg-info/15 text-info' },
    warning: { card: 'border-warning/40 bg-warning/10', icon: 'bg-warning/15 text-warning' },
    success: { card: 'border-success/40 bg-success/10', icon: 'bg-success/15 text-success' },
    primary: { card: 'border-primary/40 bg-primary/10', icon: 'bg-primary/15 text-primary' },
    pink: { card: 'border-destructive/40 bg-destructive/10', icon: 'bg-destructive/15 text-destructive' },
    neutral: { card: 'border-border bg-muted/40', icon: 'bg-secondary text-foreground' },
}

const CLIENTS: ClientNode[] = [
    { name: 'Copilot', icon: Github, tone: 'info', left: '19.17%', top: '17.78%' },
    { name: 'Claude', icon: Sparkles, tone: 'warning', left: '19.17%', top: '50%' },
    { name: 'ChatGPT', icon: MessageSquare, tone: 'success', left: '19.17%', top: '82.22%' },
    { name: 'Codex', icon: Code2, tone: 'primary', left: '80.83%', top: '17.78%' },
    { name: 'Cursor', icon: MousePointer2, tone: 'pink', left: '80.83%', top: '50%' },
    { name: 'Gemini', icon: Gem, tone: 'neutral', left: '80.83%', top: '82.22%' },
]

const EDGES: Array<[number, number]> = [
    [92, 64],
    [92, 180],
    [92, 296],
    [388, 64],
    [388, 180],
    [388, 296],
]

function ClientCard({ icon: Icon, name, tone, active }: { icon: LucideIcon; name: string; tone: Tone; active: boolean }) {
    const style = TONES[tone]
    return (
        <div
            className={cn(
                'flex items-center gap-2.5 rounded-xl border bg-card/80 px-3.5 py-2.5 shadow-sm backdrop-blur transition-[transform,box-shadow] duration-300',
                style.card,
                active && 'scale-110 shadow-[0_10px_28px_-12px_hsl(var(--primary)/0.6)]',
            )}
        >
            <span className={cn('flex h-8 w-8 items-center justify-center rounded-lg', style.icon)}>
                <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="whitespace-nowrap text-sm font-semibold leading-tight text-foreground">{name}</span>
        </div>
    )
}

/**
 * Decorative hub of AI assistants connected to the company registry.
 * Packets flow from the registry to each client; hovering a client traces its connector.
 */
export function LandingWorkflow({ className }: { className?: string }) {
    const { t } = useTranslation()
    const [active, setActive] = useState<number | null>(null)

    return (
        <div
            className={cn('relative mx-auto aspect-[4/3] w-full max-w-[580px]', className)}
            role="img"
            aria-label={t('portal.workflow.caption')}
        >
            <div
                className="landing-blob pointer-events-none absolute left-1/2 top-1/2 h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/15 blur-3xl md:h-64 md:w-64"
                aria-hidden="true"
            />

            <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 480 360" fill="none" aria-hidden="true">
                <circle
                    cx={240}
                    cy={180}
                    r={92}
                    strokeWidth={1}
                    strokeDasharray="2 6"
                    className="landing-spin stroke-primary/30"
                    style={{ transformOrigin: '240px 180px' }}
                />
                {EDGES.map(([x, y], index) => {
                    const path = `M240 180 L${x} ${y}`
                    const highlighted = active === index
                    const dimmed = active !== null && !highlighted
                    return (
                        <g key={path} className={cn('transition-opacity duration-300', dimmed && 'opacity-20')}>
                            <path
                                d={path}
                                pathLength={1}
                                strokeWidth={1.5}
                                strokeLinecap="round"
                                className="landing-draw stroke-border"
                                style={{ animationDelay: `${150 + index * 90}ms` }}
                            />
                            <path
                                d={path}
                                strokeWidth={highlighted ? 2.25 : 1.5}
                                strokeLinecap="round"
                                className={cn(
                                    'landing-flow-line transition-[stroke-width,opacity] duration-300',
                                    highlighted ? 'stroke-primary' : 'stroke-primary/40',
                                )}
                            />
                            {/* Negative begin offsets stagger packets without a frame parked at the SVG origin. */}
                            <g className="landing-packet">
                                <circle r={6} className="fill-primary/20">
                                    <animateMotion dur="2.6s" begin={`-${index * 0.43}s`} repeatCount="indefinite" path={path} />
                                </circle>
                                <circle r={2.75} className="fill-primary">
                                    <animateMotion dur="2.6s" begin={`-${index * 0.43}s`} repeatCount="indefinite" path={path} />
                                </circle>
                            </g>
                        </g>
                    )
                })}
            </svg>

            {CLIENTS.map((client, index) => (
                <div
                    key={client.name}
                    className="absolute w-max -translate-x-1/2 -translate-y-1/2"
                    style={{ left: client.left, top: client.top }}
                    onMouseEnter={() => setActive(index)}
                    onMouseLeave={() => setActive(null)}
                >
                    <div className="landing-pop" style={{ animationDelay: `${450 + index * 80}ms` }}>
                        <div className="animate-float" style={{ animationDelay: `-${index * 0.9}s` }}>
                            <ClientCard icon={client.icon} name={client.name} tone={client.tone} active={active === index} />
                        </div>
                    </div>
                </div>
            ))}

            <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: REGISTRY.left, top: REGISTRY.top }}>
                <div className="landing-pop relative">
                    <span aria-hidden="true" className="landing-pulse absolute inset-0 rounded-2xl ring-2 ring-primary/50" />
                    <span
                        aria-hidden="true"
                        className="landing-pulse absolute inset-0 rounded-2xl ring-2 ring-primary/50"
                        style={{ animationDelay: '1.2s' }}
                    />
                    <div className="relative flex w-[150px] flex-col items-center gap-1.5 rounded-2xl bg-foreground px-4 py-4 text-background shadow-[0_16px_36px_-18px_hsl(var(--foreground)/0.55)] dark:bg-secondary dark:text-foreground dark:shadow-[0_0_40px_-8px_hsl(var(--primary)/0.45)] dark:ring-1 dark:ring-primary/40">
                        <span className="font-mono text-lg font-bold leading-tight tracking-tight">{t('portal.workflow.registry')}</span>
                        <span className="rounded-full bg-background/15 px-3 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.18em] opacity-70 dark:bg-foreground/10">
                            {t('portal.workflow.registryRole')}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    )
}
