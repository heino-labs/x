export type Theme = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'skillhub-theme'
export const DEFAULT_THEME: Theme = 'light'

interface ThemeStorage {
    getItem(key: string): string | null
    setItem(key: string, value: string): void
}

export function isTheme(value: unknown): value is Theme {
    return value === 'light' || value === 'dark'
}

export function readStoredTheme(storage: ThemeStorage | undefined = getBrowserStorage()): Theme | null {
    if (!storage) return null

    try {
        const value = storage.getItem(THEME_STORAGE_KEY)
        return isTheme(value) ? value : null
    } catch {
        return null
    }
}

export function applyTheme(theme: Theme, root: HTMLElement = document.documentElement) {
    root.classList.toggle('dark', theme === 'dark')
    root.dataset.theme = theme
    root.style.colorScheme = theme
}

export function initializeTheme(root: HTMLElement = document.documentElement): Theme {
    const theme = readStoredTheme() ?? DEFAULT_THEME
    applyTheme(theme, root)
    return theme
}

export interface ThemeTransitionOrigin {
    x: number
    y: number
}

const THEME_REVEAL_DURATION = 800
const THEME_REVEAL_EASING = 'cubic-bezier(0.4, 0, 0.2, 1)'

function prefersReducedMotion(): boolean {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return false
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Applies a theme change and reveals the new palette with a circular wipe from
 * the trigger point, avoiding the abrupt whole-page flash. Browsers without the
 * View Transitions API, or users who prefer reduced motion, switch instantly.
 */
export function updateThemeWithTransition(update: () => void, origin?: ThemeTransitionOrigin): void {
    if (typeof document === 'undefined' || typeof document.startViewTransition !== 'function' || !origin || prefersReducedMotion()) {
        update()
        return
    }

    const { x, y } = origin
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))

    const transition = document.startViewTransition(update)
    transition.ready
        .then(() => {
            document.documentElement.animate(
                {
                    clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
                },
                {
                    duration: THEME_REVEAL_DURATION,
                    easing: THEME_REVEAL_EASING,
                    pseudoElement: '::view-transition-new(root)',
                },
            )
        })
        .catch(() => {
            // A transition can be skipped or interrupted; the theme update still applied.
        })
}

export function saveTheme(theme: Theme, storage: ThemeStorage | undefined = getBrowserStorage()) {
    if (!storage) return

    try {
        storage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
        // Storage can be unavailable in private browsing or hardened browser contexts.
    }
}

function getBrowserStorage(): Storage | undefined {
    if (typeof window === 'undefined') return undefined

    try {
        return window.localStorage
    } catch {
        return undefined
    }
}
