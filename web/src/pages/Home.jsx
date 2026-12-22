import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronRight, CircleCheckBig, Hammer, MapPinPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import CityScene from '../components/CityScene'
import LocationSearch from '../components/LocationSearch'
import ReportDetailModal from '../components/ReportDetailModal'
import ReportFilters from '../components/ReportFilters'
import ReportMap, { StatusLegend } from '../components/ReportMap'
import Reveal from '../components/Reveal'
import { ErrorNotice, ReportPhoto, ServiceIcon, Spinner, StatusBadge } from '../components/ui'
import { useLocale } from '../context/contexts'
import useFetch from '../hooks/useFetch'
import useInView from '../hooks/useInView'
import { prefersReducedMotion } from '../lib/motion'
import { reportLink } from '../lib/reportLink'
import { STATUSES } from '../lib/status'

function Hero() {
  const { t } = useLocale()
  return (
    <section className="overflow-hidden bg-ink text-white">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 pt-10 pb-10 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:gap-12 lg:pt-12">
        <div>
          <h1 className="rise max-w-2xl text-3xl leading-snug font-bold sm:text-4xl sm:leading-snug xl:text-5xl xl:leading-tight">{t('heroTitle')}</h1>
          <p className="rise mt-4 mb-7 max-w-xl text-lg text-neutral-300" style={{ animationDelay: '80ms' }}>{t('heroText')}</p>
          <div className="rise" style={{ animationDelay: '160ms' }}><LocationSearch /></div>
        </div>
        <CityScene className="rise mx-auto max-w-xl lg:max-w-none" />
      </div>
    </section>
  )
}

function Categories({ request }) {
  const { t, name } = useLocale()
  return (
    <section className="pt-12">
      <h2 className="text-2xl font-bold text-ink">{t('stepCategory')}</h2>
      <p className="mt-1 mb-5 text-neutral-600">{t('categoriesText')}</p>
      {request.error && !request.data && <ErrorNotice error={request.error} onRetry={request.reload} />}
      {!request.data && !request.error && <Spinner />}
      <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        {request.data?.data.map((service, index) => (
          <Reveal as="li" key={service.id} delay={(index % 4) * 70}>
            <Link to={reportLink({ service: service.id })} className="card card-hover group flex h-full items-center gap-3 p-4 font-semibold text-ink sm:p-5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-neutral-100"><ServiceIcon service={service} className="size-6" /></span>
              <span className="min-w-0 flex-1">{name(service)}</span>
              <ChevronRight className="size-4 shrink-0 text-neutral-500 rtl:-scale-x-100" aria-hidden="true" />
            </Link>
          </Reveal>
        ))}
      </ul>
    </section>
  )
}

