import { useEffect, useState } from "react"

export type Theme = "light" | "dark"

export function useTheme(): [Theme, (t: Theme) => void] {
  const [theme, setThemeState] = useState<Theme>("light")
  useEffect(() => {
    setThemeState((document.documentElement.dataset.theme as Theme) || "light")
    const onChange = (e: Event) => setThemeState((e as CustomEvent<Theme>).detail)
    window.addEventListener("themechange", onChange)
    return () => window.removeEventListener("themechange", onChange)
  }, [])
  const setTheme = (t: Theme) => {
    document.documentElement.dataset.theme = t
    try { localStorage.setItem("theme", t) } catch {}
    window.dispatchEvent(new CustomEvent("themechange", { detail: t }))
  }
  return [theme, setTheme]
}
