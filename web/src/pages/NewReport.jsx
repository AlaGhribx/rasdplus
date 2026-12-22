import { useEffect, useRef, useState } from 'react'
import { CircleCheckBig, LocateFixed } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import api, { describeError, toFormData } from '../api/client'
import PhotoInput from '../components/PhotoInput'
import ReportDetailModal from '../components/ReportDetailModal'
import { LocationPicker } from '../components/ReportMap'
import { ErrorNotice, Field, Modal, ServiceIcon, Spinner, StatusBadge } from '../components/ui'
import { useLocale, useToast } from '../context/contexts'
import useFetch from '../hooks/useFetch'
import { formatAddress, locateDevice } from '../lib/geocode'
import { readReportLink } from '../lib/reportLink'

const EMPTY = { title: '', description: '', address: '', service_id: null, position: null, image: null }
const NO_FAILURE = { message: null, fields: {} }

function Step({ number, title, text, children }) {
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="flex items-center gap-3 text-lg font-bold text-ink">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand text-sm text-white">{number}</span>
        {title}
      </h2>
      {text && <p className="mt-1 text-sm text-neutral-600">{text}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}

/** Address suggestion from OpenStreetMap; it never replaces what the citizen typed. */
function useAddressSuggestion(position, lang, onAddress) {
  const callback = useRef(onAddress)
  useEffect(() => {
    callback.current = onAddress
  })
  const [lat, lng] = position ?? []

  useEffect(() => {
    if (lat === undefined) return undefined
    const controller = new AbortController()
    // Nominatim allows one request per second at most.
    const timer = setTimeout(() => {
      fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=17&lat=${lat}&lon=${lng}&accept-language=${lang}`, { signal: controller.signal })
        .then((response) => (response.ok ? response.json() : null))
        .then((place) => {
          const address = place && formatAddress(place, lang)
          if (address) callback.current(address)
        })
        .catch(() => {}) // The address is optional, so a failure needs no message.
    }, 1000)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [lat, lng, lang])
}

function DuplicateModal({ duplicate, busy, onConfirm, onFollow, onForce, onClose }) {
  const { t } = useLocale()
  const report = duplicate.nearby_report
  return (
    <Modal title={t('duplicateTitle')} onClose={onClose}>
      <p className="text-sm">{t('duplicateText', { n: duplicate.distance_m })}</p>
      <div className="mt-4 flex gap-4 rounded-lg border border-neutral-200 p-3">
        {report.image_url && <img src={report.image_url} alt="" className="size-24 rounded-md object-cover" />}
        <div className="min-w-0 space-y-2">
          <bdi className="block font-semibold text-ink">{report.title}</bdi>
          <bdi className="block text-xs text-neutral-500">{report.reference_code}</bdi>
          <StatusBadge status={report.status} />
        </div>
      </div>
      {report.is_mine && <p className="mt-3 text-sm text-neutral-600">{t('duplicateMine')}</p>}
      <div className="mt-5 grid gap-2">
        {report.is_mine || report.has_upvoted ? (
          <button type="button" onClick={onFollow} className="btn btn-primary">{t('duplicateFollow')}</button>
        ) : (
          <button type="button" disabled={busy} onClick={onConfirm} className="btn btn-primary">{t('duplicateConfirm')}</button>
        )}
        <button type="button" disabled={busy} onClick={onForce} className="btn btn-outline">{busy ? t('submitting') : t('duplicateNew')}</button>
      </div>
    </Modal>
  )
}

export default function NewReport() {
  const { t, lang, name } = useLocale()
  const toast = useToast()
  const servicesRequest = useFetch('/services')
  const [params, setParams] = useSearchParams()
  const [prefill] = useState(() => readReportLink(params))
  const [values, setValues] = useState({ ...EMPTY, ...prefill })
  const [addressEdited, setAddressEdited] = useState(false)
  const [gps, setGps] = useState({ busy: false, message: null })
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState(NO_FAILURE)
  const [duplicate, setDuplicate] = useState(null)
  const [created, setCreated] = useState(null)
  const [followId, setFollowId] = useState(null)

  const set = (changes) => setValues((current) => ({ ...current, ...changes }))

  // The category of the link counts only if the municipality has it.
  const linked = servicesRequest.data?.data.find((service) => String(service.id) === params.get('service'))
  const serviceId = values.service_id ?? linked?.id ?? null

  // An address that came with the position is kept until the marker moves.
  const known = prefill.address && values.position === prefill.position
  useAddressSuggestion(known ? null : values.position, lang, (address) => {
    if (!addressEdited) set({ address })
  })

  const detect = async () => {
    setGps({ busy: true, message: null })
    try {
      const coords = await locateDevice()
      set({ position: [coords.latitude, coords.longitude] })
      setGps({ busy: false, message: t('gpsAccuracy', { n: Math.round(coords.accuracy) }) })
    } catch (key) {
      setGps({ busy: false, message: t(key) })
    }
  }

  const send = async (confirmDuplicate) => {
    setBusy(true)
    setFailure(NO_FAILURE)
    try {
      const { position, ...rest } = values
      const { data } = await api.post(
        '/reports',
        toFormData({ ...rest, service_id: serviceId, latitude: position[0].toFixed(7), longitude: position[1].toFixed(7), confirm_duplicate: confirmDuplicate ? 1 : 0 }),
      )
      setDuplicate(null)
      setCreated(data.data)
      window.scrollTo({ top: 0 })
    } catch (error) {
      if (error.response?.status === 409) {
        setDuplicate(error.response.data)
      } else {
        setDuplicate(null)
        setFailure(describeError(error, t))
      }
    } finally {
      setBusy(false)
    }
  }

  const submit = (event) => {
    event.preventDefault()
    const missing = {
      ...(!values.position && { latitude: t('locationRequired') }),
      ...(!serviceId && { service_id: t('categoryRequired') }),
      ...(!values.image && { image: t('photoRequired') }),
    }
    const messages = Object.values(missing)
    if (messages.length) setFailure({ message: messages.join(' '), fields: missing })
    else send(false)
  }

  const confirmExisting = async () => {
    setBusy(true)
    try {
      await api.post(`/reports/${duplicate.nearby_report.id}/upvote`)
      toast(t('upvoted'))
      setFollowId(duplicate.nearby_report.id)
      setDuplicate(null)
    } catch (error) {
      toast(describeError(error, t).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const restart = () => {
    setValues(EMPTY)
    setParams({}, { replace: true })
    setAddressEdited(false)
    setGps({ busy: false, message: null })
    setCreated(null)
  }

  if (created) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <div className="card p-8 text-center">
          <CircleCheckBig className="mx-auto size-14 text-emerald-600" aria-hidden="true" />
          <h1 className="mt-4 text-2xl font-bold text-ink">{t('successTitle')}</h1>
          <p className="mt-2 text-neutral-600">{t('successText', { service: name(created.service) })}</p>
          <p className="mt-4 text-2xl font-bold text-ink"><bdi>{created.reference_code}</bdi></p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/my-reports" className="btn btn-primary">{t('navMyReports')}</Link>
            <button type="button" onClick={restart} className="btn btn-outline">{t('reportAnother')}</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-bold text-ink">{t('newReportTitle')}</h1>
      <form onSubmit={submit} className="space-y-5">
        <Step number={1} title={t('stepLocation')} text={t('stepLocationText')}>
          <button type="button" onClick={detect} disabled={gps.busy} className="btn btn-primary">
            <LocateFixed className="size-4" aria-hidden="true" /> {gps.busy ? t('detecting') : t('detectGps')}
          </button>
          {gps.message && <p role="status" className="mt-2 text-sm text-neutral-600">{gps.message}</p>}
          <div className="mt-4 overflow-hidden rounded-lg border border-neutral-200">
            <LocationPicker position={values.position} onPick={(position) => set({ position })} />
          </div>
          {failure.fields.latitude && <p className="mt-1.5 text-sm text-red-700">{failure.fields.latitude}</p>}
          <div className="mt-4">
            <Field label={t('address')} hint={t('optional')} error={failure.fields.address}>
              {(props) => (
                <input
                  {...props}
                  dir="auto"
                  maxLength={255}
                  className="field"
                  placeholder={t('addressPlaceholder')}
                  value={values.address}
                  onChange={(event) => {
                    setAddressEdited(event.target.value !== '')
                    set({ address: event.target.value })
                  }}
                />
              )}
            </Field>
          </div>
        </Step>

        <Step number={2} title={t('stepCategory')}>
          {servicesRequest.error && <ErrorNotice error={servicesRequest.error} onRetry={servicesRequest.reload} />}
          {!servicesRequest.data && !servicesRequest.error && <Spinner />}
          <div role="radiogroup" aria-label={t('stepCategory')} className="grid gap-3 sm:grid-cols-2">
            {servicesRequest.data?.data.map((service) => (
              <label key={service.id} className={`flex items-center gap-3 rounded-lg border-2 p-4 font-semibold has-focus-visible:outline-2 has-focus-visible:outline-brand ${serviceId === service.id ? 'border-brand bg-neutral-100 text-ink' : 'border-neutral-200 hover:border-neutral-300'}`}>
                <input type="radio" name="service" className="sr-only" checked={serviceId === service.id} onChange={() => set({ service_id: service.id })} />
                <ServiceIcon service={service} className="size-7 shrink-0" /> {name(service)}
              </label>
            ))}
          </div>
          {failure.fields.service_id && <p className="mt-1.5 text-sm text-red-700">{failure.fields.service_id}</p>}
        </Step>

        <Step number={3} title={t('stepDetails')}>
          <div className="space-y-4">
            <PhotoInput file={values.image} onChange={(image) => set({ image })} error={failure.fields.image} />
            <Field label={t('title')} error={failure.fields.title}>
              {(props) => <input {...props} dir="auto" required maxLength={150} className="field" placeholder={t('titlePlaceholder')} value={values.title} onChange={(event) => set({ title: event.target.value })} />}
            </Field>
            <Field label={t('description')} error={failure.fields.description}>
              {(props) => <textarea {...props} dir="auto" required rows={4} maxLength={2000} className="field" placeholder={t('descriptionPlaceholder')} value={values.description} onChange={(event) => set({ description: event.target.value })} />}
            </Field>
          </div>
        </Step>

        {failure.message && <ErrorNotice error={failure.message} />}
        <button type="submit" disabled={busy} className="btn btn-primary w-full py-3.5 text-base">{busy ? t('submitting') : t('submitReport')}</button>
      </form>

      {duplicate && (
        <DuplicateModal
          duplicate={duplicate}
          busy={busy}
          onConfirm={confirmExisting}
          onFollow={() => {
            setFollowId(duplicate.nearby_report.id)
            setDuplicate(null)
          }}
          onForce={() => send(true)}
          onClose={() => setDuplicate(null)}
        />
      )}
      {followId && <ReportDetailModal reportId={followId} onClose={() => setFollowId(null)} />}
    </div>
  )
}
