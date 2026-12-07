import type { ReactNode } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ArrowRight, GitPullRequest, PlugZap, Search } from 'lucide-react'
import type { LabelItem } from '@/api/types'
import { HomepageRecommendations } from '@/features/recommendation/recommendation-preview'
import { SearchBar } from '@/features/search/search-bar'
import { BrandMark } from '@/shared/components/brand-mark'
import { LandingQuickStartSection } from '@/shared/components/landing-quick-start'
import { useVisibleLabels } from '@/shared/hooks/use-label-queries'
import { useSearchSkills } from '@/shared/hooks/use-skill-queries'
import { useSitePresentation } from '@/shared/hooks/use-site-presentation'
import { APP_FRAME_CLASS_NAME } from '@/shared/lib/layout-frame'
import { normalizeSearchQuery } from '@/shared/lib/search-query'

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
  const navigate = useNavigate()
  const { data: labels } = useVisibleLabels()
  const { data: catalogue } = useSearchSkills({ source: 'platform', size: 1 })

  const recommendedLabels = (labels ?? []).filter(label => label.type === 'RECOMMENDED')
  const totalSkills = catalogue?.total ?? 0
  const handleSearch = (query: string) => navigate({ to: '/search', search: searchLink({ q: normalizeSearchQuery(query) }) })

  return (
    <div className="[overflow-wrap:anywhere]">
      <section className="border-b border-border/70 bg-secondary/40">
        <div className={`${APP_FRAME_CLASS_NAME} max-w-5xl space-y-6 py-12 md:py-16`}>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <BrandMark className="h-10 w-10 rounded-lg bg-background ring-1 ring-border/70" />
              <h1 className="text-3xl font-semibold tracking-tight text-foreground md:text-4xl">{settings.siteName || 'HT PLUS'}</h1>
            </div>
            <p className="max-w-3xl text-lg text-muted-foreground">{t('portal.description')}</p>
          </div>

          <div className="max-w-3xl">
            <SearchBar analyticsId="search.query.submit" onSearch={handleSearch} />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Link data-analytics-id="navigation.skills.open" to="/search" search={searchLink({})} className="btn-pill btn-pill-primary inline-flex items-center gap-2">
              {t('portal.allSkills')}
              {totalSkills > 0 && <span className="opacity-80">{totalSkills}</span>}
            </Link>
            {recommendedLabels.map(label => <LabelChip key={label.slug} label={label} />)}
          </div>
        </div>
      </section>

      <section className={`${APP_FRAME_CLASS_NAME} max-w-5xl py-12 md:py-14`}>
        <h2 className="mb-6 text-xl font-semibold tracking-tight text-foreground md:text-2xl">{t('portal.howTitle')}</h2>
        <ol className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Step index={1} icon={<PlugZap className="h-5 w-5" />} title={t('portal.steps.connect.title')} description={t('portal.steps.connect.description')}>
            <a href="#quickstart" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              {t('portal.steps.connect.action')} <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </Step>
          <Step index={2} icon={<Search className="h-5 w-5" />} title={t('portal.steps.find.title')} description={t('portal.steps.find.description')}>
            <Link to="/search" search={searchLink({})} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              {t('portal.steps.find.action')} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Step>
          <Step index={3} icon={<GitPullRequest className="h-5 w-5" />} title={t('portal.steps.contribute.title')} description={t('portal.steps.contribute.description')}>
            <Link data-analytics-id="skill.publish.open" to="/dashboard/publish" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              {t('portal.steps.contribute.action')} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Step>
        </ol>
      </section>

      {settings.sections.curated?.enabled !== false && <HomepageRecommendations />}

      {settings.sections.quickStart.enabled && <LandingQuickStartSection />}
    </div>
  )
}

function Step({ index, icon, title, description, children }: {
  index: number
  icon: ReactNode
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <li className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card p-5">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-foreground">{icon}</span>
        <span className="font-mono text-xs text-muted-foreground">0{index}</span>
      </div>
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      <p className="flex-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
      {children}
    </li>
  )
}

function LabelChip({ label }: { label: LabelItem }) {
  const { data } = useSearchSkills({ source: 'platform', label: label.slug, size: 1 })
  if (!data?.total) return null
  return (
    <Link
      data-analytics-id="discovery.label.open"
      to="/search"
      search={searchLink({ label: label.slug })}
      className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-background px-3 py-1.5 text-foreground transition-colors hover:border-ring hover:bg-secondary"
    >
      {label.displayName}
      <span className="text-xs text-muted-foreground">{data.total}</span>
    </Link>
  )
}
