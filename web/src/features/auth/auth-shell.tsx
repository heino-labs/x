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

/** Shared theme-aware product introduction and form layout for login and registration. */
export function AuthShell({ children, className }: AuthShellProps) {
    const { t } = useTranslation()
    const { settings } = useSitePresentation()
    const siteName = settings.siteName ?? 'HT PLUS'

    return (
        <section className={cn('relative w-full', className)}>
            <a
                data-analytics-id="navigation.home.open"
                href={withBasePath('/')}
                className="group absolute left-5 top-5 z-20 inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/80 px-3.5 py-2 text-sm font-medium text-foreground shadow-sm backdrop-blur transition-[background-color,box-shadow,transform] duration-150 hover:-translate-y-0.5 hover:bg-background hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:translate-y-0 motion-reduce:transform-none xl:hidden"
            >
                <ArrowLeft
                    aria-hidden="true"
                    className="h-4 w-4 text-muted-foreground transition-[transform,color] duration-150 group-hover:-translate-x-0.5 group-hover:text-foreground motion-reduce:transform-none"
                />
                {t('authShell.backHome')}
            </a>
            <div className="grid min-h-svh w-full bg-background xl:grid-cols-[53fr_47fr]">
                <aside className="sticky top-0 hidden h-svh overflow-hidden border-r border-border bg-secondary/20 text-foreground xl:block">
                    <div
                        className="pointer-events-none absolute -bottom-40 -left-36 h-[30rem] w-[30rem] rounded-full bg-primary/[0.07] blur-3xl"
                        aria-hidden="true"
                    />

                    <a
                        data-analytics-id="navigation.home.open"
                        href={withBasePath('/')}
                        className="group absolute left-12 top-10 z-20 inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/70 px-3.5 py-2 text-sm font-medium text-muted-foreground shadow-sm backdrop-blur transition-[background-color,color,box-shadow,transform] duration-150 hover:-translate-y-0.5 hover:bg-background hover:text-foreground hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:translate-y-0 motion-reduce:transform-none 2xl:left-16"
                    >
                        <ArrowLeft
                            aria-hidden="true"
                            className="h-4 w-4 transition-transform duration-150 group-hover:-translate-x-0.5 motion-reduce:transform-none"
                        />
                        {t('authShell.backHome')}
                    </a>

                    <div className="absolute right-12 top-10 z-10 max-w-[400px] 2xl:right-16 2xl:top-12">
                        <div className="flex items-center gap-3">
                            <BrandMark className="h-9 w-9" alt="" />
                            <span className="min-w-0 break-words text-lg font-semibold tracking-tight">{siteName}</span>
                        </div>

                        <span aria-hidden="true" className="mt-8 block h-px w-14 bg-foreground/25" />

                        <h2 className="mt-6 max-w-[400px] whitespace-pre-line text-balance text-[clamp(1.75rem,2.8vw,2.5rem)] font-semibold leading-[1.2] tracking-tight">
                            {t('authShell.heroTitle')}
                        </h2>
                        <p className="mt-4 max-w-[340px] whitespace-pre-line text-[15px] leading-7 text-muted-foreground">
                            {t('authShell.heroSubtitle')}
                        </p>

                        <p className="mt-10 whitespace-pre-line text-[10px] font-medium uppercase leading-4 tracking-[0.28em] text-muted-foreground">
                            {t('authShell.shortTagline')}
                        </p>
                    </div>

                    <div className="pointer-events-none absolute -bottom-[6%] -left-[8%] aspect-[4/3] w-[62%]" aria-hidden="true">
                        <SkillArt className="relative" />
                    </div>
                </aside>

                <div className="flex min-h-svh items-start justify-center px-5 pb-8 pt-20 sm:px-10 xl:px-12 xl:py-24">
                    <div className="w-full max-w-[500px]">{children}</div>
                </div>
            </div>
        </section>
    )
}
