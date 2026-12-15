import { Suspense, useEffect, useRef, useState } from 'react'
import { Outlet, Link, useRouterState } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Menu, X } from 'lucide-react'
import { useAuth } from '@/features/auth/use-auth'
import { useSitePresentation } from '@/shared/hooks/use-site-presentation'
import { presentationText } from '@/shared/hooks/use-site-presentation'
import { BrandMark } from '@/shared/components/brand-mark'
import { buttonVariants } from '@/shared/ui/button'
import { LanguageSwitcher } from '@/shared/components/language-switcher'
import { ThemeToggle } from '@/shared/components/theme-toggle'
import { UserMenu } from '@/shared/components/user-menu'
import { NotificationBell } from '@/features/notification/notification-bell'
import { dismissOpenOverlays } from '@/shared/lib/dismiss-open-overlays'
import { syncDocumentLanguage } from '@/shared/lib/document-language'
import { DashboardSidebar, SIDEBAR_GROUPS } from '@/pages/dashboard'
import { canViewGovernanceCenter } from '@/shared/lib/governance-access'
import { useMyNamespaces } from '@/shared/hooks/use-namespace-queries'
import { canAccessReviewCenter } from '@/features/review/review-paths'
import { APP_HEADER_CONTENT_CLASS_NAME, getAppHeaderClassName } from './layout-header-style'
import { APP_FRAME_CLASS_NAME } from '@/shared/lib/layout-frame'
import { AUTH_ENTRY_PATHS, SPLIT_AUTH_PATHS, getAppMainContentLayout, resolveAppMainContentPathname } from './layout-main-content'
import { cn } from '@/shared/lib/utils'

const FOOTER_LINK_CLASS_NAME =
    'group relative inline-flex py-0.5 transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-secondary after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-foreground/60 after:transition-transform after:duration-200 hover:after:scale-x-100 motion-reduce:after:transition-none'

/**
 * Application shell shared by all routed pages.
 *
 * It owns the global header, footer, language switcher, auth-aware navigation, and suspense
 * fallback used while lazy route modules are loading.
 */
