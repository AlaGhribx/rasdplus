import { useCallback, useEffect, useRef, useState } from 'react'
import { ToastContext } from './contexts'

export default function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const timer = useRef(null)
  const region = useRef(null)

  const show = useCallback((message, tone = 'success') => {
    clearTimeout(timer.current)
    setToast({ message, tone })
    timer.current = setTimeout(() => setToast(null), 5000)
  }, [])

  // A popover opened last sits above any open dialog, which a z-index cannot do.
  useEffect(() => {
    if (region.current.matches(':popover-open')) region.current.hidePopover()
    if (toast) region.current.showPopover()
  }, [toast])

  return (
    <ToastContext value={show}>
      {children}
      <div ref={region} role="status" popover="manual" className="pointer-events-none fixed inset-x-0 top-auto bottom-6 m-auto w-fit max-w-[90vw] bg-transparent p-0">
        {toast && (
          <p className={`rounded-lg px-4 py-3 text-sm font-semibold text-white shadow-lg ${toast.tone === 'error' ? 'bg-red-700' : 'bg-ink ring-1 ring-white/20'}`}>
            {toast.message}
          </p>
        )}
      </div>
    </ToastContext>
  )
}
