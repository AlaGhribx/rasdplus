import { useEffect, useMemo, useState } from 'react'
import { Camera, LoaderCircle } from 'lucide-react'
import { useLocale } from '../context/contexts'
import { compressImage } from '../lib/images'

export default function PhotoInput({ file, onChange, error, label, height = 'h-56' }) {
  const { t } = useLocale()
  const [busy, setBusy] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const preview = useMemo(() => file && URL.createObjectURL(file), [file])
  const message = invalid ? t('photoInvalid') : error

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])

  const choose = async (event) => {
    const chosen = event.target.files[0]
    // Lets the same file be chosen again after an error.
    event.target.value = ''
    if (!chosen) return
    setBusy(true)
    try {
      onChange(await compressImage(chosen))
      setInvalid(false)
    } catch {
      setInvalid(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <label className={`relative flex ${height} flex-col items-center justify-center gap-2 overflow-hidden rounded-lg border-2 border-dashed bg-neutral-50 text-center hover:border-brand has-focus-visible:outline-2 has-focus-visible:outline-brand ${message ? 'border-red-400' : 'border-neutral-300'}`}>
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={choose} className="sr-only" />
        {preview ? (
          <>
            <img src={preview} alt="" className="absolute inset-0 size-full object-cover" />
            <span className="btn btn-outline absolute bottom-3">{t('changePhoto')}</span>
          </>
        ) : (
          <>
            {busy ? <LoaderCircle className="size-8 animate-spin text-brand" /> : <Camera className="size-8 text-brand" aria-hidden="true" />}
            <span className="text-sm font-semibold text-ink">{label ?? t('addPhoto')}</span>
            <span className="max-w-xs px-4 text-xs text-neutral-500">{t('photoHint')}</span>
          </>
        )}
      </label>
      {message && <p role="alert" className="mt-1.5 text-sm text-red-700">{message}</p>}
    </div>
  )
}
