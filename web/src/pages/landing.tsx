import { Link, useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { normalizeSearchQuery } from '@/shared/lib/search-query'
import {
  ArrowRight,
  Clock3,
  GitBranch,
  PackageOpen,
  Search as SearchIcon,
  Settings,
  Shield,
  Terminal,
  Users,
} from 'lucide-react'
import { BrandMark } from '@/shared/components/brand-mark'
import { LandingQuickStartSection } from '@/shared/components/landing-quick-start'
import { HomepageRecommendations } from '@/features/recommendation/recommendation-preview'
import { SkillCard } from '@/features/skill/skill-card'
import { SkeletonList } from '@/shared/components/skeleton-loader'
import { useSearchSkills } from '@/shared/hooks/use-skill-queries'
import { Button } from '@/shared/ui/button'
import { useSitePresentation, presentationText } from '@/shared/hooks/use-site-presentation'
import { presentationItemVisible } from '@/shared/lib/presentation-content'
import { APP_FRAME_CLASS_NAME } from '@/shared/lib/layout-frame'

interface HeroSkillItem {
  name: string
  namespace: string
  summaryKey: string
  version: string
}

const HERO_SKILLS: HeroSkillItem[] = [
  {
    name: 'weather',
    namespace: 'global',
    summaryKey: 'landing.experience.demoSkills.weather',
    version: '1.3.0',
  },
  {
    name: 'git-helper',
    namespace: 'devtools',
    summaryKey: 'landing.experience.demoSkills.gitHelper',
    version: '2.1.0',
  },
  {
    name: 'diagram-maker',
    namespace: 'global',
    summaryKey: 'landing.experience.demoSkills.diagramMaker',
    version: '0.9.2',
  },
  {
    name: 'code-reviewer',
    namespace: 'devtools',
    summaryKey: 'landing.experience.demoSkills.codeReviewer',
    version: '1.5.0',
  },
]

function HeroBrowserMockup({ onSearch }: { onSearch: (query: string) => void }) {
  const { t, i18n } = useTranslation()
  const { settings } = useSitePresentation()
  const text = (section: Parameters<typeof presentationText>[1], slot: string) => presentationText(settings, section, slot, i18n.resolvedLanguage, t)

  return (
    <div className="relative mt-8 lg:mt-0">
      <div className="absolute -inset-3 -z-10 hidden rotate-1 rounded-2xl bg-secondary lg:block" />
      <div className="overflow-hidden rounded-xl border border-border/70 bg-card shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between border-b border-border/70 bg-secondary/70 px-4 py-3">
          <div className="flex items-center gap-2" aria-hidden>
            <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
            <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
            <span className="h-3 w-3 rounded-full bg-[#28c840]" />
          </div>
          <span className="rounded-full bg-background px-3 py-1 text-[11px] font-medium text-muted-foreground ring-1 ring-border/70">
            {text('hero', 'previewTitle')}
          </span>
        </div>

        <div className="flex min-h-[360px] flex-col p-5">
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-border/70 bg-secondary/70 px-3 py-2 transition-colors focus-within:border-ring focus-within:bg-background">
            <SearchIcon className="h-4 w-4 flex-shrink-0 text-muted-foreground" strokeWidth={1.5} />
            <input data-analytics-id="discovery.query.enter"
              type="text"
              placeholder={text('hero', 'searchPlaceholder')}
              aria-label={text('hero', 'searchPlaceholder')}
              className="min-w-0 flex-1 border-none bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  onSearch((event.target as HTMLInputElement).value)
                }
              }}
            />
          </div>

          <div className="space-y-2">
            {HERO_SKILLS.map((skill) => (
              <button data-analytics-id="discovery.suggestion.search"
                key={skill.name}
                type="button"
                className="group flex w-full items-center gap-3 rounded-lg border border-border/70 bg-background p-3 text-left transition-colors duration-150 hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                onClick={() => onSearch(skill.name)}
              >
                <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-secondary text-xs font-bold text-secondary-foreground">
                  {skill.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold text-foreground">{skill.name}</span>
                    <span className="font-mono text-xs text-muted-foreground">@{skill.namespace}</span>
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">{t(skill.summaryKey)}</span>
                </span>
                <span className="flex-shrink-0 text-right">
                  <span className="block font-mono text-xs text-muted-foreground">v{skill.version}</span>
                </span>
              </button>
            ))}
          </div>

          <div className="mt-auto flex items-center justify-between border-t border-border/70 pt-3">
            <span className="text-xs text-muted-foreground">{text('hero', 'previewCaption')}</span>
            <Link data-analytics-id="navigation.skills.open"
              to="/search"
              search={{ q: '', sort: 'relevance', page: 0, starredOnly: false }}
              className="inline-flex items-center gap-1 text-xs font-medium text-foreground hover:text-primary"
            >
              {t('landing.experience.browseAll')} <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {text('hero', 'previewCaption') !== t('landing.experience.demoSkills.caption') && <p className="mt-2 text-xs text-muted-foreground">{t('landing.experience.demoSkills.caption')}</p>}
        </div>
      </div>

      <div className="absolute -bottom-3 -right-3 hidden items-center gap-3 rounded-xl border border-border/70 bg-background p-3 shadow-lg sm:flex">
        <BrandMark className="h-9 w-9 rounded-lg bg-background ring-1 ring-border/70" />
        <div>
          <div className="text-sm font-semibold text-foreground">{text('hero', 'previewPublishTitle')}</div>
          <div className="text-xs text-muted-foreground">{text('hero', 'previewPublishDescription')}</div>
        </div>
      </div>
    </div>
  )
}

