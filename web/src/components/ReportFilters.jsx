import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { useLocale } from '../context/contexts'
import { PRIORITY_KEYS, STATUS_KEYS } from '../lib/status'

/** `filters` maps directly to the query string of the API; empty values are left out. */
export default function ReportFilters({ filters, onChange, services = [], withPriority = false, withService = true }) {
  const { t, name } = useLocale()
  const [search, setSearch] = useState(filters.search ?? '')
  const set = (key, value) => onChange((current) => ({ ...current, [key]: value || undefined }))

  // Wait for a pause in typing before asking the server.
  useEffect(() => {
    const timer = setTimeout(() => onChange((current) => ((current.search ?? '') === search ? current : { ...current, search: search || undefined })), 350)
    return () => clearTimeout(timer)
  }, [search, onChange])

  return (
    <div className="flex flex-wrap gap-2">
      <div className="relative min-w-56 flex-1">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" aria-hidden="true" />
        <input type="search" value={search} maxLength={100} onChange={(event) => setSearch(event.target.value)} placeholder={t('search')} aria-label={t('search')} className="field ps-9" />
      </div>
      <select aria-label={t('status')} value={filters.status ?? ''} onChange={(event) => set('status', event.target.value)} className="field w-auto">
        <option value="">{t('allStatuses')}</option>
        {STATUS_KEYS.map((status) => (
          <option key={status} value={status}>{t(`status_${status}`)}</option>
        ))}
      </select>
      {withService && (
        <select aria-label={t('category')} value={filters.service_id ?? ''} onChange={(event) => set('service_id', event.target.value)} className="field w-auto max-w-full">
          <option value="">{t('allServices')}</option>
          {services.map((service) => (
            <option key={service.id} value={service.id}>{name(service)}</option>
          ))}
        </select>
      )}
      {withPriority && (
        <select aria-label={t('priority')} value={filters.priority ?? ''} onChange={(event) => set('priority', event.target.value)} className="field w-auto">
          <option value="">{t('allPriorities')}</option>
          {PRIORITY_KEYS.map((priority) => (
            <option key={priority} value={priority}>{t(`priority_${priority}`)}</option>
          ))}
        </select>
      )}
    </div>
  )
}
