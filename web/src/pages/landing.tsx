import type { CSSProperties, MouseEvent, ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ArrowRight, GitPullRequest, PlugZap, Search } from 'lucide-react'
import { HomepageRecommendations } from '@/features/recommendation/recommendation-preview'
import { BrandMark } from '@/shared/components/brand-mark'
import { LandingQuickStartSection } from '@/shared/components/landing-quick-start'
import { LandingSkillAnatomy } from '@/shared/components/landing-skill-anatomy'
import { LandingWorkflow } from '@/shared/components/landing-workflow'
import { useInView } from '@/shared/hooks/use-in-view'
import { useSitePresentation } from '@/shared/hooks/use-site-presentation'
import { APP_FRAME_CLASS_NAME } from '@/shared/lib/layout-frame'
import { cn } from '@/shared/lib/utils'
import { buttonVariants } from '@/shared/ui/button'

function searchLink(params: { q?: string; label?: string }) {
    return { q: params.q ?? '', label: params.label, sort: 'relevance', page: 0, starredOnly: false }
}

/**
 * Company home: what this registry is, how to use it and how to contribute.
 * Browsing lives on /search and /github; this page only links into them.
 */
export function LandingPage() {
    const { t } = useTranslation()
    const { settings } = useSitePresentation()
    const steps = useInView()

    return (
        <div className="relative isolate overflow-x-clip [overflow-wrap:anywhere]">
            {/* One backdrop for the whole page top: it runs under the transparent header and
                fades out across the next sections, so there is no hard edge between them. */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[-57px] -z-10 h-[1500px]">
                <div className="absolute inset-0 bg-gradient-to-b from-secondary/60 via-secondary/20 to-transparent" />
                <div className="landing-grid absolute inset-0" />
                <div className="landing-blob absolute -left-24 top-0 h-96 w-96 rounded-full bg-primary/20 blur-3xl dark:bg-primary/15" />
                <div
                    className="landing-blob absolute right-[-6rem] top-[320px] h-[28rem] w-[28rem] rounded-full bg-[hsl(var(--glow-accent)/0.16)] blur-3xl dark:bg-[hsl(var(--glow-accent)/0.12)]"
                    style={{ animationDelay: '-8s' }}
                />
            </div>
            <section className="relative">
                <div
                    className={`${APP_FRAME_CLASS_NAME} grid max-w-6xl items-center gap-10 py-14 md:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)]`}
                >
                    <div className="space-y-6">
                        <div className="space-y-3">
                            <div className="flex animate-fade-up items-center gap-3">
                                <span className="relative">
                                    <span aria-hidden="true" className="landing-pulse absolute inset-0 rounded-lg ring-2 ring-primary/40" />
                                    <BrandMark className="relative h-10 w-10 rounded-lg bg-background ring-1 ring-border/70" />
                                </span>
                                <h1 className="landing-sheen text-3xl font-semibold tracking-tight md:text-5xl">{t('portal.heroTitle')}</h1>
                            </div>
                            <p className="delay-1 max-w-3xl animate-fade-up text-lg text-muted-foreground">{t('portal.description')}</p>
                        </div>

                        <div className="delay-2 flex animate-fade-up flex-wrap items-center gap-3">
                            <Link
                                data-analytics-id="navigation.skills.open"
                                to="/search"
                                search={searchLink({})}
                                className={cn(
                                    buttonVariants({ size: 'lg' }),
                                    'group relative overflow-hidden px-5 shadow-[0_10px_30px_-12px_hsl(var(--primary)/0.7)]',
                                )}
                            >
                                <span aria-hidden="true" className="landing-btn-shine pointer-events-none absolute inset-0" />
                                {t('portal.start')}
                                <ArrowRight
                                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                                    aria-hidden="true"
                                />
                            </Link>
                            <a
                                href="#quickstart"
                                data-analytics-id="navigation.quickstart.open"
                                className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'bg-background/70 px-5 backdrop-blur')}
                            >
                                {t('portal.steps.connect.action')}
                                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                        </div>
                    </div>

                    <div className="hidden md:block">
                        <LandingWorkflow className="delay-2 animate-fade-up" />
                    </div>
                </div>
            </section>

            <section ref={steps.ref} className={cn(`${APP_FRAME_CLASS_NAME} max-w-5xl py-12 md:py-14`, steps.inView && 'in-view')}>
                <div className="landing-reveal mb-8 max-w-2xl space-y-2">
                    <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
                        <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
                        {t('portal.howEyebrow')}
                    </span>
                    <h2 className="text-xl font-semibold tracking-tight text-foreground md:text-2xl">{t('portal.howTitle')}</h2>
                    <p className="text-sm text-muted-foreground md:text-base">{t('portal.howSubtitle')}</p>
                </div>
                <div className="relative">
                    <span
                        aria-hidden="true"
                        className="landing-scale-x pointer-events-none absolute inset-x-[16%] top-10 z-0 hidden h-px bg-gradient-to-r from-primary/10 via-primary/50 to-primary/10 md:block"
                    />
                    <ol className="relative grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
                        <Step
                            index={1}
                            className="landing-reveal"
                            style={{ '--reveal-delay': '120ms' } as CSSProperties}
                            icon={<PlugZap className="h-5 w-5" />}
                            title={t('portal.steps.connect.title')}
                            description={t('portal.steps.connect.description')}
                        >
                            <a
                                data-analytics-id="navigation.quickstart.open"
                                href="#quickstart"
                                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                            >
                                {t('portal.steps.connect.action')} <ArrowRight className="h-3.5 w-3.5" />
                            </a>
                        </Step>
                        <Step
                            index={2}
                            className="landing-reveal"
                            style={{ '--reveal-delay': '240ms' } as CSSProperties}
                            icon={<Search className="h-5 w-5" />}
                            title={t('portal.steps.find.title')}
                            description={t('portal.steps.find.description')}
                        >
                            <Link
                                to="/search"
                                search={searchLink({})}
                                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                            >
                                {t('portal.steps.find.action')} <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                        </Step>
                        <Step
                            index={3}
                            className="landing-reveal"
                            style={{ '--reveal-delay': '360ms' } as CSSProperties}
                            icon={<GitPullRequest className="h-5 w-5" />}
                            title={t('portal.steps.contribute.title')}
                            description={t('portal.steps.contribute.description')}
                        >
                            <Link
                                data-analytics-id="skill.publish.open"
                                to="/dashboard/publish"
                                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                            >
                                {t('portal.steps.contribute.action')} <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                        </Step>
                    </ol>
                </div>
            </section>

            <LandingSkillAnatomy />

            {settings.sections.curated?.enabled !== false && <HomepageRecommendations />}

            {settings.sections.quickStart.enabled && <LandingQuickStartSection />}
        </div>
    )
}

