import { useSitePresentation } from '@/shared/hooks/use-site-presentation'
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { SearchBar } from '@/features/search/search-bar'
import { SkillCard } from '@/features/skill/skill-card'
import { SkeletonList } from '@/shared/components/skeleton-loader'
import { useSearchSkills } from '@/shared/hooks/use-skill-queries'
import { normalizeSearchQuery } from '@/shared/lib/search-query'
import { BrandMark } from '@/shared/components/brand-mark'
import { Button } from '@/shared/ui/button'

export function HomePage() {
    const { settings } = useSitePresentation()
    const { t } = useTranslation()
    const navigate = useNavigate()

    const { data: popularSkills, isLoading: isLoadingPopular } = useSearchSkills({
        source: 'platform',
        sort: 'downloads',
        size: 6,
    })

    const { data: latestSkills, isLoading: isLoadingLatest } = useSearchSkills({
        source: 'platform',
        sort: 'newest',
        size: 6,
    })

    const handleSearch = (query: string) => {
        navigate({ to: '/search', search: { q: normalizeSearchQuery(query), sort: 'relevance', page: 0, starredOnly: false } })
    }

    const handleSkillClick = (namespace: string, slug: string) => {
        navigate({ to: `/space/${namespace}/${encodeURIComponent(slug)}` })
    }

    return (
        <div className="space-y-20">
            {/* Hero Section */}
            <section className="mx-auto max-w-4xl space-y-6 py-10 text-center animate-fade-up md:py-14">
                <BrandMark className="mx-auto h-12 w-12 rounded-xl bg-background shadow-sm ring-1 ring-border/70 md:h-14 md:w-14" />
                <div className="space-y-3">
                    <h1 className="text-4xl font-semibold leading-tight tracking-tight text-foreground [overflow-wrap:anywhere] md:text-5xl">
                        {settings.siteName ?? 'HT PLUS'}
                    </h1>
                    <p className="mx-auto max-w-2xl text-lg text-muted-foreground md:text-xl">{t('home.subtitle')}</p>
                    <p className="mx-auto max-w-xl text-sm text-muted-foreground/80 md:text-base">{t('home.description')}</p>
                </div>

                <div className="mx-auto max-w-2xl animate-fade-up delay-1">
                    <SearchBar analyticsId="search.query.submit" onSearch={handleSearch} />
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 animate-fade-up delay-2">
                    <Button
                        data-analytics-id="navigation.skills.open"
                        onClick={() => navigate({ to: '/search', search: { q: '', sort: 'relevance', page: 0, starredOnly: false } })}
                    >
                        {t('home.browseSkills')}
                    </Button>
                    <Button data-analytics-id="skill.publish.open" variant="outline" onClick={() => navigate({ to: '/dashboard/publish' })}>
                        {t('home.publishSkill')}
                    </Button>
                </div>
            </section>

            {/* Popular Downloads Section */}
            <section className="space-y-6 animate-fade-up">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="mb-2 text-2xl font-semibold tracking-tight text-foreground md:text-3xl">{t('home.popularTitle')}</h2>
                        <p className="text-muted-foreground">{t('home.popularDescription')}</p>
                    </div>
                    <Button
                        data-analytics-id="discovery.popular.open"
                        variant="ghost"
                        onClick={() => navigate({ to: '/search', search: { q: '', sort: 'downloads', page: 0, starredOnly: false } })}
                    >
                        {t('home.viewAll')}
                    </Button>
                </div>
                {isLoadingPopular ? (
                    <SkeletonList count={6} />
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {popularSkills?.items.map((skill, idx) => (
                            <div key={skill.id} className={`animate-fade-up delay-${Math.min(idx + 1, 6)}`}>
                                <SkillCard
                                    analyticsId="skill.card.open"
                                    skill={skill}
                                    onClick={() => handleSkillClick(skill.namespace, skill.slug)}
                                />
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* Latest Releases Section */}
            <section className="space-y-6 animate-fade-up">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="mb-2 text-2xl font-semibold tracking-tight text-foreground md:text-3xl">{t('home.latestTitle')}</h2>
                        <p className="text-muted-foreground">{t('home.latestDescription')}</p>
                    </div>
                    <Button
                        data-analytics-id="discovery.latest.open"
                        variant="ghost"
                        onClick={() => navigate({ to: '/search', search: { q: '', sort: 'newest', page: 0, starredOnly: false } })}
                    >
                        {t('home.viewAll')}
                    </Button>
                </div>
                {isLoadingLatest ? (
                    <SkeletonList count={6} />
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {latestSkills?.items.map((skill, idx) => (
                            <div key={skill.id} className={`animate-fade-up delay-${Math.min(idx + 1, 6)}`}>
                                <SkillCard
                                    analyticsId="skill.card.open"
                                    skill={skill}
                                    onClick={() => handleSkillClick(skill.namespace, skill.slug)}
                                />
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    )
}
