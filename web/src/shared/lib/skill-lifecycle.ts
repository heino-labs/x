import type { SkillDetail, SkillLifecycleVersion, SkillSummary } from '@/api/types'

type SkillLifecycleCarrier =
    | Pick<SkillSummary, 'headlineVersion' | 'publishedVersion' | 'ownerPreviewVersion' | 'resolutionMode'>
    | Pick<SkillDetail, 'headlineVersion' | 'publishedVersion' | 'ownerPreviewVersion' | 'resolutionMode'>

/**
 * Small lifecycle helpers shared by list cards and detail pages so version-display rules stay
 * aligned with backend projections.
 */
export function getHeadlineVersion(skill: SkillLifecycleCarrier): SkillLifecycleVersion | null {
    return skill.headlineVersion ?? null
}

export function getPublishedVersion(skill: SkillLifecycleCarrier): SkillLifecycleVersion | null {
    return skill.publishedVersion ?? null
}

export function getOwnerPreviewVersion(skill: SkillLifecycleCarrier): SkillLifecycleVersion | null {
    return skill.ownerPreviewVersion ?? null
}

export function hasPendingOwnerPreview(skill: SkillLifecycleCarrier): boolean {
    return skill.ownerPreviewVersion?.status === 'PENDING_REVIEW'
}

/**
 * Returns true when the detail page is showing an owner-only preview version
 * (any non-published status: PENDING_REVIEW, REJECTED, DRAFT, etc.)
 */
export function isOwnerPreviewResolution(skill: SkillLifecycleCarrier): boolean {
    return skill.resolutionMode === 'OWNER_PREVIEW' && skill.headlineVersion?.status !== 'PUBLISHED'
}

/**
 * Display label for a version. GitHub-synced versions carry a long generated semver
 * (content digest + ingestion id), so they are shown by their sync revision instead.
 * Callers keep the raw version in a title or secondary line for traceability.
 */
export function formatVersionLabel(
    version: Pick<SkillLifecycleVersion, 'version' | 'syncRevision'>,
    t: (key: string, options?: Record<string, unknown>) => string,
): string {
    return version.syncRevision != null
        ? t('review.githubRevisionValue', { count: version.syncRevision })
        : `v${version.version}`
}
