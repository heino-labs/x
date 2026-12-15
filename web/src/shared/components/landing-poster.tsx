import type { CSSProperties, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { BrandMark } from '@/shared/components/brand-mark'
import { cn } from '@/shared/lib/utils'

export interface PosterQuadrant {
    key: string
    icon: LucideIcon
    title: string
    description: string
}

/**
 * Dual-axis composition: the value pillars sit in four quadrants around the
 * registry, which marks the focus at the axis intersection. Only theme tokens
 * are used, so it follows the light and dark palettes.
 */
export function PosterQuadrants({ items, className }: { items: PosterQuadrant[]; className?: string }) {
    return (
        <div className={cn('relative', className)}>
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden sm:block">
                <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-primary/30" />
                <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-primary/30" />
                <span className="absolute left-1/2 top-1/2 z-20 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-background ring-4 ring-primary">
                    <BrandMark className="h-7 w-7" />
                </span>
            </div>
            <div className="relative grid gap-4 sm:grid-cols-2 sm:gap-10">
                {items.map((item, index) => {
                    const Icon = item.icon
                    const filled = index === 0 || index === 3
                    return (
                        <article
                            key={item.key}
                            className={cn(
                                'landing-reveal relative z-10 flex flex-col gap-3 rounded-lg p-6',
                                filled
                                    ? 'bg-primary text-primary-foreground dark:bg-primary/15 dark:text-foreground dark:ring-1 dark:ring-inset dark:ring-primary/30'
                                    : 'bg-secondary text-foreground',
                            )}
                            style={{ '--reveal-delay': `${index * 110}ms` } as CSSProperties}
                        >
                            <span
                                className={cn(
                                    'flex h-11 w-11 items-center justify-center rounded-full',
                                    filled ? 'bg-primary-foreground/15 dark:bg-primary/20 dark:text-primary' : 'bg-primary/10 text-primary',
                                )}
                            >
                                <Icon className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <h3 className="text-lg font-bold tracking-tight">{item.title}</h3>
                            <p
                                className={cn(
                                    'text-sm leading-relaxed',
                                    filled ? 'text-primary-foreground/80 dark:text-muted-foreground' : 'text-[hsl(var(--text-secondary))]',
                                )}
                            >
                                {item.description}
                            </p>
                        </article>
                    )
                })}
            </div>
        </div>
    )
}

/** One step inside the primary band. */
export function PosterBandStep({
    icon,
    title,
    description,
    children,
    className,
    style,
}: {
    icon: ReactNode
    title: string
    description: string
    children: ReactNode
    className?: string
    style?: CSSProperties
}) {
    return (
        <li className={cn('flex gap-4', className)} style={style}>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-foreground/15 dark:bg-primary/20 dark:text-primary">
                {icon}
            </span>
            <div className="min-w-0 space-y-1.5">
                <h3 className="text-sm font-bold">{title}</h3>
                <p className="text-sm leading-relaxed text-primary-foreground/75 dark:text-muted-foreground">{description}</p>
                <div className="pt-1 text-sm font-semibold underline-offset-4 dark:text-primary [&_a:hover]:underline [&_a]:inline-flex [&_a]:items-center [&_a]:gap-1.5">
                    {children}
                </div>
            </div>
        </li>
    )
}