/** Counts up to the value the first time it is on screen; later refreshes show the new value directly. */
function CountUp({ value }) {
  const { formatNumber } = useLocale()
  const [ref, phase] = useInView()
  const [progress, setProgress] = useState(1)
  const done = useRef(false)
  const ready = value !== undefined && phase === 'seen'

  useEffect(() => {
    if (!ready || done.current || prefersReducedMotion()) return undefined
    let frame
    let start
    const step = (now) => {
      start ??= now
      const elapsed = Math.min((now - start) / 900, 1)
      done.current = elapsed === 1
      setProgress(1 - (1 - elapsed) ** 3)
      if (elapsed < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [ready])

  return (
    <dd ref={ref} className="text-3xl font-bold text-ink tabular-nums">
      <span aria-hidden="true">{value === undefined ? '–' : formatNumber(Math.round(value * progress))}</span>
      <span className="sr-only">{value === undefined ? '–' : formatNumber(value)}</span>
    </dd>
  )
}

function Counters() {
  const { t } = useLocale()
  const { data } = useFetch('/stats', undefined, { pollMs: 30000 })
  const stats = data?.data
  const counters = [
    { label: t('kpiTotal'), value: stats?.total, color: 'var(--color-ink)' },
    ...['received', 'in_progress', 'resolved'].map((status) => ({ label: t(`status_${status}`), value: stats?.by_status[status], color: STATUSES[status].color })),
  ]
  return (
    <dl className="grid grid-cols-2 gap-3 pt-10 sm:gap-4 lg:grid-cols-4">
      {counters.map(({ label, value, color }, index) => (
        <Reveal key={color} delay={index * 70} className="card flex flex-col-reverse justify-end gap-1 p-4 shadow-sm sm:p-5">
          <dt className="flex items-center gap-2 text-sm text-neutral-600">
            <span className="size-2.5 rounded-full" style={{ background: color }} /> {label}
          </dt>
          <CountUp value={value} />
        </Reveal>
      ))}
    </dl>
  )
}

const HOW_STEPS = [
  { key: 'howReport', status: 'received', Icon: MapPinPlus },
  { key: 'howHandle', status: 'in_progress', Icon: Hammer },
  { key: 'howResolved', status: 'resolved', Icon: CircleCheckBig },
]

function HowItWorks() {
  const { t } = useLocale()
  const [ref, phase] = useInView()
  return (
    <section className="pt-16">
      <h2 className="text-2xl font-bold text-ink">{t('howTitle')}</h2>
      <ol ref={ref} data-phase={phase} className="how-steps mt-6 grid md:grid-cols-3 md:gap-6">
        {HOW_STEPS.map(({ key, status, Icon }, index) => (
          <li key={key} className="relative flex gap-4 pb-8 last:pb-0 md:block md:pb-0">
            {index < HOW_STEPS.length - 1 && (
              <span className="how-line absolute start-[23px] top-14 bottom-2 w-0.5 bg-brand md:start-16 md:end-[-0.5rem] md:top-[23px] md:bottom-auto md:h-0.5 md:w-auto" style={{ transitionDelay: `${200 + index * 500}ms` }} aria-hidden="true" />
            )}
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-ink text-white"><Icon className="size-5" aria-hidden="true" /></span>
            <div className="md:mt-4 md:pe-6">
              <h3 className="text-lg font-bold text-ink">{t(key)}</h3>
              <p className="mt-1 mb-3 text-neutral-600">{t(`${key}Text`)}</p>
              <StatusBadge status={status} />
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

function ReportList({ ref, reports, activeId, onOpen, onHighlight }) {
  const { t, name, formatDate } = useLocale()
  return (
    <ul ref={ref} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
      {reports.length === 0 && <li className="p-6 text-center text-sm text-neutral-500">{t('noResults')}</li>}
      {reports.map((report) => (
        // The same height for all, so the position of an item is known before it is drawn.
        <li key={report.id} data-report={report.id} className="h-28 border-b border-neutral-100 [contain-intrinsic-size:auto_7rem] [content-visibility:auto]">
          <button
            type="button"
            aria-current={report.id === activeId || undefined}
            onClick={() => onOpen(report)}
            onMouseEnter={() => onHighlight(report.id)}
            onMouseLeave={() => onHighlight(null)}
            onFocus={() => onHighlight(report.id)}
            onBlur={() => onHighlight(null)}
            className="flex size-full items-center gap-3 border-s-4 border-transparent px-3 text-start transition-colors hover:bg-neutral-50 focus-visible:-outline-offset-2 aria-current:border-brand aria-current:bg-neutral-100"
          >
            {report.image_url && <ReportPhoto url={report.image_url} service={report.service} loading="lazy" decoding="async" width="64" height="64" className="size-16 shrink-0 rounded-lg" />}
            <span className="min-w-0 flex-1">
              <bdi className="block truncate text-sm font-semibold text-ink">{report.title}</bdi>
              <span className="mt-1 mb-2 flex items-center gap-1.5 text-xs text-neutral-600">
                <ServiceIcon service={report.service} className="size-3.5" /> <span className="truncate">{name(report.service)} · {formatDate(report.created_at)}</span>
              </span>
              <StatusBadge status={report.status} />
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function LiveMap({ services }) {
  const { t } = useLocale()
  const [filters, setFilters] = useState({})
  const [activeId, setActiveId] = useState(null)
  const [highlightedId, setHighlightedId] = useState(null)
  const [openId, setOpenId] = useState(null)
  const list = useRef(null)
  const { data, error, loading, reload } = useFetch('/reports', { ...filters, per_page: 500 }, { pollMs: 30000 })
  const reports = data?.data ?? []

  const open = useCallback((report) => {
    setActiveId(report.id)
    setOpenId(report.id)
  }, [])

  const openFromMap = useCallback((report) => {
    open(report)
    // scrollIntoView would also move the page.
    const item = list.current?.querySelector(`[data-report="${report.id}"]`)
    if (item) list.current.scrollTo({ top: item.offsetTop - (list.current.clientHeight - item.offsetHeight) / 2, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }, [open])

  return (
    <section id="map" className="scroll-mt-16 pt-16">
      <h2 className="text-2xl font-bold text-ink">{t('liveMap')}</h2>
      <p className="mt-1 mb-5 text-neutral-600">{t('liveMapText')}</p>
      <ReportFilters filters={filters} onChange={setFilters} services={services} />
      {error && <div className="mt-4"><ErrorNotice error={error} onRetry={reload} /></div>}
      <div className="mt-4 grid gap-4 lg:grid-cols-[24rem_minmax(0,1fr)]">
        <div className="card order-last flex h-[30rem] flex-col overflow-hidden lg:order-none lg:h-[37rem]">
          <div className="flex items-baseline justify-between gap-2 border-b border-neutral-200 px-4 py-3">
            <h3 className="font-bold text-ink">{t('latestReports')}</h3>
            <span className="text-xs text-neutral-600">{t('resultsCount', { n: data?.meta.total ?? 0 })}</span>
          </div>
          <div className={`flex min-h-0 flex-1 flex-col transition-opacity ${loading && data ? 'opacity-60' : ''}`}>
            {data ? <ReportList ref={list} reports={reports} activeId={activeId} onOpen={open} onHighlight={setHighlightedId} /> : !error && <Spinner />}
          </div>
        </div>
        <div className="card flex flex-col overflow-hidden lg:h-[37rem]">
          <ReportMap reports={reports} selectedId={activeId} highlightedId={highlightedId} onSelect={openFromMap} dropIn className="h-[26rem] lg:h-full" wrapperClassName="min-h-0 flex-1" />
          <div className="border-t border-neutral-200 px-4 py-3"><StatusLegend /></div>
        </div>
      </div>
      {openId && <ReportDetailModal key={openId} reportId={openId} onClose={() => setOpenId(null)} onChanged={reload} />}
    </section>
  )
}

function ClosingBand() {
  const { t } = useLocale()
  return (
    <section className="border-b border-white/10 bg-ink text-white">
      <Reveal className="mx-auto flex max-w-7xl flex-col items-start gap-6 px-4 py-14 sm:px-6 md:flex-row md:items-center md:justify-between">
        <h2 className="text-2xl font-bold sm:text-3xl">{t('bandTitle')}</h2>
        <Link to={reportLink()} className="btn btn-primary shrink-0 px-6 py-3 text-base">
          <MapPinPlus className="size-5" aria-hidden="true" /> {t('heroCta')}
        </Link>
      </Reveal>
    </section>
  )
}

export default function Home() {
  const services = useFetch('/services')
  return (
    <>
      <Hero />
      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <Categories request={services} />
        <Counters />
        <HowItWorks />
        <LiveMap services={services.data?.data} />
      </div>
      <ClosingBand />
    </>
  )
}
