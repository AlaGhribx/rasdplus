import { CircleCheckBig, CircleX, Hammer, Inbox } from 'lucide-react'

/**
 * Colours are reserved for the state of a report and always come with a label.
 * They are defined once, as --color-status-* in index.css.
 * `glyph` is the drawing used inside the map pins (12 x 12).
 */
export const STATUSES = {
  received: { color: 'var(--color-status-received)', badge: 'bg-status-received/10 text-blue-800 ring-status-received/30', Icon: Inbox, glyph: 'M6 2.5v4.5M6 9.5v.01', glyphColor: '#fff' },
  in_progress: { color: 'var(--color-status-in-progress)', badge: 'bg-status-in-progress/10 text-amber-900 ring-status-in-progress/30', Icon: Hammer, glyph: 'M2.5 6h.01M6 6h.01M9.5 6h.01', glyphColor: 'var(--color-ink)' },
  resolved: { color: 'var(--color-status-resolved)', badge: 'bg-status-resolved/10 text-emerald-800 ring-status-resolved/30', Icon: CircleCheckBig, glyph: 'M2.5 6.3l2.5 2.5 4.5-5', glyphColor: '#fff' },
  rejected: { color: 'var(--color-status-rejected)', badge: 'bg-status-rejected/10 text-neutral-700 ring-status-rejected/30', Icon: CircleX, glyph: 'M3 3l6 6M9 3l-6 6', glyphColor: '#fff' },
}

/** Outline of a map pin (30 x 38), its tip at the bottom centre. */
export const PIN_PATH = 'M15 37C10.5 30.5 2 23.5 2 14.5a13 13 0 1 1 26 0C28 23.5 19.5 30.5 15 37Z'

export const STATUS_KEYS = Object.keys(STATUSES)
export const PRIORITY_KEYS = ['low', 'medium', 'high']
export const EL_OUED = [33.3683, 6.8674]
