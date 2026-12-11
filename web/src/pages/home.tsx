import type { ReactNode } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ArrowRight } from 'lucide-react'
import { useSitePresentation } from '@/shared/hooks/use-site-presentation'
import { SearchBar } from '@/features/search/search-bar'
import { SkillCard } from '@/features/skill/skill-card'
import { SkillRankRow, SkillTimelineItem } from '@/features/skill/skill-compact-list'
import { useSearchSkills } from '@/shared/hooks/use-skill-queries'
import { useVisibleLabels } from '@/shared/hooks/use-label-queries'
import { normalizeSearchQuery } from '@/shared/lib/search-query'
import { BrandMark } from '@/shared/components/brand-mark'
import { SkeletonCard } from '@/shared/components/skeleton-loader'
import { Button, buttonVariants } from '@/shared/ui/button'

const LIST_SIZE = 6
const MAX_LABEL_CHIPS = 8

function searchParams(params: { sort: string; label?: string }) {
    return { q: '', sort: params.sort, label: params.label, page: 0, starredOnly: false }
}

/**
 * Skill discovery home: search-first hero, then an asymmetric split of
 * "popular" (ranked leaderboard) and "latest" (publication timeline).
 */
export function HomePage() {
    const { settings } = useSitePresentation()
    const { t } = useTranslation()
    const navigate = useNavigate()

    const popular = useSearchSkills({ source: 'platform', sort: 'downloads', size: LIST_SIZE })
    const latest = useSearchSkills({ source: 'platform', sort: 'newest', size: LIST_SIZE })
    const { data: labels } = useVisibleLabels()
    const labelChips = (labels ?? []).slice(0, MAX_LABEL_CHIPS)

    const handleSearch = (query: string) => {
        navigate({ to: '/search', search: { q: normalizeSearchQuery(query), sort: 'relevance', page: 0, starredOnly: false } })
    }

    const [featured, ...ranked] = popular.data?.items ?? []
    const latestItems = latest.data?.items ?? []

    return (
        <div className="space-y-12 md:space-y-16">
            {/* Search-first hero: the search bar is the single focal point. */}
            <section className="mx-auto max-w-3xl space-y-6 pt-6 text-center animate-fade-up md:pt-10">
                <div className="flex items-center justify-center gap-3">
                    <BrandMark className="h-10 w-10 shrink-0 rounded-lg bg-background shadow-sm ring-1 ring-border/70" />
                    <h1 className="text-3xl font-semibold tracking-tight text-foreground [overflow-wrap:anywhere] md:text-4xl">
                        {settings.siteName ?? 'HT PLUS'}
                    </h1>
                </div>
                <p className="mx-auto max-w-xl text-base text-muted-foreground">{t('home.description')}</p>

                <div className="animate-fade-up delay-1">
                    <SearchBar analyticsId="search.query.submit" onSearch={handleSearch} />
                </div>

                {labelChips.length > 0 ? (
                    <nav aria-label={t('home.labelsTitle')} className="animate-fade-up delay-2">
                        <ul className="flex flex-wrap items-center justify-center gap-2">
                            {labelChips.map(label => (
                                <li key={label.slug} className="max-w-full">
                                    <Link
                                        to="/search"
                                        search={searchParams({ sort: 'relevance', label: label.slug })}
                                        data-analytics-id="discovery.label.open"
                                        className="block max-w-[16rem] truncate rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/15"
                                        title={label.displayName}
                                    >
                                        {label.displayName}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </nav>
                ) : null}

                <div className="flex flex-wrap items-center justify-center gap-3 animate-fade-up delay-2">
                    <Link
                        to="/search"
                        search={searchParams({ sort: 'relevance' })}
                        data-analytics-id="navigation.skills.open"
                        className={buttonVariants({ variant: 'ghost', size: 'sm' })}
                    >
                        {t('home.browseSkills')}
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                        to="/dashboard/publish"
                        data-analytics-id="skill.publish.open"
                        className={buttonVariants({ variant: 'outline', size: 'sm' })}
                    >
                        {t('home.publishSkill')}
                    </Link>
                </div>
            </section>

            {/* Asymmetric split: ranked popular list (wide) + latest timeline (narrow).
                Collapses to one column (column drop) below lg. */}
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <HomeSection
                    title={t('home.popularTitle')}
                    description={t('home.popularDescription')}
                    viewAll={
                        <Link
                            to="/search"
                            search={searchParams({ sort: 'downloads' })}
                            data-analytics-id="discovery.popular.open"
                            className={buttonVariants({ variant: 'ghost', size: 'sm' })}
                        >
                            {t('home.viewAll')}
                        </Link>
                    }
                >
                    {popular.isLoading ? (
                        <div className="space-y-3">
                            <SkeletonCard />
                            <SkeletonCard />
                        </div>
                    ) : popular.isError ? (
                        <SectionError onRetry={() => void popular.refetch()} />
                    ) : !featured ? (
                        <SectionEmpty />
                    ) : (
                        <div className="space-y-3">
                            <div className="relative pt-2">
                                <span className="pointer-events-none absolute left-4 top-0 z-10 rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
                                    {t('home.topPick')}
                                </span>
                                <SkillCard
                                    analyticsId="skill.card.open"
                                    skill={featured}
                                    onClick={() =>
                                        navigate({
                                            to: '/space/$namespace/$slug',
                                            params: { namespace: featured.namespace, slug: featured.slug },
                                        })
                                    }
                                />
                            </div>
                            {ranked.length > 0 ? (
                                <ol className="divide-y divide-border/60 rounded-md border border-border/60 bg-card">
                                    {ranked.map((skill, idx) => (
                                        <li key={skill.id}>
                                            <SkillRankRow skill={skill} rank={idx + 2} analyticsId="skill.card.open" />
                                        </li>
                                    ))}
                                </ol>
                            ) : null}
                        </div>
                    )}
                </HomeSection>

                <HomeSection
                    title={t('home.latestTitle')}
                    description={t('home.latestDescription')}
                    viewAll={
                        <Link
                            to="/search"
                            search={searchParams({ sort: 'newest' })}
                            data-analytics-id="discovery.latest.open"
                            className={buttonVariants({ variant: 'ghost', size: 'sm' })}
                        >
                            {t('home.viewAll')}
                        </Link>
                    }
                >
                    {latest.isError ? (
                        <SectionError onRetry={() => void latest.refetch()} />
                    ) : !latest.isLoading && latestItems.length === 0 ? (
                        <SectionEmpty />
                    ) : (
                        <div className="rounded-md border border-border/60 bg-card p-4">
                            {latest.isLoading ? (
                                <div className="space-y-5">
                                    {Array.from({ length: 4 }).map((_, i) => (
                                        <div key={i} className="space-y-2">
                                            <div className="h-4 w-2/3 animate-shimmer rounded-md" />
                                            <div className="h-3 w-full animate-shimmer rounded-md" />
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <ol>
                                    {latestItems.map((skill, idx) => (
                                        <SkillTimelineItem
                                            key={skill.id}
                                            skill={skill}
                                            isLast={idx === latestItems.length - 1}
                                            analyticsId="skill.card.open"
                                        />
                                    ))}
                                </ol>
                            )}
                        </div>
                    )}
                </HomeSection>
            </div>
        </div>
    )
}

function HomeSection({
    title,
    description,
    viewAll,
    children,
}: {
    title: string
    description: string
    viewAll: ReactNode
    children: ReactNode
}) {
    return (
        <section className="min-w-0 space-y-4 animate-fade-up">
            <div className="flex items-end justify-between gap-3">
                <div className="min-w-0">
                    <h2 className="text-xl font-semibold tracking-tight text-foreground">{title}</h2>
                    <p className="text-sm text-muted-foreground">{description}</p>
                </div>
                <div className="shrink-0">{viewAll}</div>
            </div>
            {children}
        </section>
    )
}

function SectionEmpty() {
    const { t } = useTranslation()
    return (
        <p className="rounded-md border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
            {t('home.empty')}
        </p>
    )
}

function SectionError({ onRetry }: { onRetry: () => void }) {
    const { t } = useTranslation()
    return (
        <div role="alert" className="flex flex-col items-center gap-3 rounded-md border border-border px-4 py-8 text-center">
            <p className="text-sm text-muted-foreground">{t('home.loadFailed')}</p>
            <Button variant="outline" size="sm" onClick={onRetry}>
                {t('home.retry')}
            </Button>
        </div>
    )
}