/**
 * Marketing-style landing page for unauthenticated and first-time visitors.
 *
 * The page mixes static positioning content with live skill queries so popular and latest skills
 * stay aligned with the current registry state.
 */
export function LandingPage() {
  return <LandingIntroduction />
}

function LandingIntroduction() {
  const { t, i18n } = useTranslation()
  const { settings } = useSitePresentation()
  const text = (section: Parameters<typeof presentationText>[1], slot: string) => presentationText(settings, section, slot, i18n.resolvedLanguage, t)
  const navigate = useNavigate()

  const { data: popularSkills, isLoading: isLoadingPopular } = useSearchSkills({
    source: 'platform',
    sort: 'downloads',
    size: 6,
  }, settings.sections.popular.enabled)

  const { data: latestSkills, isLoading: isLoadingLatest } = useSearchSkills({
    source: 'platform',
    sort: 'newest',
    size: 6,
  }, settings.sections.latest.enabled)

  const handleSkillClick = (namespace: string, slug: string) => {
    navigate({ to: `/space/${namespace}/${encodeURIComponent(slug)}` })
  }

  const handleSearch = (query: string) => {
    const normalized = normalizeSearchQuery(query)
    navigate({
      to: '/search',
      search: { q: normalized, sort: 'relevance', page: 0, starredOnly: false },
    })
  }

  const features = [
    {
      icon: <Shield className="h-5 w-5" strokeWidth={1.75} />,
      id: 'secure',
      title: text('capabilities', 'secureTitle'),
      description: text('capabilities', 'secureDescription'),
    },
    {
      icon: <Users className="h-5 w-5" strokeWidth={1.75} />,
      id: 'community',
      title: text('capabilities', 'communityTitle'),
      description: text('capabilities', 'communityDescription'),
    },
    {
      icon: <PackageOpen className="h-5 w-5" strokeWidth={1.75} />,
      id: 'integration',
      title: text('capabilities', 'integrationTitle'),
      description: text('capabilities', 'integrationDescription'),
    },
    {
      icon: <GitBranch className="h-5 w-5" strokeWidth={1.75} />,
      id: 'versionControl',
      title: text('capabilities', 'versionControlTitle'),
      description: text('capabilities', 'versionControlDescription'),
    },
    {
      icon: <Terminal className="h-5 w-5" strokeWidth={1.75} />,
      id: 'cli',
      title: text('capabilities', 'cliTitle'),
      description: text('capabilities', 'cliDescription'),
    },
    {
      icon: <Settings className="h-5 w-5" strokeWidth={1.75} />,
      id: 'governance',
      title: text('capabilities', 'governanceTitle'),
      description: text('capabilities', 'governanceDescription'),
    },
  ]

  const visibleFeatures = features.filter(feature => presentationItemVisible(settings, 'capabilities', feature.id))
  const featureColumns = visibleFeatures.length === 1
    ? 'md:grid-cols-1 lg:grid-cols-1'
    : [2, 4].includes(visibleFeatures.length) ? 'md:grid-cols-2 lg:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'

  const heroHighlights = [
    { icon: <PackageOpen className="h-4 w-4" strokeWidth={1.5} />, label: text('hero', 'highlightSelfHosted') },
    { icon: <Shield className="h-4 w-4" strokeWidth={1.5} />, label: text('hero', 'highlightGovernance') },
    { icon: <Terminal className="h-4 w-4" strokeWidth={1.5} />, label: text('hero', 'highlightMultiClient') },
    { icon: <Clock3 className="h-4 w-4" strokeWidth={1.5} />, label: text('hero', 'highlightTraceable') },
  ]

  const popularTitle = text('popular', 'title')
  const popularDescription = text('popular', 'description')
  const latestTitle = text('latest', 'title')
  const latestDescription = text('latest', 'description')

  return (
    <>
      {settings.sections.hero.enabled && <main className="[overflow-wrap:anywhere] relative z-10 w-full overflow-hidden py-12 md:py-16">
        <div className={`${APP_FRAME_CLASS_NAME} grid grid-cols-1 items-start gap-10 ${presentationItemVisible(settings, 'hero', 'preview') ? 'lg:grid-cols-2' : ''} lg:items-center lg:gap-14`}>
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-border/70 bg-secondary/80 px-3 py-1 text-xs font-medium text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60" />
              {text('hero', 'badge')}
            </div>

            <h1 className="mb-4 max-w-2xl whitespace-pre-wrap [overflow-wrap:anywhere] text-3xl font-medium leading-[1.15] tracking-tight text-foreground md:text-4xl">
              {text('hero', 'title')}
            </h1>

            <p className="mb-6 max-w-xl whitespace-pre-wrap [overflow-wrap:anywhere] text-base leading-relaxed text-muted-foreground">
              {text('hero', 'description')}
            </p>

            <div className="mb-6 flex flex-wrap gap-3">
              {presentationItemVisible(settings, 'hero', 'primaryAction') && <Link data-analytics-id="skill.publish.open" to="/dashboard/publish" className="btn-pill btn-pill-primary">
                {text('hero', 'primaryActionLabel')}
              </Link>}
              {presentationItemVisible(settings, 'hero', 'secondaryAction') && <Link data-analytics-id="navigation.skills.open"
                to="/search"
                search={{ q: '', sort: 'relevance', page: 0, starredOnly: false }}
                className="group btn-pill btn-pill-outline inline-flex items-center gap-2"
              >
                {text('hero', 'secondaryActionLabel')} <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transform-none" />
              </Link>}
            </div>

            {presentationItemVisible(settings, 'hero', 'highlights') && <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
              {heroHighlights.map((item) => (
                <div key={item.label} className="flex items-center gap-2">
                  <span className="text-muted-foreground">{item.icon}</span>
                  <span>{item.label}</span>
                </div>
              ))}
            </div>}
          </div>

          {presentationItemVisible(settings, 'hero', 'preview') && <HeroBrowserMockup onSearch={handleSearch} />}
        </div>
      </main>}

      {settings.sections.hero.enabled && <div className={APP_FRAME_CLASS_NAME}><div className="h-px bg-border/70" /></div>}

      {settings.sections.capabilities.enabled && <section className="[overflow-wrap:anywhere] relative z-10 w-full bg-background py-10 md:py-14">
        <div className={APP_FRAME_CLASS_NAME}>
          <div className="mb-8 max-w-3xl">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{text('capabilities', 'eyebrow')}</p>
            <h2 className="mb-3 text-2xl font-medium tracking-tight text-foreground md:text-3xl">
              {text('capabilities', 'title')}
            </h2>
            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
              {text('capabilities', 'description')}
            </p>
          </div>

          {visibleFeatures.length > 0 && <div className={`grid grid-cols-1 overflow-hidden rounded-2xl border border-border/70 bg-border/70 ${featureColumns}`}>
            {visibleFeatures.map((feature, index) => (
              <div key={feature.id} className={`bg-card p-5${index === visibleFeatures.length - 1 && visibleFeatures.length === 3 ? ' md:col-span-2 lg:col-span-1' : index === visibleFeatures.length - 1 && visibleFeatures.length === 5 ? ' md:col-span-2 lg:col-span-2' : ''}`}>
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-foreground">
                  {feature.icon}
                </div>
                <h3 className="mb-1.5 text-sm font-semibold text-foreground">{feature.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{feature.description}</p>
              </div>
            ))}
          </div>}
        </div>
      </section>}

      {settings.sections.quickStart.enabled && <div>
        <LandingQuickStartSection />
      </div>}

      {settings.sections.curated?.enabled !== false && <HomepageRecommendations />}

      {settings.sections.popular.enabled && <section className="[overflow-wrap:anywhere] relative z-10 w-full bg-background py-10 md:py-14">
        <div className={`${APP_FRAME_CLASS_NAME} space-y-5`}>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{text('popular', 'eyebrow')}</p>
              <h2 className="mb-2 text-2xl font-medium tracking-tight text-foreground">{popularTitle}</h2>
              <p className="text-sm text-muted-foreground">{popularDescription}</p>
            </div>
            <Button data-analytics-id="discovery.popular.open"
              variant="ghost"
              className="h-auto min-h-9 whitespace-normal"
              onClick={() => navigate({ to: '/search', search: { q: '', sort: 'downloads', page: 0, starredOnly: false } })}
            >
              {text('popular', 'viewAllLabel')}
            </Button>
          </div>
          {isLoadingPopular ? (
            <SkeletonList count={6} />
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {popularSkills?.items.map((skill) => (
                <div key={skill.id}>
                  <SkillCard analyticsId="skill.card.open" skill={skill} onClick={() => handleSkillClick(skill.namespace, skill.slug)} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>}

      {settings.sections.latest.enabled && <section className="[overflow-wrap:anywhere] relative z-10 w-full border-y border-border/70 bg-secondary/70 py-10 md:py-14">
        <div className={`${APP_FRAME_CLASS_NAME} space-y-5`}>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{text('latest', 'eyebrow')}</p>
              <h2 className="mb-2 text-2xl font-medium tracking-tight text-foreground">{latestTitle}</h2>
              <p className="text-sm text-muted-foreground">{latestDescription}</p>
            </div>
            <Button data-analytics-id="discovery.latest.open"
              variant="ghost"
              className="h-auto min-h-9 whitespace-normal"
              onClick={() => navigate({ to: '/search', search: { q: '', sort: 'newest', page: 0, starredOnly: false } })}
            >
              {text('latest', 'viewAllLabel')}
            </Button>
          </div>
          {isLoadingLatest ? (
            <SkeletonList count={6} />
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {latestSkills?.items.map((skill) => (
                <div key={skill.id}>
                  <SkillCard analyticsId="skill.card.open" skill={skill} onClick={() => handleSkillClick(skill.namespace, skill.slug)} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>}

    </>
  )
}
