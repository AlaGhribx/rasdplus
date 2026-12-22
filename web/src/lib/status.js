import { CircleCheckBig, CircleX, Hammer, Inbox } from 'lucide-react'

/**
 * Colours are reserved for the state of a report and always come with an icon and a label.
 * `glyph` is the drawing used inside the map pins (12 x 12).
 */
export const STATUSES = {
  received: { color: '#E11D2E', badge: 'bg-red-50 text-red-800 ring-red-200', Icon: Inbox, glyph: 'M6 2.5v4.5M6 9.5v.01' },
  in_progress: { color: '#F59E0B', badge: 'bg-amber-50 text-amber-900 ring-amber-200', Icon: Hammer, glyph: 'M2.5 6h.01M6 6h.01M9.5 6h.01' },
  resolved: { color: '#059669', badge: 'bg-emerald-50 text-emerald-800 ring-emerald-200', Icon: CircleCheckBig, glyph: 'M2.5 6.3l2.5 2.5 4.5-5' },
  rejected: { color: '#525252', badge: 'bg-neutral-100 text-neutral-700 ring-neutral-300', Icon: CircleX, glyph: 'M3 3l6 6M9 3l-6 6' },
}

export const STATUS_KEYS = Object.keys(STATUSES)
export const PRIORITY_KEYS = ['low', 'medium', 'high']
export const EL_OUED = [33.3683, 6.8674]
