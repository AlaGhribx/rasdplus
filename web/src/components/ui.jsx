import { useId, useLayoutEffect, useRef, useState } from 'react'
import { LoaderCircle, X } from 'lucide-react'
import { describeError } from '../api/client'
import { useLocale } from '../context/contexts'
import { SERVICE_ICONS } from '../lib/serviceIcons'
import { STATUSES } from '../lib/status'

export function StatusBadge({ status }) {
  const { t } = useLocale()
  const { badge, Icon } = STATUSES[status]
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ring-1 ring-inset ${badge}`}>
      <Icon className="size-3.5" aria-hidden="true" />
      {t(`status_${status}`)}
    </span>
  )
}

export function PriorityLabel({ priority }) {
  const { t } = useLocale()
  const level = { low: 1, medium: 2, high: 3 }[priority]
  return (
    <span className="inline-flex items-center gap-2 text-sm whitespace-nowrap">
      <span className="inline-flex items-end gap-0.5" aria-hidden="true">
        {[1, 2, 3].map((bar) => (
          <span key={bar} className={`w-1 rounded-sm ${bar <= level ? 'bg-ink' : 'bg-neutral-200'}`} style={{ height: 4 + bar * 3 }} />
        ))}
      </span>
      {t(`priority_${priority}`)}
    </span>
  )
}

export function ServiceIcon({ service, className = 'size-4' }) {
  const Icon = SERVICE_ICONS[service?.icon] ?? SERVICE_ICONS.wrench
  return <Icon className={`shrink-0 ${className}`} style={{ color: service?.color }} aria-hidden="true" />
}

/** Photo of a report, or the icon of its service when the file cannot be loaded. `link` opens the full size. */
export function ReportPhoto({ url, alt = '', service, link = false, className = '', iconClassName = 'size-6', ...props }) {
  const [failedUrl, setFailedUrl] = useState(null)
  if (failedUrl === url) {
    return (
      <span {...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true })} className={`flex items-center justify-center bg-neutral-100 ${className}`}>
        <ServiceIcon service={service} className={iconClassName} />
      </span>
    )
  }
  const image = <img {...props} src={url} alt={alt} onError={() => setFailedUrl(url)} className={`bg-neutral-100 object-cover ${className}`} />
  return link ? <a href={url} target="_blank" rel="noreferrer" className="block rounded-lg">{image}</a> : image
}

export function Spinner({ label }) {
  const { t } = useLocale()
  return (
    <p role="status" className="flex items-center justify-center gap-2 p-8 text-sm text-neutral-600">
      <LoaderCircle className="size-5 animate-spin text-brand" aria-hidden="true" />
      {label ?? t('loading')}
    </p>
  )
}

export function ErrorNotice({ error, onRetry }) {
  const { t } = useLocale()
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
      <span>{typeof error === 'string' ? error : describeError(error, t).message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="font-semibold underline underline-offset-2">
          {t('retry')}
        </button>
      )}
    </div>
  )
}

/** Label, control, hint and error. The control receives the ids it needs to be announced correctly. */
export function Field({ label, hint, error, children }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 flex flex-wrap items-baseline gap-x-2 text-sm font-semibold text-neutral-800">
        {label}
        {hint && <span className="text-xs font-normal text-neutral-500">{hint}</span>}
      </label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': error ? `${id}-error` : undefined })}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}

/**
 * Native dialog: focus trap, Escape and inert background come from the browser.
 * A click on plain text gives the focus to the dialog itself, which needs no outline; its controls keep theirs.
 */
export function Modal({ title, onClose, children, size = 'max-w-lg' }) {
  const { t } = useLocale()
  const dialog = useRef(null)
  const titleId = useId()

  // A layout effect closes the dialog while it is still in the page: the browser then gives the focus back to what opened it.
  useLayoutEffect(() => {
    const element = dialog.current
    element.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      element.close()
      // Another dialog may still be open underneath.
      if (!document.querySelector('dialog[open]')) document.body.style.overflow = ''
    }
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onMouseDown={(event) => event.target === dialog.current && onClose()}
      className={`m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] ${size} overflow-hidden rounded-xl bg-white p-0 outline-none text-neutral-800 shadow-2xl backdrop:bg-ink/60`}
    >
      <div className="flex max-h-[92dvh] flex-col">
        <header className="flex items-start justify-between gap-4 border-b border-neutral-200 px-5 py-4">
          <h2 id={titleId} className="text-lg font-bold text-ink">
            {title}
          </h2>
          <button type="button" onClick={onClose} aria-label={t('close')} className="-m-1 rounded-md p-1 text-neutral-500 hover:bg-neutral-100 hover:text-ink">
            <X className="size-5" />
          </button>
        </header>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </dialog>
  )
}
