import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'

/**
 * Compact composition shared by catalog browse pages (marketplace, open-source skills, suites):
 * header → search row → filter bar → result summary → results.
 */
interface CatalogHeaderProps {
    title: string
    description?: string
    action?: ReactNode
}

export function CatalogHeader({ title, description, action }: CatalogHeaderProps) {
    return (
        <header className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0 space-y-1">
                <h1 className="font-heading text-2xl font-bold tracking-tight">{title}</h1>
                {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
            </div>
            {action ? <div className="shrink-0">{action}</div> : null}
        </header>
    )
}

interface CatalogToolbarProps {
    label: string
    /** Search input, shown first on the main row. */
    search: ReactNode
    /** Inline controls placed right after the search input (source or view switches). */
    controls?: ReactNode
    /** Right-aligned actions on the main row (for example the saved toggle). */
    actions?: ReactNode
    /** Secondary row of filter chips. */
    chips?: ReactNode
    /** Result summary, right-aligned on the chip row. */
    summary?: ReactNode
    /** Result controls placed next to the summary, such as sort. */
    resultActions?: ReactNode
}

export function CatalogToolbar({ label, search, controls, actions, chips, summary, resultActions }: CatalogToolbarProps) {
    return (
        <section aria-label={label} className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
                <div className="w-full min-w-0 sm:w-auto sm:min-w-64 sm:max-w-md sm:flex-1">{search}</div>
                {controls}
                {actions ? <div className="ml-auto flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
            </div>
            {chips || summary || resultActions ? (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-3">
                    {chips}
                    <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-3">
                        {summary ? <p className="text-sm text-muted-foreground">{summary}</p> : null}
                        {resultActions}
                    </div>
                </div>
            ) : null}
        </section>
    )
}

export function CatalogFilterDivider() {
    return <span aria-hidden="true" className="mx-1 hidden h-5 w-px bg-border sm:block" />
}

/** Segmented control styling shared by source/browse switches. */
export const CATALOG_SEGMENT_GROUP_CLASS_NAME = 'inline-flex gap-0.5 rounded-lg bg-secondary p-0.5 ring-1 ring-inset ring-border'
export function catalogSegmentClassName(active: boolean) {
    return cn(
        'inline-flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium text-[hsl(var(--text-secondary))] transition-colors hover:text-foreground',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        active && 'bg-card font-semibold text-primary shadow-sm hover:text-primary',
    )
}
