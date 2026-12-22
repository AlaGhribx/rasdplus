import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Globe } from 'lucide-react'
import { useLocale } from '../context/contexts'
import { LANGUAGES } from '../i18n/translations'

/** Compact language menu. Arrow keys move between the languages and Escape closes it. */
export default function LanguageSwitcher() {
  const { lang, setLang, t } = useLocale()
  const [open, setOpen] = useState(false)
  const root = useRef(null)
  const button = useRef(null)
  const menu = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    menu.current.querySelector('[aria-checked=true]').focus()
    const closeOutside = (event) => !root.current?.contains(event.target) && setOpen(false)
    document.addEventListener('mousedown', closeOutside)
    return () => document.removeEventListener('mousedown', closeOutside)
  }, [open])

  const close = () => {
    setOpen(false)
    button.current.focus()
  }

  const onKeyDown = (event) => {
    if (event.key === 'Escape') close()
    if (event.key === 'Tab') setOpen(false)
    const items = [...menu.current.querySelectorAll('button')]
    const index = items.indexOf(document.activeElement)
    const target = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: -1 }[event.key]
    if (target === undefined) return
    event.preventDefault()
    items.at(target % items.length).focus()
  }

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${t('language')}: ${LANGUAGES.find(({ code }) => code === lang).label}`}
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold text-neutral-200 transition-colors hover:bg-white/10 hover:text-white aria-expanded:bg-white/10"
      >
        <Globe className="size-4.5" aria-hidden="true" />
        <span className="font-latin">{lang.toUpperCase()}</span>
        <ChevronDown className={`size-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <div ref={menu} role="menu" aria-label={t('language')} onKeyDown={onKeyDown} className="menu-in absolute end-0 top-full z-50 mt-2 w-44 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-xl">
          {LANGUAGES.map(({ code, label, dir }) => (
            <button
              key={code}
              type="button"
              role="menuitemradio"
              aria-checked={lang === code}
              lang={code}
              onClick={() => {
                setLang(code)
                close()
              }}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors hover:bg-neutral-100 ${lang === code ? 'text-brand' : 'text-neutral-800'}`}
            >
              <span className="w-6 text-start font-latin text-xs text-neutral-500">{code.toUpperCase()}</span>
              <span dir={dir}>{label}</span>
              {lang === code && <Check className="ms-auto size-4" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
