import { Download, Printer } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { describeError, downloadCsv } from '../../api/client'
import { StatusLegend } from '../../components/ReportMap'
import { ErrorNotice, Spinner } from '../../components/ui'
import { useLocale, useToast } from '../../context/contexts'
import useFetch from '../../hooks/useFetch'
import { STATUSES, STATUS_KEYS } from '../../lib/status'

const SUBMITTED = '#111111'
const RESOLVED = STATUSES.resolved.color
const AXIS = { fontSize: 12, fill: '#525252' }
const GRID = '#E5E5E5'

function Tile({ label, value, hint }) {
  return (
    <div className="card card-hover p-5">
      <p className="text-sm text-neutral-600">{label}</p>
      <p className="mt-1 text-3xl font-bold text-ink">{value}</p>
      {hint && <p className="mt-1 text-xs text-neutral-500">{hint}</p>}
    </div>
  )
}

function ChartCard({ title, legend, children, height = 260 }) {
  return (
    <section className="card break-inside-avoid p-5">
      <h2 className="font-bold text-ink">{title}</h2>
      {legend && <div className="mt-2">{legend}</div>}
      {/* Charts are laid out left to right; the text inside keeps its own direction. */}
      <div dir="ltr" className="mt-4" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
      </div>
    </section>
  )
}

function ChartTooltip({ active, payload, label, format = String, title = String }) {
  const { dir } = useLocale()
  if (!active || !payload?.length) return null
  return (
    <div dir={dir} className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-semibold text-ink">{title(label)}</p>
      {payload.map((item) => (
        <p key={item.dataKey} className="flex items-center gap-2 text-neutral-700">
          <span className="size-2 rounded-full" style={{ background: item.color }} /> {item.name} <strong className="ms-auto ps-3 text-ink">{format(item.value)}</strong>
        </p>
      ))}
    </div>
  )
}

