import { useState } from 'react'
import { MapPinPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import Logo from '../components/Logo'
import ReportDetailModal from '../components/ReportDetailModal'
import ReportFilters from '../components/ReportFilters'
import ReportMap, { StatusLegend } from '../components/ReportMap'
import { ErrorNotice, ServiceIcon, StatusBadge } from '../components/ui'
import { useLocale } from '../context/contexts'
import useFetch from '../hooks/useFetch'
import { STATUSES } from '../lib/status'

function Hero() {
  const { t } = useLocale()
  return (
    <section className="overflow-hidden bg-ink text-white">
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 pt-14 pb-24 sm:px-6 md:grid-cols-[1.4fr_1fr]">
        <div>
          <h1 className="max-w-2xl text-3xl leading-snug font-bold sm:text-4xl sm:leading-snug lg:text-5xl lg:leading-tight">{t('heroTitle')}</h1>
          <p className="mt-5 max-w-xl text-lg text-neutral-300">{t('heroText')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/report/new" className="btn btn-primary px-6 py-3 text-base">
              <MapPinPlus className="size-5" aria-hidden="true" /> {t('heroCta')}
            </Link>
            <a href="#map" className="btn border border-white/25 px-6 py-3 text-base text-white hover:bg-white/10">{t('heroSecondary')}</a>
          </div>
        </div>
        <div className="relative mx-auto hidden size-80 items-center justify-center md:flex" aria-hidden="true">
          {[0, 1.2, 2.4].map((delay) => (
            <span key={delay} className="radar-ring absolute inset-0 rounded-full border-2 border-brand-bright" style={{ animationDelay: `${delay}s` }} />
          ))}
          <Logo onDark className="relative h-20" />
        </div>
      </div>
    </section>
  )
}

function Counters() {
  const { t, formatNumber } = useLocale()
  const { data } = useFetch('/stats', undefined, { pollMs: 30000 })
  const stats = data?.data
  const counters = [
    { label: t('kpiTotal'), value: stats?.total, color: '#111111' },
    ...['received', 'in_progress', 'resolved'].map((status) => ({ label: t(`status_${status}`), value: stats?.by_status[status], color: STATUSES[status].color })),
  ]
  return (
    <dl className="card relative -mt-12 grid grid-cols-2 shadow-sm lg:grid-cols-4">
      {counters.map(({ label, value, color }) => (
        <div key={label} className="flex flex-col-reverse gap-1 p-5">
          <dt className="flex items-center gap-2 text-sm text-neutral-600">
            <span className="size-2.5 rounded-full" style={{ background: color }} /> {label}
          </dt>
          <dd className="text-3xl font-bold text-ink">{value === undefined ? '–' : formatNumber(value)}</dd>
        </div>
      ))}
    </dl>
  )
}

export default function Home() {
  const { t, name, formatDate } = useLocale()
  const [filters, setFilters] = useState({})
  const [selectedId, setSelectedId] = useState(null)
  const services = useFetch('/services').data?.data
  const { data, error, loading, reload } = useFetch('/reports', { ...filters, per_page: 500 }, { pollMs: 30000 })
  const reports = data?.data ?? []

  return (
    <>
      <Hero />
      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <Counters />
        <section id="map" className="scroll-mt-20 pt-12">
          <h2 className="text-2xl font-bold text-ink">{t('liveMap')}</h2>
          <p className="mt-1 mb-5 text-neutral-600">{t('liveMapText')}</p>
          <ReportFilters filters={filters} onChange={setFilters} services={services} />
          {error && <div className="mt-4"><ErrorNotice error={error} onRetry={reload} /></div>}
          <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_22rem]">
            <div className="card overflow-hidden">
              <ReportMap reports={reports} selectedId={selectedId} onSelect={(report) => setSelectedId(report.id)} className="h-[26rem] lg:h-[34rem]" />
              <div className="border-t border-neutral-200 px-4 py-3"><StatusLegend /></div>
            </div>
            <div className="card flex max-h-[30rem] flex-col lg:max-h-[37rem]">
              <div className="flex items-baseline justify-between gap-2 border-b border-neutral-200 px-4 py-3">
                <h3 className="font-bold text-ink">{t('latestReports')}</h3>
                <span className="text-xs text-neutral-500">{t('resultsCount', { n: data?.meta.total ?? 0 })}</span>
              </div>
              <ul className={`flex-1 divide-y divide-neutral-100 overflow-y-auto ${loading ? 'opacity-60' : ''}`}>
                {data && reports.length === 0 && <li className="p-6 text-center text-sm text-neutral-500">{t('noResults')}</li>}
                {reports.slice(0, 50).map((report) => (
                  <li key={report.id}>
                    <button type="button" onClick={() => setSelectedId(report.id)} className="block w-full px-4 py-3 text-start hover:bg-neutral-50">
                      <bdi className="block text-sm font-semibold text-ink">{report.title}</bdi>
                      <span className="mt-1 mb-2 flex items-center gap-1.5 text-xs text-neutral-500">
                        <ServiceIcon service={report.service} className="size-3.5" /> {name(report.service)} · {formatDate(report.created_at)}
                      </span>
                      <StatusBadge status={report.status} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </div>
      {selectedId && <ReportDetailModal key={selectedId} reportId={selectedId} onClose={() => setSelectedId(null)} onChanged={reload} />}
    </>
  )
}
