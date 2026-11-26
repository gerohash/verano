import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export type Theme = 'classic' | 'gta6'

const STORAGE_KEY = 'verano-theme'

interface ThemeContextValue {
  theme: Theme
  isGta6: boolean
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

function readInitialTheme(): Theme {
  if (typeof document === 'undefined') return 'classic'

  if (document.documentElement.dataset.theme === 'gta6') return 'gta6'

  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'gta6'
      ? 'gta6'
      : 'classic'
  } catch {
    return 'classic'
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(readInitialTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme

    const themeColor = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    )
    themeColor?.setAttribute('content', theme === 'gta6' ? '#080412' : '#0b0f19')

    try {
      window.localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      // La preferencia funciona igual durante la sesión aunque el navegador
      // bloquee el almacenamiento local.
    }
  }, [theme])

  const setTheme = useCallback((nextTheme: Theme) => {
    setThemeState(nextTheme)
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState((current) => (current === 'gta6' ? 'classic' : 'gta6'))
  }, [])

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      isGta6: theme === 'gta6',
      setTheme,
      toggleTheme,
    }),
    [setTheme, theme, toggleTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme debe usarse dentro de ThemeProvider')
  }
  return context
}