export default function AnalyticsTab() {
  const { t, name, formatNumber, formatDate } = useLocale()
  const toast = useToast()
  const { data, error, reload } = useFetch('/analytics', undefined, { pollMs: 60000 })
  const stats = data?.data

  if (error && !stats) return <ErrorNotice error={error} onRetry={reload} />
  if (!stats) return <Spinner />

  const duration = (hours) => {
    if (hours === null) return '–'
    return hours >= 48 ? t('days', { n: formatNumber(hours / 24, { maximumFractionDigits: 1 }) }) : t('hours', { n: formatNumber(hours, { maximumFractionDigits: 1 }) })
  }
  const percent = (rate) => formatNumber(rate / 100, { style: 'percent', maximumFractionDigits: 1 })
  const byService = stats.by_service.map((service) => ({
    ...service,
    label: name(service),
    days: service.average_resolution_hours === null ? null : Math.round((service.average_resolution_hours / 24) * 10) / 10,
  }))
  const timed = byService.filter((service) => service.days !== null)
  const byStatus = STATUS_KEYS.map((status) => ({ status, count: stats.by_status[status] }))
  const largest = Math.max(1, ...byStatus.map(({ count }) => count))
  const exportCsv = () => downloadCsv('/analytics/export').catch((failure) => toast(describeError(failure, t).message, 'error'))
  const day = (date) => formatDate(`${date}T12:00:00`, { day: 'numeric', month: 'short' })
  const serviceAxis = { type: 'category', dataKey: 'label', width: 150, tick: AXIS, axisLine: false, tickLine: false }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-end gap-2 print:hidden">
        <button type="button" onClick={exportCsv} className="btn btn-outline"><Download className="size-4" aria-hidden="true" /> {t('exportCsv')}</button>
        <button type="button" onClick={() => window.print()} className="btn btn-outline"><Printer className="size-4" aria-hidden="true" /> {t('print')}</button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile label={t('kpiTotal')} value={formatNumber(stats.total)} />
        <Tile label={t('openReports')} value={formatNumber(stats.by_status.received + stats.by_status.in_progress)} />
        <Tile label={t('resolutionRate')} value={percent(stats.resolution_rate)} hint={t('resolutionRateHint')} />
        <Tile label={t('averageTime')} value={duration(stats.average_resolution_hours)} hint={t('averageTimeHint')} />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard title={t('chartByService')} legend={<StatusLegend />} height={Math.max(140, byService.length * 52 + 40)}>
          <BarChart data={byService} layout="vertical" barSize={20} margin={{ left: 0, right: 16 }}>
            <CartesianGrid horizontal={false} stroke={GRID} />
            <XAxis type="number" tickFormatter={(value) => formatNumber(value)} allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} />
            <YAxis {...serviceAxis} />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: '#F5F5F5' }} />
            {STATUS_KEYS.map((status) => (
              // The white stroke is the gap between two segments.
              <Bar key={status} dataKey={status} name={t(`status_${status}`)} stackId="status" fill={STATUSES[status].color} stroke="#fff" strokeWidth={2} isAnimationActive={false} />
            ))}
          </BarChart>
        </ChartCard>

        <section className="card break-inside-avoid p-5">
          <h2 className="font-bold text-ink">{t('chartByStatus')}</h2>
          <ul className="mt-5 space-y-4">
            {byStatus.map(({ status, count }) => {
              const { color, Icon } = STATUSES[status]
              return (
                <li key={status} title={percent(stats.total ? (count * 100) / stats.total : 0)}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2"><Icon className="size-4 text-neutral-500" aria-hidden="true" /> {t(`status_${status}`)}</span>
                    <strong className="text-ink">{formatNumber(count)}</strong>
                  </div>
                  <div className="h-3 bg-neutral-100"><div className="h-full rounded-e" style={{ width: `${(count * 100) / largest}%`, background: color }} /></div>
                </li>
              )
            })}
          </ul>
        </section>

        <ChartCard
          title={t('chartTrend')}
          legend={
            <ul className="flex gap-4 text-xs text-neutral-700">
              {[[SUBMITTED, 'submitted'], [RESOLVED, 'resolvedSeries']].map(([color, key]) => (
                <li key={key} className="flex items-center gap-1.5"><span className="h-0.5 w-4" style={{ background: color }} /> {t(key)}</li>
              ))}
            </ul>
          }
        >
          <LineChart data={stats.trend} margin={{ left: -20, right: 16, top: 8 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="date" tickFormatter={day} minTickGap={40} tick={AXIS} axisLine={{ stroke: GRID }} tickLine={false} />
            <YAxis allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} />
            <Tooltip content={<ChartTooltip title={day} />} cursor={{ stroke: '#A3A3A3' }} />
            <Line dataKey="created" name={t('submitted')} stroke={SUBMITTED} strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} isAnimationActive={false} />
            <Line dataKey="resolved" name={t('resolvedSeries')} stroke={RESOLVED} strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} isAnimationActive={false} />
          </LineChart>
        </ChartCard>

        {timed.length > 0 && (
          <ChartCard title={t('chartTime')} height={Math.max(120, timed.length * 52 + 40)}>
            <BarChart data={timed} layout="vertical" barSize={20} margin={{ left: 0, right: 40 }}>
              <CartesianGrid horizontal={false} stroke={GRID} />
              <XAxis type="number" tickFormatter={(value) => formatNumber(value)} tick={AXIS} axisLine={false} tickLine={false} />
              <YAxis {...serviceAxis} />
              <Tooltip content={<ChartTooltip format={(days) => t('days', { n: formatNumber(days) })} />} cursor={{ fill: '#F5F5F5' }} />
              <Bar dataKey="days" name={t('averageTime')} fill="#111111" radius={[0, 4, 4, 0]} isAnimationActive={false}>
                <LabelList dataKey="days" position="right" style={{ fontSize: 12, fill: '#111111' }} formatter={(days) => formatNumber(days)} />
              </Bar>
            </BarChart>
          </ChartCard>
        )}
      </div>

      <section className="card overflow-x-auto">
        <h2 className="p-5 pb-3 font-bold text-ink">{t('figures')}</h2>
        <table className="w-full min-w-[44rem] text-sm">
          <thead className="bg-neutral-100 text-xs text-neutral-600">
            <tr>
              <th scope="col" className="px-5 py-2.5 text-start font-semibold">{t('category')}</th>
              <th scope="col" className="px-3 py-2.5 text-end font-semibold">{t('total')}</th>
              {STATUS_KEYS.map((status) => <th key={status} scope="col" className="px-3 py-2.5 text-end font-semibold">{t(`status_${status}`)}</th>)}
              <th scope="col" className="px-3 py-2.5 text-end font-semibold">{t('resolutionRate')}</th>
              <th scope="col" className="px-5 py-2.5 text-end font-semibold">{t('averageTime')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 tabular-nums">
            {byService.map((service) => (
              <tr key={service.service_id}>
                <th scope="row" className="px-5 py-3 text-start font-semibold text-ink">{service.label}</th>
                <td className="px-3 py-3 text-end">{formatNumber(service.total)}</td>
                {STATUS_KEYS.map((status) => <td key={status} className="px-3 py-3 text-end">{formatNumber(service[status])}</td>)}
                <td className="px-3 py-3 text-end">{percent(service.resolution_rate)}</td>
                <td className="px-5 py-3 text-end">{duration(service.average_resolution_hours)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  )
}
