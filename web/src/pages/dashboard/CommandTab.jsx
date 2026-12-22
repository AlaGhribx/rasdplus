import { useEffect, useRef, useState } from 'react'
import { Download, Link2, ThumbsUp } from 'lucide-react'
import { describeError, downloadCsv } from '../../api/client'
import ReportDetailModal from '../../components/ReportDetailModal'
import ReportFilters from '../../components/ReportFilters'
import ReportMap, { StatusLegend } from '../../components/ReportMap'
import StatusUpdateModal from '../../components/StatusUpdateModal'
import { ErrorNotice, PriorityLabel, ServiceIcon, StatusBadge } from '../../components/ui'
import { useAuth, useLocale, useToast } from '../../context/contexts'
import useFetch from '../../hooks/useFetch'

const PAGE_SIZE = 500

/** Map and table show the same filtered list and share one selection. */
export default function CommandTab() {
  const { t, name, formatDate } = useLocale()
  const { isAdmin } = useAuth()
  const toast = useToast()
  const [filters, setFilters] = useState({})
  const [selectedId, setSelectedId] = useState(null)
  const [openId, setOpenId] = useState(null)
  const [updating, setUpdating] = useState(null)
  const rows = useRef(new Map())
  const services = useFetch(isAdmin ? '/services' : null).data?.data
  const { data, error, loading, reload } = useFetch('/dashboard/reports', { ...filters, per_page: PAGE_SIZE }, { pollMs: 30000 })
  const reports = data?.data ?? []
  const total = data?.meta.total ?? 0

  useEffect(() => {
    rows.current.get(selectedId)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [selectedId])

  /** Buttons also select their row, once, instead of letting the click reach it. */
  const act = (event, report, open) => {
    event.stopPropagation()
    setSelectedId(report.id)
    open()
  }

  const exportCsv = () => downloadCsv('/dashboard/reports/export', filters).catch((failure) => toast(describeError(failure, t).message, 'error'))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start gap-2">
        <div className="min-w-0 flex-1">
          <ReportFilters filters={filters} onChange={setFilters} services={services} withPriority withService={isAdmin} />
        </div>
        <button type="button" onClick={exportCsv} className="btn btn-outline"><Download className="size-4" aria-hidden="true" /> {t('exportCsv')}</button>
      </div>
      {error && <ErrorNotice error={error} onRetry={reload} />}
      {total > reports.length && <p className="text-sm text-neutral-600">{t('truncated', { shown: reports.length, total })}</p>}

      <div className="grid gap-4 xl:grid-cols-[1fr_1.7fr]">
        <div className="card self-start overflow-hidden">
          <ReportMap reports={reports} selectedId={selectedId} onSelect={(report) => setSelectedId(report.id)} className="h-80 xl:h-[calc(100dvh-20rem)] xl:min-h-96" />
          <div className="border-t border-neutral-200 px-4 py-3"><StatusLegend /></div>
        </div>

        <div className={`card overflow-auto xl:max-h-[calc(100dvh-17rem)] xl:min-h-96 ${loading ? 'opacity-60' : ''}`}>
          <table className="w-full min-w-[52rem] text-sm">
            <thead className="sticky top-0 z-10 bg-neutral-100 text-xs text-neutral-600">
              <tr>
                {['reference', 'title', 'status', 'category', 'priority', 'actions'].map((column) => (
                  <th key={column} scope="col" className={`px-3 py-2.5 text-start font-semibold ${column === 'actions' ? 'end-0 bg-neutral-100 sm:sticky' : ''}`}>{t(column)}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {data && reports.length === 0 && (
                <tr><td colSpan={6} className="p-10 text-center text-neutral-500">{t('noResults')}</td></tr>
              )}
              {reports.map((report) => (
                <tr
                  key={report.id}
                  ref={(element) => {
                    if (element) rows.current.set(report.id, element)
                    else rows.current.delete(report.id)
                  }}
                  onClick={() => setSelectedId(report.id)}
                  aria-selected={selectedId === report.id}
                  className={`group cursor-pointer scroll-mt-10 ${selectedId === report.id ? 'bg-neutral-100' : 'hover:bg-neutral-50'}`}
                >
                  <td className="px-3 py-3 whitespace-nowrap">
                    <bdi className="block font-semibold text-ink">{report.reference_code}</bdi>
                    <span className="text-xs text-neutral-500">{formatDate(report.created_at)}</span>
                  </td>
                  <td className="max-w-64 px-3 py-3">
                    <bdi className="line-clamp-2">{report.title}</bdi>
                    <span className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-neutral-500">
                      {report.upvotes_count > 0 && <span className="inline-flex items-center gap-1"><ThumbsUp className="size-3" aria-hidden="true" /> {t('confirmations', { n: report.upvotes_count })}</span>}
                      {report.duplicate_of && <span className="inline-flex items-center gap-1 whitespace-nowrap"><Link2 className="size-3" aria-hidden="true" /> {t('duplicateOf')} <bdi>{report.duplicate_of.reference_code}</bdi></span>}
                      {report.duplicates_count > 0 && <span>{t('duplicatesCount', { n: report.duplicates_count })}</span>}
                    </span>
                  </td>
                  <td className="px-3 py-3"><StatusBadge status={report.status} /></td>
                  <td className="px-3 py-3"><span className="inline-flex items-center gap-1.5"><ServiceIcon service={report.service} /> {name(report.service)}</span></td>
                  <td className="px-3 py-3"><PriorityLabel priority={report.priority} /></td>
                  {/* Stays visible when the table scrolls sideways. */}
                  <td className={`end-0 px-3 py-3 sm:sticky ${selectedId === report.id ? 'bg-neutral-100' : 'bg-white group-hover:bg-neutral-50'}`}>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={(event) => act(event, report, () => setOpenId(report.id))} className="btn btn-outline px-2.5 py-1.5 text-xs whitespace-nowrap">
                        {t('view')}
                      </button>
                      <button type="button" onClick={(event) => act(event, report, () => setUpdating(report))} className="btn btn-primary px-2.5 py-1.5 text-xs whitespace-nowrap">
                        {t('updateStatus')}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {openId && <ReportDetailModal reportId={openId} onClose={() => setOpenId(null)} onChanged={reload} />}
      {updating && (
        <StatusUpdateModal
          report={updating}
          onClose={() => setUpdating(null)}
          onSaved={() => {
            setUpdating(null)
            toast(t('saved'))
            reload()
          }}
        />
      )}
    </div>
  )
}
