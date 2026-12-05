'use client'

import { useSyncExternalStore } from 'react'

// <html> is the single source of truth: the inline script in app/layout.tsx sets class/lang before paint,
// and these hooks re-render when either attribute changes. Storage keys must match that script.
const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'lang'] })
  return () => observer.disconnect()
}

export const useHtml = <T,>(read: (html: HTMLElement) => T, server: T) =>
  useSyncExternalStore(subscribe, () => read(document.documentElement), () => server)

export const save = (key: 'theme' | 'lang', value: string) => {
  try {
    localStorage.setItem(key, value)
  } catch {} // private mode: the choice just doesn't persist
}

export type Theme = 'light' | 'dark'

/** Resolved theme for the map and anything else drawn outside CSS. */
export const useTheme = () => useHtml<Theme>((html) => (html.classList.contains('dark') ? 'dark' : 'light'), 'light')

export const setTheme = (theme: Theme) => {
  save('theme', theme)
  document.documentElement.classList.toggle('dark', theme === 'dark')
}
