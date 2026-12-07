import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ArrowRight, GitPullRequest, PlugZap, Search } from 'lucide-react'
import { HomepageRecommendations } from '@/features/recommendation/recommendation-preview'
import { BrandMark } from '@/shared/components/brand-mark'
import { LandingQuickStartSection } from '@/shared/components/landing-quick-start'
import { LandingWorkflow } from '@/shared/components/landing-workflow'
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

    return (
        <div className="[overflow-wrap:anywhere]">
            <section className="relative overflow-hidden border-b border-border/70 bg-secondary/40">
                <div
                    className={`${APP_FRAME_CLASS_NAME} grid max-w-6xl items-center gap-10 py-12 md:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)]`}
                >
                    <div className="space-y-6">
                        <div className="space-y-3">
                            <div className="flex items-center gap-3">
                                <BrandMark className="h-10 w-10 rounded-lg bg-background ring-1 ring-border/70" />
                                <h1 className="text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
                                    {settings.siteName || 'HT PLUS'}
                                </h1>
                            </div>
                            <p className="max-w-3xl text-lg text-muted-foreground">{t('portal.description')}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            <Link
                                data-analytics-id="navigation.skills.open"
                                to="/search"
                                search={searchLink({})}
                                className={cn(buttonVariants({ size: 'lg' }), 'px-5')}
                            >
                                {t('portal.start')}
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                            <a
                                href="#quickstart"
                                data-analytics-id="navigation.quickstart.open"
                                className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'px-5')}
                            >
                                {t('portal.steps.connect.action')}
                                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                        </div>
                    </div>

                    <div className="hidden md:block">
                        <LandingWorkflow className="animate-fade-up" />
                    </div>
                </div>
            </section>

            <section className={`${APP_FRAME_CLASS_NAME} max-w-5xl py-12 md:py-14`}>
                <div className="mb-8 max-w-2xl space-y-2">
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
                        className="pointer-events-none absolute inset-x-[16%] top-10 z-0 hidden h-px bg-gradient-to-r from-transparent via-border to-transparent md:block"
                    />
                    <ol className="relative grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
                        <Step
                            index={1}
                            className="animate-fade-up delay-1"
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
                            className="animate-fade-up delay-2"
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
                            className="animate-fade-up delay-3"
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

            {settings.sections.curated?.enabled !== false && <HomepageRecommendations />}

            {settings.sections.quickStart.enabled && <LandingQuickStartSection />}
        </div>
    )
}

function Step({
    index,
    icon,
    title,
    description,
    children,
    className,
}: {
    index: number
    icon: ReactNode
    title: string
    description: string
    children: ReactNode
    className?: string
}) {
    const { t } = useTranslation()
    return (
        <li
            className={cn(
                'group relative z-10 flex flex-col gap-4 overflow-hidden rounded-2xl border border-border/70 bg-card p-5 shadow-sm transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-[0_16px_36px_-20px_hsl(var(--primary)/0.45)] motion-reduce:transform-none',
                className,
            )}
        >
            <span
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1 select-none font-mono text-6xl font-bold leading-none tabular-nums text-foreground/[0.04]"
            >
                0{index}
            </span>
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
        </li>
    )
}
