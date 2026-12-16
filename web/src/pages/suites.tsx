import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Plus } from 'lucide-react'
import { ResourceCard } from '@/features/suite/resource-card'
import { useResourceSearch } from '@/shared/hooks/use-suite-queries'
import { useVisibleLabels } from '@/shared/hooks/use-label-queries'
import { EmptyState } from '@/shared/components/empty-state'
import { Pagination } from '@/shared/components/pagination'
import { SkeletonList } from '@/shared/components/skeleton-loader'
import { CatalogHeader, CatalogToolbar } from '@/shared/components/catalog-layout'
import { SearchBar } from '@/features/search/search-bar'
import { Button } from '@/shared/ui/button'
import { APP_SHELL_PAGE_CLASS_NAME } from '@/app/page-shell-style'
import { cn } from '@/shared/lib/utils'

const PAGE_SIZE = 12

export function SuitesPage() {
    const navigate = useNavigate()
    const { t } = useTranslation()
    const [query, setQuery] = useState('')
    const [queryInput, setQueryInput] = useState('')
    const [selectedLabel, setSelectedLabel] = useState('')
    const [page, setPage] = useState(0)
    const { data: labels, isLoading: isLoadingLabels } = useVisibleLabels()
    const { data, isLoading } = useResourceSearch({
        q: query.trim() || undefined,
        resourceType: 'SUITE',
        labels: selectedLabel ? [selectedLabel] : undefined,
        sort: 'newest',
        page,
        size: PAGE_SIZE,
    })

    return (
        <div className={cn(APP_SHELL_PAGE_CLASS_NAME, 'space-y-5')}>
            <CatalogHeader
                title={t('suite.listTitle')}
                description={t('suite.listDescription')}
                action={
                    <Button data-analytics-id="suite.create.open" onClick={() => navigate({ to: '/dashboard/suites/new' })}>
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        {t('suite.create')}
                    </Button>
                }
            />

            <CatalogToolbar
                label={t('suite.filters')}
                search={
                    <SearchBar
                        variant="compact"
                        analyticsId="suite.query.submit"
                        value={queryInput}
                        onChange={setQueryInput}
                        onSearch={text => {
                            setQuery(text.trim())
                            setPage(0)
                        }}
                        placeholder={t('suite.searchPlaceholder')}
                    />
                }
                chips={
                    <>
                        {labels?.length ? (
                            <Button
                                data-analytics-id="suite.label.clear"
                                type="button"
                                size="sm"
                                variant={selectedLabel === '' ? 'soft' : 'ghost'}
                                aria-pressed={selectedLabel === ''}
                                onClick={() => {
                                    setSelectedLabel('')
                                    setPage(0)
                                }}
                            >
                                {t('search.market.all')}
                            </Button>
                        ) : null}
                        {isLoadingLabels ? (
                            <span className="px-2 py-1 text-sm text-muted-foreground">{t('suite.loadingLabels')}</span>
                        ) : (
                            labels?.map(label => (
                                <Button
                                    data-analytics-id="suite.label.filter"
                                    key={label.slug}
                                    type="button"
                                    size="sm"
                                    className="max-w-40"
                                    title={label.displayName}
                                    variant={selectedLabel === label.slug ? 'soft' : 'ghost'}
                                    aria-pressed={selectedLabel === label.slug}
                                    onClick={() => {
                                        setSelectedLabel(current => (current === label.slug ? '' : label.slug))
                                        setPage(0)
                                    }}
                                >
                                    <span className="truncate">{label.displayName}</span>
                                </Button>
                            ))
                        )}
                    </>
                }
                summary={<span className="font-medium text-foreground">{t('suite.resultCount', { count: data?.total ?? 0 })}</span>}
            />

            {isLoading ? (
                <div role="status" aria-label={t('common.loading')}>
                    <SkeletonList count={PAGE_SIZE} />
                </div>
            ) : data?.items.length ? (
                <>
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                        {data.items.map(suite => (
                            <ResourceCard
                                analyticsId="suite.card.open"
                                key={suite.id}
                                resource={suite}
                                onClick={() =>
                                    navigate({
                                        to: `/suite/${suite.namespace}/${encodeURIComponent(suite.slug)}`,
                                    })
                                }
                            />
                        ))}
                    </div>
                    <Pagination
                        analyticsId="suite.list.paginate"
                        page={page}
                        totalPages={Math.max(1, Math.ceil(data.total / data.size))}
                        onPageChange={setPage}
                    />
                </>
            ) : (
                <EmptyState
                    title={t('suite.emptyTitle')}
                    description={t('suite.emptyDescription')}
                    action={
                        query || selectedLabel ? (
                            <Button
                                variant="outline"
                                onClick={() => {
                                    setQuery('')
                                    setQueryInput('')
                                    setSelectedLabel('')
                                    setPage(0)
                                }}
                            >
                                {t('search.market.reset')}
                            </Button>
                        ) : undefined
                    }
                />
            )}
        </div>
    )
}
