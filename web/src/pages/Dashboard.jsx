import { useSearchParams } from 'react-router-dom'
import { useAuth, useLocale } from '../context/contexts'
import AdminTab from './dashboard/AdminTab'
import AnalyticsTab from './dashboard/AnalyticsTab'
import CommandTab from './dashboard/CommandTab'

export default function Dashboard() {
  const { t, name } = useLocale()
  const { user, isAdmin } = useAuth()
  const [params, setParams] = useSearchParams()
  const tabs = [
    { key: 'command', label: t('tabCommand'), Component: CommandTab },
    { key: 'analytics', label: t('tabAnalytics'), Component: AnalyticsTab },
    ...(isAdmin ? [{ key: 'admin', label: t('tabAdmin'), Component: AdminTab }] : []),
  ]
  const { key: current, Component } = tabs.find(({ key }) => key === params.get('tab')) ?? tabs[0]

  return (
    <div className="mx-auto max-w-[100rem] px-4 py-6 sm:px-6">
      <h1 className="text-2xl font-bold text-ink">{t('navDashboard')}</h1>
      <p className="mt-1 text-sm text-neutral-600">{isAdmin ? t('scopeAll') : name(user.service)}</p>
      <div role="tablist" className="mt-4 mb-5 flex gap-1 overflow-x-auto border-b border-neutral-200 print:hidden">
        {tabs.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={key === current}
            onClick={() => setParams({ tab: key })}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold whitespace-nowrap ${key === current ? 'border-brand text-brand' : 'border-transparent text-neutral-600 hover:text-ink'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <Component />
    </div>
  )
}
