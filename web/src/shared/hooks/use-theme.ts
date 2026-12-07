import { useCallback, useState } from 'react'
import {
    applyTheme,
    DEFAULT_THEME,
    readStoredTheme,
    saveTheme,
    updateThemeWithTransition,
    type Theme,
    type ThemeTransitionOrigin,
} from '@/shared/lib/theme'

export function useTheme() {
    const [theme, setThemeState] = useState<Theme>(() => readStoredTheme() ?? DEFAULT_THEME)

    const setTheme = useCallback((nextTheme: Theme, origin?: ThemeTransitionOrigin) => {
        updateThemeWithTransition(() => {
            applyTheme(nextTheme)
            saveTheme(nextTheme)
            setThemeState(nextTheme)
        }, origin)
    }, [])

    const toggleTheme = useCallback(
        (origin?: ThemeTransitionOrigin) => {
            setTheme(theme === 'light' ? 'dark' : 'light', origin)
        },
        [setTheme, theme],
    )

    return { theme, setTheme, toggleTheme }
}
