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

function ClientCard({ icon: Icon, name, tone }: { icon: LucideIcon; name: string; tone: Tone }) {
    const style = TONES[tone]
    return (
        <div className={cn('flex items-center gap-2 rounded-xl border px-2.5 py-1.5 shadow-sm', style.card)}>
            <span className={cn('flex h-6 w-6 items-center justify-center rounded-md', style.icon)}>
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="whitespace-nowrap text-xs font-semibold leading-tight text-foreground">{name}</span>
        </div>
    )
}

/**
 * Decorative hub of AI assistants connected to the company registry.
 * Connectors are static so the diagram reads as a calm map.
 */
export function LandingWorkflow({ className }: { className?: string }) {
    const { t } = useTranslation()

    return (
        <div
            className={cn('relative mx-auto aspect-[4/3] w-full max-w-[460px]', className)}
            role="img"
            aria-label={t('portal.workflow.caption')}
        >
            <div
                className="pointer-events-none absolute left-1/2 top-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-3xl"
                aria-hidden="true"
            />

            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 480 360" fill="none" aria-hidden="true">
                {EDGES.map(([x, y]) => (
                    <line
                        key={`${x}-${y}`}
                        x1={x}
                        y1={y}
                        x2={240}
                        y2={180}
                        strokeWidth={1.5}
                        strokeLinecap="round"
                        className="stroke-border"
                    />
                ))}
            </svg>

            {CLIENTS.map(client => (
                <div
                    key={client.name}
                    className="absolute w-max -translate-x-1/2 -translate-y-1/2"
                    style={{ left: client.left, top: client.top }}
                >
                    <ClientCard icon={client.icon} name={client.name} tone={client.tone} />
                </div>
            ))}

            <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: REGISTRY.left, top: REGISTRY.top }}>
                <div className="flex w-[118px] flex-col items-center gap-1 rounded-xl bg-foreground px-3 py-3 text-background shadow-[0_16px_36px_-18px_hsl(var(--foreground)/0.55)] dark:bg-secondary dark:text-foreground dark:ring-1 dark:ring-border">
                    <span className="font-mono text-sm font-bold leading-tight tracking-tight">{t('portal.workflow.registry')}</span>
                    <span className="rounded-full bg-background/15 px-2.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.18em] opacity-70 dark:bg-foreground/10">
                        {t('portal.workflow.registryRole')}
                    </span>
                </div>
            </div>
        </div>
    )
}
