import { useEffect } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapContainer, Marker, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet'
import { useLocale } from '../context/contexts'
import { EL_OUED, STATUSES } from '../lib/status'

const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'

function pinIcon(status, selected = false) {
  const { color, glyph } = STATUSES[status]
  return L.divIcon({
    className: `report-pin ${selected ? 'is-selected' : ''}`,
    iconSize: [30, 38],
    iconAnchor: [15, 37],
    tooltipAnchor: [0, -34],
    html: `<svg width="30" height="38" viewBox="0 0 30 38" fill="none" aria-hidden="true">
      <path d="M15 37C10.5 30.5 2 23.5 2 14.5a13 13 0 1 1 26 0C28 23.5 19.5 30.5 15 37Z" fill="${color}" stroke="#fff" stroke-width="2"/>
      <path transform="translate(8 8.5) scale(1.17)" d="${glyph}" stroke="${status === 'in_progress' ? '#111111' : '#fff'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
  })
}

const pickIcon = L.divIcon({
  className: 'report-pin',
  iconSize: [40, 50],
  iconAnchor: [20, 48],
  html: `<svg width="40" height="50" viewBox="0 0 40 50" fill="none" aria-hidden="true">
    <path d="M20 48C14 39 4 31 4 19a16 16 0 1 1 32 0c0 12-10 20-16 29Z" fill="#111111" stroke="#fff" stroke-width="2"/>
    <circle cx="20" cy="19" r="9" fill="#fff"/><path d="M20 14v10M15 19h10" stroke="#E11D2E" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`,
})

/** Move the map only when the target itself changes, not at every refresh of the list. */
function FlyTo({ position, zoom }) {
  const map = useMap()
  const [lat, lng] = position ?? []
  useEffect(() => {
    if (lat !== undefined) map.flyTo([lat, lng], Math.max(map.getZoom(), zoom), { duration: 0.6 })
  }, [map, lat, lng, zoom])
  return null
}

/** Leaflet measures its container once; panels that open or resize need a new measure. */
function KeepSize() {
  const map = useMap()
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(map.getContainer())
    return () => observer.disconnect()
  }, [map])
  return null
}

function ClickToPick({ onPick }) {
  useMapEvents({ click: ({ latlng }) => onPick([latlng.lat, latlng.lng]) })
  return null
}

export function StatusLegend({ statuses = Object.keys(STATUSES) }) {
  const { t } = useLocale()
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-700">
      {statuses.map((status) => (
        <li key={status} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full" style={{ background: STATUSES[status].color }} />
          {t(`status_${status}`)}
        </li>
      ))}
    </ul>
  )
}

export default function ReportMap({ reports, selectedId, onSelect, className = 'h-[32rem]', zoom = 14 }) {
  const { t } = useLocale()
  const selected = reports.find((report) => report.id === selectedId)
  return (
    <MapContainer center={EL_OUED} zoom={zoom} scrollWheelZoom className={className}>
      <TileLayer attribution={ATTRIBUTION} url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} />
      <KeepSize />
      <FlyTo position={selected && [selected.latitude, selected.longitude]} zoom={16} />
      {reports.map((report) => (
        <Marker
          key={report.id}
          position={[report.latitude, report.longitude]}
          icon={pinIcon(report.status, report.id === selectedId)}
          alt={`${report.reference_code}, ${t(`status_${report.status}`)}: ${report.title}`}
          eventHandlers={{ click: () => onSelect(report) }}
        >
          <Tooltip direction="top">
            <strong dir="auto" className="block">{report.title}</strong>
            {report.reference_code} · {t(`status_${report.status}`)}
          </Tooltip>
        </Marker>
      ))}
    </MapContainer>
  )
}

export function LocationPicker({ position, onPick, className = 'h-80' }) {
  return (
    <MapContainer center={position ?? EL_OUED} zoom={15} scrollWheelZoom className={className}>
      <TileLayer attribution={ATTRIBUTION} url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} />
      <KeepSize />
      <ClickToPick onPick={onPick} />
      <FlyTo position={position} zoom={16} />
      {position && (
        <Marker
          draggable
          position={position}
          icon={pickIcon}
          eventHandlers={{
            dragend: ({ target }) => {
              const { lat, lng } = target.getLatLng()
              onPick([lat, lng])
            },
          }}
        />
      )}
    </MapContainer>
  )
}
