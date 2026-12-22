import { useId, useState } from 'react'
import { LocateFixed, MapPin } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useLocale } from '../context/contexts'
import { locateDevice, searchAddress } from '../lib/geocode'
import { reportLink } from '../lib/reportLink'

/** First step of a report: an address or the position of the device, then the form opens prefilled. */
export default function LocationSearch() {
  const { t, lang } = useLocale()
  const navigate = useNavigate()
  const id = useId()
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(null)
  const [problem, setProblem] = useState(null)

  const search = async (event) => {
    event.preventDefault()
    if (busy) return
    const text = query.trim()
    if (!text) {
      navigate(reportLink())
      return
    }
    setBusy('addressSearching')
    setProblem(null)
    try {
      const place = await searchAddress(text, lang)
      if (place) navigate(reportLink(place))
      else setProblem('addressNotFound')
    } catch {
      setProblem('addressFailed')
    }
    setBusy(null)
  }

  const locate = async () => {
    if (busy) return
    setBusy('detecting')
    setProblem(null)
    try {
      const { latitude, longitude } = await locateDevice()
      navigate(reportLink({ lat: latitude, lng: longitude }))
    } catch (key) {
      setProblem(key)
    }
    setBusy(null)
  }

  return (
    <form onSubmit={search} role="search" className="max-w-xl">
      <label htmlFor={id} className="mb-2 block font-semibold">{t('stepLocation')}</label>
      <div className="flex items-center gap-1 rounded-xl bg-white p-1.5 has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-brand-bright">
        <MapPin className="ms-2.5 size-5 shrink-0 text-neutral-500" aria-hidden="true" />
        <input
          id={id}
          type="search"
          dir="auto"
          maxLength={200}
          autoComplete="street-address"
          placeholder={t('heroSearchPlaceholder')}
          aria-describedby={`${id}-message`}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="min-w-0 flex-1 bg-transparent px-2 py-3 text-base text-ink outline-none placeholder:text-neutral-500 rtl:text-right"
        />
        <button type="submit" aria-disabled={Boolean(busy)} className="btn btn-primary px-5 py-3 text-base sm:px-7">{t('heroReport')}</button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
        <button type="button" onClick={locate} aria-disabled={Boolean(busy)} className="btn border border-white/40 text-white hover:border-white/70 hover:bg-white/10">
          <LocateFixed className="size-4" aria-hidden="true" /> {t('useMyLocation')}
        </button>
        <a href="#map" className="rounded py-2 text-sm font-semibold text-neutral-200 underline underline-offset-4 hover:text-white">{t('heroSecondary')}</a>
      </div>
      <div id={`${id}-message`} role="status" className="mt-3 text-sm">
        {busy && <p className="text-neutral-200">{t(busy)}</p>}
        {problem && (
          <p className="rounded-lg border border-white/20 bg-white/10 px-3 py-2.5 text-white">
            {t(problem)}{' '}
            <Link to={reportLink()} className="font-semibold whitespace-nowrap underline underline-offset-4">{t('placeOnMap')}</Link>
          </p>
        )}
      </div>
    </form>
  )
}
