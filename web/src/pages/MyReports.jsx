import { useState } from 'react'
import { MapPinPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import ReportDetailModal from '../components/ReportDetailModal'
import { ErrorNotice, ServiceIcon, Spinner, StatusBadge } from '../components/ui'
import { useLocale } from '../context/contexts'
import useFetch from '../hooks/useFetch'
import { STATUS_KEYS } from '../lib/status'

export default function MyReports() {
  const { t, name, formatDate } = useLocale()
  const [status, setStatus] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const { data, error, reload } = useFetch('/my-reports', { per_page: 500 }, { pollMs: 15000 })
  const all = data?.data ?? []
  const reports = status ? all.filter((report) => report.status === status) : all

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">{t('navMyReports')}</h1>
          <p className="mt-1 text-sm text-neutral-600">{t('myReportsText')}</p>
        </div>
        <Link to="/report/new" className="btn btn-primary"><MapPinPlus className="size-4" aria-hidden="true" /> {t('navNewReport')}</Link>
      </div>

      {error && <ErrorNotice error={error} onRetry={reload} />}
      {!data && !error && <Spinner />}

      {data && all.length === 0 && <p className="card p-10 text-center text-neutral-600">{t('myReportsEmpty')}</p>}

      {all.length > 0 && (
        <>
          <div className="mb-4 flex flex-wrap gap-2">
            {[null, ...STATUS_KEYS].map((key) => {
              const count = key ? all.filter((report) => report.status === key).length : all.length
              return (
                <button key={key ?? 'all'} type="button" aria-pressed={status === key} onClick={() => setStatus(key)} className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold ${status === key ? 'border-ink bg-ink text-white' : 'border-neutral-300 bg-white hover:bg-neutral-100'}`}>
                  {key ? t(`status_${key}`) : t('allStatuses')} ({count})
                </button>
              )
            })}
          </div>
          {reports.length === 0 && <p className="card p-10 text-center text-neutral-600">{t('noResults')}</p>}
          <ul className="space-y-3">
            {reports.map((report) => (
              <li key={report.id}>
                <button type="button" onClick={() => setSelectedId(report.id)} className="card card-hover flex w-full items-center gap-4 p-3 text-start hover:border-brand">
                  {report.image_url && <img src={report.image_url} alt="" loading="lazy" className="size-20 shrink-0 rounded-lg object-cover sm:h-20 sm:w-28" />}
                  <span className="min-w-0 flex-1">
                    <bdi className="block truncate font-semibold text-ink">{report.title}</bdi>
                    <span className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-neutral-500">
                      <bdi>{report.reference_code}</bdi>
                      <span className="inline-flex items-center gap-1"><ServiceIcon service={report.service} className="size-3.5" /> {name(report.service)}</span>
                    </span>
                    <span className="mt-1 block text-xs text-neutral-500">{t('lastUpdate')}: {formatDate(report.updated_at, { dateStyle: 'medium', timeStyle: 'short' })}</span>
                    <span className="mt-2 block sm:hidden"><StatusBadge status={report.status} /></span>
                  </span>
                  <span className="hidden sm:block"><StatusBadge status={report.status} /></span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {selectedId && <ReportDetailModal reportId={selectedId} onClose={() => setSelectedId(null)} onChanged={reload} />}
    </div>
  )
}
