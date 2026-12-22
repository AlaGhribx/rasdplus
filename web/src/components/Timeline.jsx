import { useLocale } from '../context/contexts'
import { STATUSES } from '../lib/status'
import { ReportPhoto } from './ui'

/** `shownPhoto` is already displayed next to the timeline, so it is not repeated here. */
export default function Timeline({ logs, service, shownPhoto }) {
  const { t, formatDate } = useLocale()
  return (
    <ol>
      {logs.map((log, index) => {
        const { color, Icon } = STATUSES[log.new_status]
        const fromMunicipality = log.author && log.author.role !== 'citizen'
        return (
          <li key={log.id} className="relative flex gap-3 pb-5 last:pb-0">
            {index < logs.length - 1 && <span className="absolute start-[15px] top-8 bottom-0 w-0.5 bg-neutral-200" aria-hidden="true" />}
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full border-2 bg-white" style={{ borderColor: color }}>
              <Icon className="size-4 text-ink" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 pt-1">
              <p className="text-sm font-bold text-ink">{t(`status_${log.new_status}`)}</p>
              <p className="text-xs text-neutral-500">
                {formatDate(log.created_at, { dateStyle: 'medium', timeStyle: 'short' })}
                {log.author && (
                  <>
                    {' · '}
                    <bdi>{log.author.name}</bdi> ({fromMunicipality ? t('municipality') : t('citizen')})
                  </>
                )}
              </p>
              {log.comment && <p dir="auto" className="mt-2 rounded-lg bg-neutral-100 px-3 py-2 text-sm whitespace-pre-line">{log.comment}</p>}
              {log.resolution_image_url && log.resolution_image_url !== shownPhoto && (
                <div className="mt-2 w-fit">
                  <ReportPhoto link url={log.resolution_image_url} alt={t('afterPhoto')} service={service} className="h-32 min-w-32 rounded-lg" iconClassName="size-8" />
                </div>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