export function Layout() {
    const { settings: presentation } = useSitePresentation()
    const { t, i18n } = useTranslation()
    const { pathname, resolvedPathname } = useRouterState({
        select: s => ({
            pathname: s.location.pathname,
            resolvedPathname: s.resolvedLocation?.pathname,
        }),
    })
    const { user, isLoading } = useAuth()
    const [isHeaderElevated, setIsHeaderElevated] = useState(false)
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const previousPathnameRef = useRef(pathname)
    const contentLayoutPathname = resolveAppMainContentPathname(pathname, resolvedPathname)
    const mainContentLayout = getAppMainContentLayout(contentLayoutPathname)
    const isAuthEntryRoute = AUTH_ENTRY_PATHS.includes(contentLayoutPathname as (typeof AUTH_ENTRY_PATHS)[number])
    const isSplitAuthRoute = SPLIT_AUTH_PATHS.includes(contentLayoutPathname as (typeof SPLIT_AUTH_PATHS)[number])
    // Landing hero runs under the header; it stays borderless until the page scrolls.
    const isHeaderOverlay = contentLayoutPathname === '/' && !isHeaderElevated && !mobileMenuOpen
    const showSidebar = mainContentLayout.sidebarRowClassName !== undefined
    const governanceVisible = canViewGovernanceCenter(user?.platformRoles)
    const { data: managedNamespaces } = useMyNamespaces(Boolean(user) && showSidebar)
    const reviewVisible = canAccessReviewCenter(user?.platformRoles, managedNamespaces)
    const filteredDashboardGroups = SIDEBAR_GROUPS.map(group => ({
        ...group,
        items: group.items.filter(
            item =>
                (!item.admin || governanceVisible) &&
                (!item.review || reviewVisible) &&
                (!item.superAdmin || user?.platformRoles?.includes('SUPER_ADMIN')) &&
                (!item.passwordCapability || user?.canChangePassword === true),
        ),
    })).filter(group => group.items.length > 0)

    useEffect(() => {
        syncDocumentLanguage(i18n.resolvedLanguage ?? i18n.language)
    }, [i18n.language, i18n.resolvedLanguage])

    useEffect(() => {
        const updateHeaderElevation = () => {
            setIsHeaderElevated(window.scrollY > 0)
        }

        updateHeaderElevation()
        window.addEventListener('scroll', updateHeaderElevation, { passive: true })

        return () => {
            window.removeEventListener('scroll', updateHeaderElevation)
        }
    }, [])

    // Pathname-only: search debounce on /search must not dismiss overlays mid-typing.
    useEffect(() => {
        if (previousPathnameRef.current === pathname) {
            return
        }
        previousPathnameRef.current = pathname
        dismissOpenOverlays()
    }, [pathname])

    const navItems: Array<{
        label: string
        to: string
        analyticsId?: string
        exact?: boolean
        auth?: boolean
    }> = [
        { label: t('nav.landing'), to: '/', analyticsId: 'navigation.home.open', exact: true },
        { label: t('nav.publish'), to: '/dashboard/publish', analyticsId: 'skill.publish.open', auth: true },
        { label: t('nav.marketplace'), to: '/search', analyticsId: 'navigation.skills.open' },
        { label: t('nav.githubSkills'), to: '/github', analyticsId: 'navigation.github.open' },
        { label: t('nav.suites'), to: '/suites', analyticsId: 'navigation.suites.open' },
        { label: t('nav.dashboard'), to: '/dashboard', analyticsId: 'navigation.dashboard.open', auth: true },
    ]

    const isActive = (to: string, exact?: boolean) => {
        if (exact) return pathname === to
        // "Console" button: highlighted only on the /dashboard home page or under /settings/*
        if (to === '/dashboard') {
            return pathname === '/dashboard' || pathname.startsWith('/settings/')
        }
        // Keep matching strict so parent dashboard paths do not highlight unrelated child links.
        return pathname === to
    }

    return (
        <div className="min-h-screen flex flex-col relative" style={{ background: 'var(--bg-page, hsl(var(--background)))' }}>
            <div className="pointer-events-none absolute inset-0 z-0 overflow-x-clip" aria-hidden>
                <div
                    className="absolute top-0 right-0 hidden h-[500px] w-[600px] rounded-full opacity-90 dark:block"
                    style={{
                        background:
                            'radial-gradient(ellipse at 70% 20%, hsl(var(--glow-accent) / 0.12) 0%, hsl(var(--glow-primary) / 0.07) 40%, transparent 70%)',
                        filter: 'blur(60px)',
                    }}
                />
            </div>

            <header
                className={
                    isSplitAuthRoute
                        ? 'absolute right-5 top-4 z-50 flex items-center sm:right-10'
                        : getAppHeaderClassName(isHeaderElevated, isHeaderOverlay)
                }
                style={isSplitAuthRoute || isHeaderOverlay ? undefined : { borderColor: 'hsl(var(--border))' }}
            >
                <div className={isSplitAuthRoute ? 'flex items-center' : APP_HEADER_CONTENT_CLASS_NAME}>
                    {!isSplitAuthRoute ? (
                        <Link
                            data-analytics-id="navigation.home.open"
                            to="/"
                            className="flex min-w-0 max-w-[min(40vw,18rem)] items-center gap-2 text-xl font-semibold tracking-tight"
                            style={{ color: 'hsl(var(--foreground))' }}
                        >
                            {presentation.logoUrl ? <BrandMark className="h-8 w-8 shrink-0" /> : null}
                            <span className="truncate" title={presentation.siteName ?? 'HT PLUS'}>
                                {presentation.siteName ?? 'HT PLUS'}
                            </span>
                        </Link>
                    ) : null}

                    {!isAuthEntryRoute ? (
                        <nav className="hidden xl:flex items-center gap-1">
                            {navItems.map(item => {
                                if (item.auth && !user) return null
                                const active = isActive(item.to, item.exact)

                                return (
                                    <Link
                                        data-analytics-id={item.analyticsId}
                                        key={item.to}
                                        to={item.to}
                                        aria-current={active ? 'page' : undefined}
                                        className={cn(
                                            'relative rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150',
                                            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                                            'after:absolute after:inset-x-3 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-primary after:transition-opacity after:duration-150',
                                            active
                                                ? 'text-foreground after:opacity-100'
                                                : 'text-muted-foreground after:opacity-0 hover:text-foreground',
                                        )}
                                    >
                                        {item.label}
                                    </Link>
                                )
                            })}
                        </nav>
                    ) : null}

                    <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0" style={{ color: 'hsl(var(--text-secondary))' }}>
                        {!isAuthEntryRoute ? (
                            <button
                                data-analytics-id="navigation.menu.toggle"
                                type="button"
                                className="xl:hidden inline-flex items-center justify-center rounded-lg p-2 hover:bg-accent transition-colors"
                                onClick={() => setMobileMenuOpen(prev => !prev)}
                                aria-expanded={mobileMenuOpen}
                                aria-label={t(mobileMenuOpen ? 'layout.closeNavigation' : 'layout.openNavigation')}
                            >
                                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                            </button>
                        ) : null}
                        <ThemeToggle />
                        <LanguageSwitcher />
                        {user && <NotificationBell />}
                        {isLoading ? null : user ? (
                            <UserMenu user={user} />
                        ) : !isAuthEntryRoute ? (
                            <Link
                                data-analytics-id="auth.login.open"
                                to="/login"
                                className={buttonVariants({
                                    variant: 'soft',
                                    size: 'sm',
                                    className: 'rounded-full border-primary/30 bg-primary/10 px-3.5 text-primary hover:bg-primary/15',
                                })}
                            >
                                {t('nav.login')}
                            </Link>
                        ) : null}
                    </div>
                </div>
            </header>

            {mobileMenuOpen && !isAuthEntryRoute ? (
                <div className="xl:hidden sticky top-[57px] z-40 border-b border-border bg-background/95 backdrop-blur-xl">
                    <nav className={`${APP_FRAME_CLASS_NAME} flex flex-col gap-1 py-3`}>
                        {navItems.map(item => {
                            if (item.auth && !user) return null
                            const active = isActive(item.to, item.exact)
                            return (
                                <Link
                                    data-analytics-id={item.analyticsId}
                                    key={item.to}
                                    to={item.to}
                                    className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                                        active ? 'bg-accent text-foreground' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                                    }`}
                                    onClick={() => setMobileMenuOpen(false)}
                                >
                                    {item.label}
                                </Link>
                            )
                        })}
                    </nav>
                </div>
            ) : null}

            <main className={mainContentLayout.mainClassName}>
                <Suspense
                    fallback={
                        <div className={`${APP_FRAME_CLASS_NAME} space-y-3 py-8 animate-fade-up`}>
                            <div className="h-8 w-36 animate-shimmer rounded-md" />
                            <div className="h-4 w-56 animate-shimmer rounded-md" />
                            <div className="h-48 animate-shimmer rounded-lg" />
                        </div>
                    }
                >
                    <div className={mainContentLayout.contentClassName}>
                        {showSidebar ? (
                            <div className={mainContentLayout.sidebarRowClassName ?? 'flex flex-col lg:flex-row gap-6'}>
                                <DashboardSidebar groups={filteredDashboardGroups} user={user} t={t} pathname={contentLayoutPathname} />
                                <div className={mainContentLayout.sidebarContentClassName ?? 'flex-1 min-w-0'}>
                                    <Outlet />
                                </div>
                            </div>
                        ) : (
                            <Outlet />
                        )}
                    </div>
                </Suspense>
            </main>

            {!isAuthEntryRoute && presentation.sections.footer.enabled ? (
                <footer
                    className="relative z-10 mt-auto border-t bg-secondary/50 [overflow-wrap:anywhere]"
                    style={{ borderColor: 'hsl(var(--border))' }}
                >
                    <div
                        className={`${APP_FRAME_CLASS_NAME} flex flex-col gap-4 py-6 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between`}
                    >
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <Link
                                data-analytics-id="navigation.home.open"
                                to="/"
                                aria-label={presentation.siteName ?? 'HT PLUS'}
                                className="flex w-fit items-center gap-2 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                            >
                                <BrandMark alt="" className="h-6 w-6 rounded-md bg-background ring-1 ring-border/70" />
                                <span className="font-semibold text-foreground">{presentation.siteName ?? 'HT PLUS'}</span>
                            </Link>
                            <span className="text-xs">
                                {presentationText(presentation, 'footer', 'copyright', i18n.resolvedLanguage, t)}
                            </span>
                        </div>
                        <nav aria-label={t('portal.footer.label')} className="flex flex-wrap items-center gap-x-5 gap-y-2">
                            <Link
                                data-analytics-id="navigation.skills.open"
                                to="/search"
                                search={{ q: '', sort: 'relevance', page: 0, starredOnly: false }}
                                className={FOOTER_LINK_CLASS_NAME}
                            >
                                {presentationText(presentation, 'footer', 'marketLabel', i18n.resolvedLanguage, t)}
                            </Link>
                            <Link data-analytics-id="skill.publish.open" to="/dashboard/publish" className={FOOTER_LINK_CLASS_NAME}>
                                {presentationText(presentation, 'footer', 'publishLabel', i18n.resolvedLanguage, t)}
                            </Link>
                            <Link data-analytics-id="navigation.dashboard.open" to="/dashboard" className={FOOTER_LINK_CLASS_NAME}>
                                {presentationText(presentation, 'footer', 'consoleLabel', i18n.resolvedLanguage, t)}
                            </Link>
                            <Link data-analytics-id="guide.quickstart.open" to="/" hash="quickstart" className={FOOTER_LINK_CLASS_NAME}>
                                {t('portal.footer.guide')}
                            </Link>
                            <Link data-analytics-id="navigation.privacy.open" to="/privacy" className={FOOTER_LINK_CLASS_NAME}>
                                {presentationText(presentation, 'footer', 'privacyLabel', i18n.resolvedLanguage, t)}
                            </Link>
                            <Link data-analytics-id="navigation.terms.open" to="/terms" className={FOOTER_LINK_CLASS_NAME}>
                                {presentationText(presentation, 'footer', 'termsLabel', i18n.resolvedLanguage, t)}
                            </Link>
                        </nav>
                    </div>
                </footer>
            ) : null}
        </div>
    )
}
