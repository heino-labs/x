import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearch } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Layers, FolderGit2 } from 'lucide-react'
import { useSearchSkills } from '@/shared/hooks/use-skill-queries'
import { Pagination } from '@/shared/components/pagination'
import { EmptyState } from '@/shared/components/empty-state'
import { SkeletonList } from '@/shared/components/skeleton-loader'
import {
    CATALOG_SEGMENT_GROUP_CLASS_NAME,
    CatalogHeader,
    CatalogToolbar,
    catalogSegmentClassName,
} from '@/shared/components/catalog-layout'
import { Button } from '@/shared/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { cn } from '@/shared/lib/utils'
import { SearchBar } from '@/features/search/search-bar'
import { GithubRepositoryResults } from '@/features/github-sync/github-repository-results'
import { SkillCard } from '@/features/skill/skill-card'
import { APP_SHELL_PAGE_CLASS_NAME } from '@/app/page-shell-style'
import '@/features/github-sync/github-catalog.css'

const PAGE_SIZE = 12

export function GithubSkillsPage() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { pathname, searchStr } = useLocation()
    const { q, sort, page, view, repositoryId, repositoryPage, memberQuery, snapshotId, repositoryTab } = useSearch({ from: '/github' })
    const [input, setInput] = useState(q)
    useEffect(() => setInput(q), [q])
    const skills = useSearchSkills({ source: 'github', namespace: 'github', q, sort, page, size: PAGE_SIZE }, !view)
    const submit = (text: string) => {
        navigate({ to: '/github', search: { q: text.trim(), sort, page: 0, view } })
    }

    const browseNavigation = (
        <nav aria-label={t('githubCatalog.browseBy')} className={CATALOG_SEGMENT_GROUP_CLASS_NAME}>
            <Link
                to="/github"
                search={{ q: '', sort, page: 0 }}
                aria-current={!view ? 'page' : undefined}
                className={catalogSegmentClassName(!view)}
            >
                <Layers className="size-4" aria-hidden="true" />
                {t('githubCatalog.bySkill')}
            </Link>
            <Link
                to="/github"
                search={{ q: '', sort, page: 0, view: 'repositories' }}
                aria-current={view ? 'page' : undefined}
                className={catalogSegmentClassName(!!view)}
            >
                <FolderGit2 className="size-4" aria-hidden="true" />
                {t('githubCatalog.byRepository')}
            </Link>
        </nav>
    )

    if (view && repositoryId) {
        return (
            <div className={cn(APP_SHELL_PAGE_CLASS_NAME, 'github-catalog-page')}>
                <GithubRepositoryResults
                    repositoryId={repositoryId}
                    page={page}
                    size={PAGE_SIZE}
                    q={q}
                    sort={sort}
                    repositoryPage={repositoryPage}
                    memberQuery={memberQuery}
                    snapshotId={snapshotId}
                    repositoryTab={repositoryTab}
                />
            </div>
        )
    }

    return (
        <div className={cn(APP_SHELL_PAGE_CLASS_NAME, 'space-y-5')}>
            <CatalogHeader title={t('githubCatalog.title')} description={t('githubCatalog.catalogIntro')} />
            <CatalogToolbar
                label={t('githubCatalog.filters')}
                search={
                    <SearchBar
                        variant="compact"
                        analyticsId="github.catalog.search"
                        value={input}
                        onChange={setInput}
                        onSearch={submit}
                        placeholder={t(view ? 'githubCatalog.searchRepositories' : 'githubCatalog.searchPlaceholder')}
                    />
                }
                resultActions={
                    view ? undefined : (
                        <Select value={sort} onValueChange={value => void navigate({ to: '/github', search: { q, sort: value, page: 0 } })}>
                            <SelectTrigger
                                data-analytics-id="github.catalog.sort"
                                aria-label={t('githubCatalog.sortLabel')}
                                className="h-8 w-44 shrink-0 text-sm"
                            >
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent density="compact" align="end" sideOffset={6}>
                                <SelectItem value="newest">{t('githubCatalog.newest')}</SelectItem>
                                <SelectItem value="downloads">{t('githubCatalog.mostDownloaded')}</SelectItem>
                            </SelectContent>
                        </Select>
                    )
                }
                controls={browseNavigation}
                summary={
                    view ? undefined : (
                        <>
                            <span className="font-medium text-foreground">
                                {t('githubCatalog.resultCount', { count: skills.data?.total ?? 0 })}
                            </span>
                            {' · '}
                            {t('search.market.currentSource', { source: 'GitHub' })}
                        </>
                    )
                }
            />
            {view ? (
                <GithubRepositoryResults q={q} sort={sort} page={page} size={PAGE_SIZE} />
            ) : (
                <>
                    {skills.isLoading ? (
                        <div role="status" aria-label={t('githubCatalog.loading')}>
                            <SkeletonList count={PAGE_SIZE} />
                        </div>
                    ) : skills.error ? (
                        <div className="text-center" role="alert">
                            <EmptyState title={t('githubCatalog.loadFailed')} description={skills.error.message} />
                            <Button variant="outline" onClick={() => void skills.refetch()}>
                                {t('search.source.retry')}
                            </Button>
                        </div>
                    ) : skills.data?.items.length ? (
                        <>
                            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                                {skills.data.items.map(skill => (
                                    <SkillCard
                                        key={skill.id}
                                        variant="market"
                                        analyticsId="skill.detail.open"
                                        skill={skill}
                                        onClick={() =>
                                            navigate({
                                                to: `/space/${skill.namespace}/${encodeURIComponent(skill.slug)}`,
                                                search: { returnTo: pathname + searchStr },
                                            })
                                        }
                                    />
                                ))}
                            </div>
                            {skills.data.total > PAGE_SIZE ? (
                                <Pagination
                                    analyticsId="github.catalog.paginate"
                                    page={page}
                                    totalPages={Math.ceil(skills.data.total / PAGE_SIZE)}
                                    onPageChange={next => navigate({ to: '/github', search: { q, sort, page: next } })}
                                />
                            ) : null}
                        </>
                    ) : (
                        <EmptyState
                            title={t('githubCatalog.empty')}
                            action={
                                q ? (
                                    <Button
                                        variant="outline"
                                        onClick={() => void navigate({ to: '/github', search: { q: '', sort, page: 0 } })}
                                    >
                                        {t('githubCatalog.clearRepositorySearch')}
                                    </Button>
                                ) : undefined
                            }
                        />
                    )}
                </>
            )}
        </div>
    )
}
