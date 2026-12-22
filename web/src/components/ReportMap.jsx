import { memo, useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapContainer, Marker, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet'
import { useLocale } from '../context/contexts'
import useInView from '../hooks/useInView'
import { prefersReducedMotion } from '../lib/motion'
import { EL_OUED, PIN_PATH, STATUSES } from '../lib/status'

const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'

const icons = new Map()

/** One icon per look, so that Leaflet redraws only the markers that change. */
function pinIcon(status, selected) {
  const key = `${status}-${selected}`
  if (!icons.has(key)) icons.set(key, createPinIcon(status, selected))
  return icons.get(key)
}

function createPinIcon(status, selected) {
  const { color, glyph, glyphColor } = STATUSES[status]
  return L.divIcon({
    className: `report-pin ${selected ? 'is-selected' : ''}`,
    iconSize: [30, 38],
    iconAnchor: [15, 37],
    tooltipAnchor: [0, -34],
    html: `<svg width="30" height="38" viewBox="0 0 30 38" fill="none" aria-hidden="true">
      <path d="${PIN_PATH}" style="fill:${color}" stroke="#fff" stroke-width="2"/>
      <path transform="translate(8 8.5) scale(1.17)" d="${glyph}" style="stroke:${glyphColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
  })
}

const pickIcon = L.divIcon({
  className: 'report-pin',
  iconSize: [40, 50],
  iconAnchor: [20, 48],
  html: `<svg width="40" height="50" viewBox="0 0 40 50" fill="none" aria-hidden="true">
    <path d="M20 48C14 39 4 31 4 19a16 16 0 1 1 32 0c0 12-10 20-16 29Z" style="fill:var(--color-ink)" stroke="#fff" stroke-width="2"/>
    <circle cx="20" cy="19" r="9" fill="#fff"/><path d="M20 14v10M15 19h10" style="stroke:var(--color-brand)" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`,
})

/** Move the map only when the target itself changes, not at every refresh of the list. */
function FlyTo({ position, zoom }) {
  const map = useMap()
  const [lat, lng] = position ?? []
  useEffect(() => {
    if (lat === undefined) return
    const target = Math.max(map.getZoom(), zoom)
    if (prefersReducedMotion()) map.setView([lat, lng], target, { animate: false })
    else map.flyTo([lat, lng], target, { duration: 0.6 })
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

const ReportMarker = memo(function ReportMarker({ report, selected, onSelect }) {
  const { t } = useLocale()
  const marker = useRef(null)
  const status = t(`status_${report.status}`)
  const label = `${report.title} – ${status}`

  // Leaflet makes the pin a focusable button but only names icons that are images.
  useEffect(() => {
    marker.current.getElement()?.setAttribute('aria-label', label)
  }, [label])

  const onKeyDown = ({ originalEvent }) => {
    if (originalEvent.key !== 'Enter' && originalEvent.key !== ' ') return
    // Space must not scroll the page, nor Enter press the button that receives the focus next.
    originalEvent.preventDefault()
    if (!originalEvent.repeat) onSelect(report)
  }

  return (
    <Marker
      ref={marker}
      position={[report.latitude, report.longitude]}
      icon={pinIcon(report.status, selected)}
      eventHandlers={{ click: () => onSelect(report), keydown: onKeyDown }}
    >
      <Tooltip direction="top">
        <strong dir="auto" className="block">{report.title}</strong>
        {report.reference_code} · {status}
      </Tooltip>
    </Marker>
  )
})

/** `dropIn` lets the pins fall in place once, the first time the map is on screen with its reports. */
export default function ReportMap({ reports, selectedId, highlightedId, onSelect, dropIn = false, className = 'h-[32rem]', wrapperClassName = '', zoom = 14 }) {
  const [ref, phase] = useInView()
  const [dropped, setDropped] = useState(false)
  const dropping = dropIn && !dropped && phase === 'seen' && reports.length > 0
  const selected = reports.find((report) => report.id === selectedId)

  useEffect(() => {
    if (!dropping) return undefined
    const timer = setTimeout(() => setDropped(true), 900)
    return () => clearTimeout(timer)
  }, [dropping])

  return (
    <div ref={ref} className={`${wrapperClassName} ${dropping ? 'pins-drop' : ''}`}>
      <MapContainer center={EL_OUED} zoom={zoom} scrollWheelZoom className={className}>
        <TileLayer attribution={ATTRIBUTION} url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} />
        <KeepSize />
        <FlyTo position={selected && [selected.latitude, selected.longitude]} zoom={16} />
        {reports.map((report) => (
          <ReportMarker key={report.id} report={report} selected={report.id === selectedId || report.id === highlightedId} onSelect={onSelect} />
        ))}
      </MapContainer>
    </div>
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
