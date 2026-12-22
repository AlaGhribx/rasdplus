import { useState } from 'react'
import { ExternalLink, ThumbsUp, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import api, { describeError } from '../api/client'
import { useAuth, useLocale, useToast } from '../context/contexts'
import useFetch from '../hooks/useFetch'
import StatusUpdateModal from './StatusUpdateModal'
import Timeline from './Timeline'
import { ErrorNotice, Modal, PriorityLabel, ReportPhoto, ServiceIcon, Spinner, StatusBadge } from './ui'

function Fact({ label, children }) {
  return (
    <div>
      <dt className="text-xs text-neutral-500">{label}</dt>
      <dd className="mt-0.5 text-sm font-semibold break-words text-neutral-800">{children}</dd>
    </div>
  )
}

function Photo({ url, label, service }) {
  return (
    <figure className="relative">
      <ReportPhoto link url={url} alt={label} service={service} className="aspect-[3/2] w-full rounded-lg" iconClassName="size-10" />
      <figcaption className="absolute start-2 top-2 rounded-md bg-ink/85 px-2 py-1 text-xs font-semibold text-white">{label}</figcaption>
    </figure>
  )
}

export default function ReportDetailModal({ reportId, onClose, onChanged }) {
  const { t, name, formatDate } = useLocale()
  const { user } = useAuth()
  const toast = useToast()
  const { data, error, reload, replace } = useFetch(`/reports/${reportId}`)
  const [busy, setBusy] = useState(false)
  const [managing, setManaging] = useState(false)
  const report = data?.data
  const isOpen = report && ['received', 'in_progress'].includes(report.status)
  const afterPhoto = report?.logs.findLast((log) => log.resolution_image_url)?.resolution_image_url

  const changed = (updated) => {
    replace(updated)
    onChanged?.()
  }

  const upvote = async () => {
    setBusy(true)
    try {
      changed((await api.post(`/reports/${reportId}/upvote`)).data)
    } catch (failure) {
      toast(describeError(failure, t).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Modal title={report ? <bdi>{report.title}</bdi> : t('loading')} onClose={onClose} size="max-w-4xl">
        {error && <ErrorNotice error={error} onRetry={reload} />}
        {!report && !error && <Spinner />}
        {report && (
          <div className="grid gap-6 md:grid-cols-[1.15fr_1fr]">
            <div className="space-y-5">
              <div className={afterPhoto ? 'grid gap-3 sm:grid-cols-2' : ''}>
                {report.image_url && <Photo url={report.image_url} label={afterPhoto ? t('beforePhoto') : t('photo')} service={report.service} />}
                {afterPhoto && <Photo url={afterPhoto} label={t('afterPhoto')} service={report.service} />}
              </div>
              <p dir="auto" className="text-sm leading-relaxed whitespace-pre-line">{report.description}</p>
              <dl className="grid grid-cols-2 gap-4 border-t border-neutral-200 pt-4">
                <Fact label={t('reference')}><bdi>{report.reference_code}</bdi></Fact>
                <Fact label={t('date')}>{formatDate(report.created_at)}</Fact>
                <Fact label={t('category')}>
                  <span className="inline-flex items-center gap-1.5"><ServiceIcon service={report.service} /> {name(report.service)}</span>
                </Fact>
                <Fact label={t('priority')}><PriorityLabel priority={report.priority} /></Fact>
                <Fact label={t('address')}>
                  <bdi className="block">{report.address}</bdi>
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${report.latitude}&mlon=${report.longitude}#map=18/${report.latitude}/${report.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-xs text-brand hover:underline"
                  >
                    {t('openInMaps')} <ExternalLink className="size-3" aria-hidden="true" />
                  </a>
                </Fact>
                <Fact label={t('reportedBy')}>
                  <bdi className="block">{report.user?.name ?? '—'}</bdi>
                  {report.user?.phone && <a href={`tel:${report.user.phone}`} dir="ltr" className="block text-xs text-brand">{report.user.phone}</a>}
                  {report.user?.email && <a href={`mailto:${report.user.email}`} className="block text-xs text-brand">{report.user.email}</a>}
                </Fact>
                {report.can_manage && <Fact label={t('responsibleAgent')}><bdi>{report.assigned_agent?.name ?? t('unassigned')}</bdi></Fact>}
                {report.duplicate_of && <Fact label={t('duplicateOf')}><bdi>{report.duplicate_of.reference_code}</bdi></Fact>}
              </dl>
            </div>

            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge status={report.status} />
                <span className="inline-flex items-center gap-1.5 text-sm text-neutral-600">
                  <ThumbsUp className="size-4" aria-hidden="true" /> {t('confirmations', { n: report.upvotes_count })}
                </span>
                {report.duplicates_count > 0 && (
                  <span className="inline-flex items-center gap-1.5 text-sm text-neutral-600">
                    <Users className="size-4" aria-hidden="true" /> {t('duplicatesCount', { n: report.duplicates_count })}
                  </span>
                )}
              </div>

              {report.can_manage && (
                <button type="button" onClick={() => setManaging(true)} className="btn btn-primary w-full">{t('manage')}</button>
              )}
              {isOpen && !user && <Link to="/login" onClick={onClose} className="btn btn-outline w-full">{t('loginToUpvote')}</Link>}
              {isOpen && user?.role === 'citizen' && !report.is_mine && (
                <button type="button" onClick={upvote} disabled={busy || report.has_upvoted} className="btn btn-primary w-full">
                  <ThumbsUp className="size-4" aria-hidden="true" /> {report.has_upvoted ? t('upvoted') : t('upvote')}
                </button>
              )}

              <section>
                <h3 className="mb-3 font-bold text-ink">{t('timeline')}</h3>
                <Timeline logs={report.logs} service={report.service} shownPhoto={afterPhoto} />
              </section>
            </div>
          </div>
        )}
      </Modal>
      {managing && (
        <StatusUpdateModal
          report={report}
          onClose={() => setManaging(false)}
          onSaved={(updated) => {
            setManaging(false)
            toast(t('saved'))
            changed(updated)
          }}
        />
      )}
    </>
  )
}
