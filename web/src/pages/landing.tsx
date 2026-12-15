import type { CSSProperties } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ArrowRight, GitBranch, GitPullRequest, Lock, PlugZap, Search, ShieldCheck, TerminalSquare } from 'lucide-react'
import { HomepageRecommendations } from '@/features/recommendation/recommendation-preview'
import { LandingQuickStartSection } from '@/shared/components/landing-quick-start'
import { LandingSkillAnatomy } from '@/shared/components/landing-skill-anatomy'
import { PosterBandStep, PosterQuadrants } from '@/shared/components/landing-poster'
import { LandingWorkflow } from '@/shared/components/landing-workflow'
import { useInView } from '@/shared/hooks/use-in-view'
import { presentationText, useSitePresentation } from '@/shared/hooks/use-site-presentation'
import { presentationItemVisible } from '@/shared/lib/presentation-content'
import { APP_FRAME_CLASS_NAME } from '@/shared/lib/layout-frame'
import { cn } from '@/shared/lib/utils'
import { buttonVariants } from '@/shared/ui/button'

function searchLink(params: { q?: string; label?: string }) {
    return { q: params.q ?? '', label: params.label, sort: 'relevance', page: 0, starredOnly: false }
}

/**
 * The four value pillars mapped onto the dual-axis composition: one card per
 * quadrant, balanced around a single registry focus at the axis intersection.
 * Content reuses the capabilities presentation slots so admins can override it.
 */
const VALUE_ZONES: Array<{ slot: string; icon: LucideIcon }> = [
    { slot: 'versionControl', icon: GitBranch },
    { slot: 'cli', icon: TerminalSquare },
    { slot: 'governance', icon: ShieldCheck },
    { slot: 'secure', icon: Lock },
]

/**
 * Company home: what this registry is, how to use it and how to contribute.
 * Browsing lives on /search and /github; this page only links into them.
 */
export function LandingPage() {
    const { t, i18n } = useTranslation()
    const { settings } = useSitePresentation()
    const steps = useInView()
    const zones = useInView()
    const zonesText = (slot: string) => presentationText(settings, 'capabilities', slot, i18n.resolvedLanguage, t)
    const valueZones = VALUE_ZONES.filter(zone => presentationItemVisible(settings, 'capabilities', zone.slot))

    const quadrants = valueZones.map(zone => ({
        key: zone.slot,
        icon: zone.icon,
        title: zonesText(`${zone.slot}Title`),
        description: zonesText(`${zone.slot}Description`),
    }))

    return (
        <div className="relative isolate overflow-x-clip [overflow-wrap:anywhere]">
            <section className="relative">
                <div
                    className={cn(
                        APP_FRAME_CLASS_NAME,
                        'grid max-w-6xl items-center gap-10 py-14 md:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)]',
                    )}
                >
                    <div className="space-y-5">
                        <div className="space-y-2">
                            <h1 className="animate-fade-up text-5xl font-black leading-none tracking-tight text-foreground sm:text-6xl md:text-7xl">
                                {t('portal.heroTitle')}
                            </h1>
                            <p className="delay-1 animate-fade-up text-base font-bold uppercase tracking-[0.16em] text-primary md:text-xl">
                                {presentationText(settings, 'hero', 'badge', i18n.resolvedLanguage, t)}
                            </p>
                        </div>
                        <p className="delay-1 max-w-xl animate-fade-up text-base leading-relaxed text-[hsl(var(--text-secondary))] md:text-lg">
                            {t('portal.description')}
                        </p>
                        <div className="delay-2 flex animate-fade-up flex-wrap items-center gap-3 pt-1">
                            <Link
                                data-analytics-id="navigation.skills.open"
                                to="/search"
                                search={searchLink({})}
                                className={cn(buttonVariants({ size: 'lg' }), 'group px-5')}
                            >
                                {t('portal.start')}
                                <ArrowRight
                                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                                    aria-hidden="true"
                                />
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
                        <LandingWorkflow className="delay-2 animate-fade-up" />
                    </div>
                </div>
            </section>

            <section ref={zones.ref} className={cn(APP_FRAME_CLASS_NAME, 'max-w-5xl pb-16 pt-4', zones.inView && 'in-view')}>
                <div className="landing-reveal mx-auto mb-10 max-w-2xl space-y-2 text-center">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">{zonesText('eyebrow')}</p>
                    <h2 className="text-2xl font-extrabold tracking-tight text-foreground md:text-3xl">{t('landing.whySkillHub.title')}</h2>
                    <p className="text-sm text-[hsl(var(--text-secondary))] md:text-base">{t('landing.whySkillHub.subtitle')}</p>
                </div>
                <PosterQuadrants items={quadrants} />
            </section>

            <section
                ref={steps.ref}
                className={cn(
                    'bg-primary text-primary-foreground dark:border-y dark:border-primary/25 dark:bg-primary/10 dark:text-foreground',
                    steps.inView && 'in-view',
                )}
            >
                <div
                    className={cn(
                        APP_FRAME_CLASS_NAME,
                        'grid max-w-6xl gap-8 py-10 lg:grid-cols-[minmax(0,180px)_minmax(0,1fr)] lg:items-center',
                    )}
                >
                    <div className="landing-reveal space-y-1 lg:border-r lg:border-primary-foreground/25 lg:pr-6">
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-foreground/75 dark:text-primary">
                            {t('portal.howEyebrow')}
                        </p>
                        <h2 className="text-2xl font-extrabold">{t('portal.howTitle')}</h2>
                    </div>
                    <ol className="grid gap-8 md:grid-cols-3">
                        <PosterBandStep
                            className="landing-reveal"
                            style={{ '--reveal-delay': '120ms' } as CSSProperties}
                            icon={<PlugZap className="h-5 w-5" />}
                            title={t('portal.steps.connect.title')}
                            description={t('portal.steps.connect.description')}
                        >
                            <a data-analytics-id="navigation.quickstart.open" href="#quickstart">
                                {t('portal.steps.connect.action')} <ArrowRight className="h-3.5 w-3.5" />
                            </a>
                        </PosterBandStep>
                        <PosterBandStep
                            className="landing-reveal"
                            style={{ '--reveal-delay': '240ms' } as CSSProperties}
                            icon={<Search className="h-5 w-5" />}
                            title={t('portal.steps.find.title')}
                            description={t('portal.steps.find.description')}
                        >
                            <Link to="/search" search={searchLink({})}>
                                {t('portal.steps.find.action')} <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                        </PosterBandStep>
                        <PosterBandStep
                            className="landing-reveal"
                            style={{ '--reveal-delay': '360ms' } as CSSProperties}
                            icon={<GitPullRequest className="h-5 w-5" />}
                            title={t('portal.steps.contribute.title')}
                            description={t('portal.steps.contribute.description')}
                        >
                            <Link data-analytics-id="skill.publish.open" to="/dashboard/publish">
                                {t('portal.steps.contribute.action')} <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                        </PosterBandStep>
                    </ol>
                </div>
            </section>

            <LandingSkillAnatomy />

            {settings.sections.curated?.enabled !== false && <HomepageRecommendations />}

            {settings.sections.quickStart.enabled && <LandingQuickStartSection />}
        </div>
    )
}
