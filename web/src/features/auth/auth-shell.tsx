import type React from 'react'
import { ArrowLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSitePresentation } from '@/shared/hooks/use-site-presentation'
import { BrandMark } from '@/shared/components/brand-mark'
import { withBasePath } from '@/shared/lib/base-path'
import { cn } from '@/shared/lib/utils'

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
                <aside className="sticky top-0 hidden h-svh overflow-hidden border-r border-border bg-secondary/30 text-foreground xl:block">
                    <div
                        className="pointer-events-none absolute -left-28 -top-28 h-80 w-80 rounded-full bg-primary/10 blur-3xl"
                        aria-hidden="true"
                    />
                    <div
                        className="pointer-events-none absolute -bottom-28 -right-24 h-80 w-80 rounded-full bg-primary/10 blur-3xl"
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

                    <div className="relative z-10 px-12 pt-28 2xl:px-16">
                        <div className="flex items-center gap-3">
                            <BrandMark className="h-9 w-9" alt="" />
                            <span className="min-w-0 break-words text-lg font-semibold tracking-tight">{siteName}</span>
                        </div>

                        <span aria-hidden="true" className="mt-8 block h-1.5 w-12 rounded-full bg-primary" />

                        <h2 className="mt-5 max-w-[480px] whitespace-pre-line text-balance text-[clamp(2rem,3.1vw,2.75rem)] font-semibold leading-[1.2] tracking-tight">
                            {t('authShell.heroTitle')}
                        </h2>
                        <p className="mt-4 max-w-[400px] whitespace-pre-line text-[15px] leading-7 text-muted-foreground">
                            {t('authShell.heroSubtitle')}
                        </p>
                    </div>

                    <div className="pointer-events-none absolute bottom-[3%] -right-[3%] h-[60%] w-[78%]" aria-hidden="true">
                        <div className="absolute inset-6 rounded-full bg-primary/5 blur-2xl" />
                        <img
                            src={withBasePath('/login-skill-art-light.png')}
                            alt=""
                            width="1484"
                            height="1060"
                            className="relative h-full w-full object-contain dark:hidden"
                        />
                        <img
                            src={withBasePath('/login-skill-art-dark.png')}
                            alt=""
                            width="1484"
                            height="1060"
                            className="relative hidden h-full w-full object-contain dark:block"
                        />
                    </div>

                    <p className="absolute bottom-9 left-12 z-10 whitespace-pre-line text-[10px] font-medium uppercase leading-4 tracking-[0.28em] text-muted-foreground 2xl:left-16">
                        {t('authShell.shortTagline')}
                    </p>
                </aside>

                <div className="flex min-h-svh items-start justify-center px-5 pb-8 pt-20 sm:px-10 xl:px-12 xl:py-24">
                    <div className="w-full max-w-[500px]">{children}</div>
                </div>
            </div>
        </section>
    )
}
