import type React from 'react'
import { ArrowLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSitePresentation } from '@/shared/hooks/use-site-presentation'
import { BrandMark } from '@/shared/components/brand-mark'
import { withBasePath } from '@/shared/lib/base-path'
import { cn } from '@/shared/lib/utils'
import { SkillArt } from './skill-art'

interface AuthShellProps {
    children: React.ReactNode
    className?: string
}

const BACK_LINK_CLASS =
    'group inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/80 px-3.5 py-2 text-sm font-medium text-muted-foreground shadow-sm backdrop-blur transition-[background-color,color,box-shadow] duration-150 hover:bg-background hover:text-foreground hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

/** Shared theme-aware product introduction and form layout for login and registration. */
export function AuthShell({ children, className }: AuthShellProps) {
    const { t } = useTranslation()
    const { settings } = useSitePresentation()
    const siteName = settings.siteName ?? 'HT PLUS'

    const backLink = (
        <a data-analytics-id="navigation.home.open" href={withBasePath('/')} className={BACK_LINK_CLASS}>
            <ArrowLeft
                aria-hidden="true"
                className="h-4 w-4 transition-transform duration-150 group-hover:-translate-x-0.5 motion-reduce:transform-none"
            />
            {t('authShell.backHome')}
        </a>
    )

    return (
        <section className={cn('relative w-full', className)}>
            <div className="grid min-h-svh w-full bg-background xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <aside className="sticky top-0 hidden h-svh overflow-hidden border-r border-border bg-secondary/40 text-foreground xl:flex xl:flex-col">
                    {/* Ambient backdrop: soft brand glows over a faded dot grid. */}
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                        <div className="absolute -left-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-primary/10 blur-3xl" />
                        <div className="absolute -bottom-40 -right-24 h-[26rem] w-[26rem] rounded-full bg-amber-400/10 blur-3xl" />
                        <div className="absolute inset-0 bg-[radial-gradient(hsl(var(--foreground)/0.07)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_80%)]" />
                    </div>

                    <header className="relative z-10 flex items-center justify-between gap-4 px-12 pt-10 2xl:px-16">
                        <div className="flex min-w-0 items-center gap-3">
                            <BrandMark className="h-9 w-9 shrink-0" alt="" />
                            <span className="min-w-0 truncate text-lg font-semibold tracking-tight">{siteName}</span>
                        </div>
                        {backLink}
                    </header>

                    <div className="relative z-10 px-12 pt-14 2xl:px-16 2xl:pt-20">
                        <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
                            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary" />
                            {t('authShell.shortTagline').replace(/\n/g, ' ')}
                        </span>
                        <h2 className="mt-5 max-w-[560px] whitespace-pre-line text-balance text-[clamp(2rem,2.6vw,2.75rem)] font-semibold leading-[1.15] tracking-tight">
                            {t('authShell.heroTitle')}
                        </h2>
                        <p className="mt-4 max-w-[460px] whitespace-pre-line text-base leading-7 text-muted-foreground">
                            {t('authShell.heroSubtitle')}
                        </p>
                    </div>

                    <div className="relative z-0 flex min-h-0 flex-1 items-center justify-center px-10 pb-10 pt-4" aria-hidden="true">
                        <div className="h-full max-h-[460px] w-full max-w-[600px]">
                            <SkillArt />
                        </div>
                    </div>
                </aside>

                <div className="relative flex min-h-svh flex-col items-center justify-center px-5 pb-10 pt-24 sm:px-10 xl:px-12 xl:py-16">
                    <div className="absolute left-5 top-5 xl:hidden">{backLink}</div>
                    <div className="w-full max-w-[420px]">{children}</div>
                </div>
            </div>
        </section>
    )
}
