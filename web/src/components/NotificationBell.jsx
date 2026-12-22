import { useEffect, useRef, useState } from 'react'
import { Bell } from 'lucide-react'
import api from '../api/client'
import { useLocale } from '../context/contexts'
import useFetch from '../hooks/useFetch'
import ReportDetailModal from './ReportDetailModal'

const canAlert = 'Notification' in window

export default function NotificationBell() {
  const { t, formatDate } = useLocale()
  const { data, reload } = useFetch('/notifications', undefined, { pollMs: 20000 })
  const [open, setOpen] = useState(false)
  const [reportId, setReportId] = useState(null)
  const [permission, setPermission] = useState(canAlert ? Notification.permission : 'denied')
  const panel = useRef(null)
  const known = useRef(null)
  const items = data?.data
  const unread = data?.unread_count ?? 0

  const describe = (item) => (item.kind === 'new_report' ? t('notifNew') : t('notifStatus', { status: t(`status_${item.status}`) }))

  // Browser alert for what arrived since the previous refresh, never for the backlog.
  useEffect(() => {
    if (!items) return
    if (known.current && permission === 'granted') {
      items
        .filter((item) => !item.read_at && !known.current.has(item.id))
        .forEach((item) => new Notification(`Rasd+ ${item.reference_code}`, { body: `${describe(item)}\n${item.title}`, icon: '/assets/brand/D-black-red/favicon/pwa-192.png', tag: item.id }))
    }
    known.current = new Set(items.map((item) => item.id))
  })

  useEffect(() => {
    if (!open) return undefined
    const close = (event) => {
      if (event.key === 'Escape' || (event.type === 'mousedown' && !panel.current?.contains(event.target))) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  const openItem = async (item) => {
    setOpen(false)
    setReportId(item.report_id)
    if (!item.read_at) {
      await api.post(`/notifications/${item.id}/read`).catch(() => {})
      reload()
    }
  }

  const markAll = async () => {
    await api.post('/notifications/read-all').catch(() => {})
    reload()
  }

  return (
    <div ref={panel} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-label={`${t('notifications')} (${unread})`}
        onClick={() => setOpen(!open)}
        className="relative rounded-lg p-2 text-neutral-200 hover:bg-white/10 hover:text-white"
      >
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute -end-0.5 -top-0.5 min-w-5 rounded-full bg-brand px-1 text-center text-xs font-bold text-white">{unread > 99 ? '99+' : unread}</span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-16 z-50 overflow-hidden rounded-xl border border-neutral-200 bg-white text-neutral-800 shadow-xl sm:absolute sm:inset-x-auto sm:end-0 sm:top-12 sm:w-96">
          <div className="flex items-center justify-between gap-3 border-b border-neutral-200 px-4 py-3">
            <h2 className="font-bold text-ink">{t('notifications')}</h2>
            {unread > 0 && (
              <button type="button" onClick={markAll} className="text-xs font-semibold text-brand hover:underline">
                {t('markAllRead')}
              </button>
            )}
          </div>
          <ul className="max-h-96 divide-y divide-neutral-100 overflow-y-auto">
            {items?.length === 0 && <li className="p-6 text-center text-sm text-neutral-500">{t('notificationsEmpty')}</li>}
            {items?.map((item) => (
              <li key={item.id}>
                <button type="button" onClick={() => openItem(item)} className={`block w-full px-4 py-3 text-start hover:bg-neutral-50 ${item.read_at ? '' : 'bg-neutral-100'}`}>
                  <span className="block text-sm font-semibold text-ink">{describe(item)}</span>
                  <bdi className="block truncate text-sm">{item.title}</bdi>
                  <span className="mt-0.5 block text-xs text-neutral-500">
                    <bdi>{item.reference_code}</bdi> · {formatDate(item.created_at, { dateStyle: 'medium', timeStyle: 'short' })}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {permission === 'default' && (
            <button type="button" onClick={async () => setPermission(await Notification.requestPermission())} className="w-full border-t border-neutral-200 px-4 py-3 text-sm font-semibold text-brand hover:bg-neutral-50">
              {t('enableAlerts')}
            </button>
          )}
        </div>
      )}

      {reportId && <ReportDetailModal reportId={reportId} onClose={() => setReportId(null)} />}
    </div>
  )
}
