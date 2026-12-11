import type { SkillSummary } from '@/api/types'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Clock, Download } from 'lucide-react'
import { SkillAvatar } from './skill-avatar'
import { formatCompactCount } from '@/shared/lib/number-format'
import { formatRelativeTime } from '@/shared/lib/format-relative-time'

interface SkillRankRowProps {
    skill: SkillSummary
    rank: number
    analyticsId?: string
}

/**
 * Compact ranked row for leaderboard-style lists: rank, identity and download count.
 */
export function SkillRankRow({ skill, rank, analyticsId }: SkillRankRowProps) {
    const { t } = useTranslation()
    const downloadLabel = t('skillCard.downloads', { value: formatCompactCount(skill.downloadCount) })

    return (
        <Link
            to="/space/$namespace/$slug"
            params={{ namespace: skill.namespace, slug: skill.slug }}
            data-analytics-id={analyticsId}
            className="group flex min-w-0 items-center gap-3 rounded-md px-3 py-2.5 transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/15"
        >
            <span
                className="w-6 shrink-0 text-center font-mono text-sm font-semibold tabular-nums text-muted-foreground"
                aria-label={t('home.rank', { rank })}
            >
                {rank}
            </span>
            <SkillAvatar name={skill.displayName} url={skill.avatarUrl} seed={`${skill.namespace}/${skill.slug}`} />
            <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-foreground group-hover:text-primary" title={skill.displayName}>
                    {skill.displayName}
                </span>
                <span className="block truncate text-xs text-muted-foreground">@{skill.namespace}</span>
            </span>
            <span className="flex shrink-0 items-center gap-1 text-xs tabular-nums text-muted-foreground" title={downloadLabel}>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="sr-only">{downloadLabel}</span>
                <span aria-hidden="true">{formatCompactCount(skill.downloadCount)}</span>
            </span>
        </Link>
    )
}

interface SkillTimelineItemProps {
    skill: SkillSummary
    isLast?: boolean
    analyticsId?: string
}

/**
 * One entry of a vertical "recently published" timeline.
 */
export function SkillTimelineItem({ skill, isLast = false, analyticsId }: SkillTimelineItemProps) {
    const { i18n } = useTranslation()

    return (
        <li className="relative flex gap-3 pb-5 last:pb-0">
            <span aria-hidden="true" className="relative flex w-3 shrink-0 justify-center pt-1.5">
                <span className="relative z-10 h-2.5 w-2.5 rounded-full bg-primary ring-4 ring-background" />
                {!isLast && <span className="absolute bottom-[-1.25rem] top-3 w-px bg-border" />}
            </span>
            <Link
                to="/space/$namespace/$slug"
                params={{ namespace: skill.namespace, slug: skill.slug }}
                data-analytics-id={analyticsId}
                className="group min-w-0 flex-1 rounded-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/15"
            >
                <span className="block truncate text-sm font-medium text-foreground group-hover:text-primary" title={skill.displayName}>
                    {skill.displayName}
                </span>
                {skill.summary ? (
                    <span className="mt-0.5 line-clamp-2 text-xs leading-5 text-muted-foreground [overflow-wrap:anywhere]">
                        {skill.summary}
                    </span>
                ) : null}
                <span className="mt-1 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span className="truncate">@{skill.namespace}</span>
                    {skill.updatedAt ? (
                        <span
                            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap"
                            title={new Date(skill.updatedAt).toLocaleString(i18n.language)}
                        >
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {formatRelativeTime(skill.updatedAt, i18n.language)}
                        </span>
                    ) : null}
                </span>
            </Link>
        </li>
    )
}
