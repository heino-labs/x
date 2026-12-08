import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Star } from 'lucide-react'
import { useUserRating, useRate } from './use-rating'
import { useAuth } from '@/features/auth/use-auth'
import { cn } from '@/shared/lib/utils'

interface RatingInputProps {
    skillId: number
    onRequireLogin?: () => void
}

export function RatingInput({ skillId, onRequireLogin }: RatingInputProps) {
    const { t } = useTranslation()
    const { data: userRating, isLoading } = useUserRating(skillId)
    const rateMutation = useRate(skillId)
    const { isAuthenticated } = useAuth()
    const [hoveredRating, setHoveredRating] = useState<number | null>(null)

    const currentRating = userRating?.rated ? userRating.score : 0

    const handleRate = (rating: number) => {
        if (!isAuthenticated) {
            onRequireLogin?.()
            return
        }
        rateMutation.mutate(rating)
    }

    const displayRating = hoveredRating ?? currentRating
    const ratingAnalyticsIds = [
        'skill.rating.one.request',
        'skill.rating.two.request',
        'skill.rating.three.request',
        'skill.rating.four.request',
        'skill.rating.five.request',
    ]

    return (
        <div className="flex min-h-8 items-center gap-2">
            <div className="flex items-center" onMouseLeave={() => setHoveredRating(null)}>
                {[1, 2, 3, 4, 5].map(rating => {
                    const isFilled = rating <= displayRating
                    return (
                        <button
                            data-analytics-id={ratingAnalyticsIds[rating - 1]}
                            key={rating}
                            type="button"
                            aria-label={t('ratingInput.rateAria', { score: rating })}
                            aria-pressed={rating === currentRating}
                            className="rounded-md p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed"
                            onMouseEnter={() => setHoveredRating(rating)}
                            onFocus={() => setHoveredRating(rating)}
                            onBlur={() => setHoveredRating(null)}
                            onClick={() => handleRate(rating)}
                            disabled={isLoading || rateMutation.isPending}
                        >
                            <Star
                                className={cn(
                                    'h-5 w-5 transition-colors duration-100',
                                    isFilled ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground/40',
                                )}
                                aria-hidden="true"
                            />
                        </button>
                    )
                })}
            </div>
            {currentRating > 0 && (
                <span className="text-sm text-muted-foreground">{t('ratingInput.yourRating', { score: currentRating })}</span>
            )}
        </div>
    )
}
