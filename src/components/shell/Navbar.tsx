'use client'

import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { setLang, useT, type Lang } from '@/i18n'
import { setTheme, useTheme } from './prefs'
import Segmented from './Segmented'

/** One navbar for every page (spec §2.1). `summary` is the live plot line, e.g. "Plot 1,284 m² · ย.8 · Condominium". */
export default function Navbar({ summary }: { summary?: string }) {
  const { t, lang } = useT()
  const theme = useTheme()
  return (
    <header className="flex h-14 items-center gap-6 border-b border-line bg-page px-4">
      <div className="flex items-center gap-2.5">
        {/* Mark: stacked slabs, the envelope in miniature. */}
        <svg viewBox="0 0 24 24" className="size-6 text-marigold" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinejoin="round" aria-hidden>
          <path d="M3 21V16h3v-4h3V7h6v5h3v4h3v5Z" />
        </svg>
        <span className="text-heading font-semibold">{t.product}</span>
      </div>
      {summary && <span className="truncate text-body-sm text-fg-2 tabular-nums">{summary}</span>}
      <div className="ml-auto flex items-center gap-2">
        <Segmented<Lang>
          label={t.language}
          value={lang}
          onChange={setLang}
          className="w-24"
          items={[
            { value: 'th', label: 'TH' },
            { value: 'en', label: 'EN' },
          ]}
        />
        <Button
          variant="outline"
          size="icon-lg"
          aria-label={theme === 'dark' ? t.toLight : t.toDark}
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="bg-panel dark:bg-panel"
        >
          {theme === 'dark' ? <Sun strokeWidth={1.75} /> : <Moon strokeWidth={1.75} />}
        </Button>
      </div>
    </header>
  )
}
