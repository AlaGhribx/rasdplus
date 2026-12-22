import { useLayoutEffect, useMemo, useState } from 'react'
import { LANGUAGE_KEY } from '../api/client'
import { LANGUAGES, translate } from '../i18n/translations'
import { LocaleContext } from './contexts'

export default function LocaleProvider({ children }) {
  const [lang, setLang] = useState(() => {
    const stored = localStorage.getItem(LANGUAGE_KEY)
    return LANGUAGES.some((language) => language.code === stored) ? stored : 'ar'
  })

  const value = useMemo(() => {
    const { dir, locale } = LANGUAGES.find((language) => language.code === lang)
    return {
      lang,
      dir,
      setLang: (code) => {
        // Stored first, because the API client reads the language from there.
        localStorage.setItem(LANGUAGE_KEY, code)
        setLang(code)
      },
      t: (key, values) => translate(lang, key, values),
      name: (service) => service?.[`name_${lang}`] ?? '',
      formatDate: (date, options = { dateStyle: 'medium' }) => new Intl.DateTimeFormat(locale, options).format(new Date(date)),
      formatNumber: (number, options) => new Intl.NumberFormat(locale, options).format(number),
    }
  }, [lang])

  useLayoutEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = value.dir
  }, [lang, value.dir])

  return <LocaleContext value={value}>{children}</LocaleContext>
}
