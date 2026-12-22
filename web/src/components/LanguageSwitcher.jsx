import { useLocale } from '../context/contexts'
import { LANGUAGES } from '../i18n/translations'

export default function LanguageSwitcher() {
  const { lang, setLang, t } = useLocale()
  return (
    <div role="group" aria-label={t('language')} className="inline-flex rounded-lg bg-white/10 p-0.5">
      {LANGUAGES.map(({ code, label }) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={lang === code}
          onClick={() => setLang(code)}
          className={`rounded-md px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${lang === code ? 'bg-white text-ink' : 'text-neutral-200 hover:text-white'}`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
