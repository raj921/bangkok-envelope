'use client'

import { save, useHtml } from '@/components/shell/prefs'
import { dicts, type Lang } from './dict'

export type { Dict, Lang } from './dict'

export const useLang = () => useHtml<Lang>((html) => (html.lang === 'th' ? 'th' : 'en'), 'en')

export const setLang = (lang: Lang) => {
  save('lang', lang)
  document.documentElement.lang = lang // Thai word breaking and screen-reader voice follow this
}

/** Current dictionary plus a number formatter for the current language. */
export const useT = () => {
  const lang = useLang()
  const nf = new Intl.NumberFormat(lang === 'th' ? 'th-TH' : 'en-US', { maximumFractionDigits: 0 })
  return { lang, t: dicts[lang], num: (n: number) => nf.format(n) }
}