function trackPointer(event: MouseEvent<HTMLElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty('--mx', `${event.clientX - rect.left}px`)
    event.currentTarget.style.setProperty('--my', `${event.clientY - rect.top}px`)
}

function Step({
    index,
    icon,
    title,
    description,
    children,
    className,
    style,
}: {
    index: number
    icon: ReactNode
    title: string
    description: string
    children: ReactNode
    className?: string
    style?: CSSProperties
}) {
    const { t } = useTranslation()
    return (
        <li style={style} className={cn('relative z-10', className)}>
            <div
                onMouseMove={trackPointer}
                className="group relative flex h-full flex-col gap-4 overflow-hidden rounded-2xl border border-border/70 bg-card p-5 shadow-sm transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-[0_16px_36px_-20px_hsl(var(--primary)/0.45)] motion-reduce:transform-none"
            >
                <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3 top-1 select-none font-mono text-6xl font-bold leading-none tabular-nums text-foreground/[0.04]"
                >
                    0{index}
                </span>
                <span
                    aria-hidden="true"
                    className="landing-spotlight pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                />
                <span
                    aria-hidden="true"
                    className="absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                />
                <div className="relative flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15 transition-colors duration-200 group-hover:bg-primary group-hover:text-primary-foreground group-hover:ring-primary/30">
                        {icon}
                    </span>
                    <span className="inline-flex items-center gap-2">
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                            {t('portal.stepLabel')}
                        </span>
                        <span className="h-3 w-px bg-border" aria-hidden="true" />
                        <span className="font-mono text-sm font-semibold tabular-nums text-foreground">0{index}</span>
                    </span>
                </div>
                <h3 className="relative text-base font-semibold text-foreground">{title}</h3>
                <p className="relative flex-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
                <div className="relative mt-auto pt-1 [&_a]:transition-colors [&_a:hover]:text-primary/80 [&_a_svg]:transition-transform [&_a:hover_svg]:translate-x-0.5">
                    {children}
                </div>
            </div>
        </li>
    )
}
