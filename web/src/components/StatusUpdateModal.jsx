import { useState } from 'react'
import api, { describeError, toFormData } from '../api/client'
import { useAuth, useLocale } from '../context/contexts'
import useFetch from '../hooks/useFetch'
import { PRIORITY_KEYS, STATUSES } from '../lib/status'
import PhotoInput from './PhotoInput'
import { ErrorNotice, Field, Modal } from './ui'

/** Priority, service and responsible agent. */
function TriageForm({ report, onSaved }) {
  const { t, name } = useLocale()
  const { isAdmin } = useAuth()
  const services = useFetch('/services').data?.data ?? []
  const agents = useFetch(isAdmin ? '/agents' : null).data?.data ?? []
  const [values, setValues] = useState({
    priority: report.priority,
    service_id: String(report.service_id),
    assigned_agent_id: String(report.assigned_agent?.id ?? ''),
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const rerouted = values.service_id !== String(report.service_id)

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const { data } = await api.patch(`/reports/${report.id}/triage`, {
        priority: values.priority,
        ...(rerouted && { service_id: Number(values.service_id) }),
        ...(isAdmin && { assigned_agent_id: values.assigned_agent_id ? Number(values.assigned_agent_id) : null }),
      })
      onSaved(data)
    } catch (failure) {
      setError(failure)
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <h3 className="font-bold text-ink">{t('triage')}</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('priority')}>
          {(props) => (
            <select {...props} className="field" value={values.priority} onChange={(event) => setValues({ ...values, priority: event.target.value })}>
              {PRIORITY_KEYS.map((priority) => <option key={priority} value={priority}>{t(`priority_${priority}`)}</option>)}
            </select>
          )}
        </Field>
        <Field label={t('category')}>
          {(props) => (
            <select {...props} className="field" value={values.service_id} onChange={(event) => setValues({ ...values, service_id: event.target.value, assigned_agent_id: '' })}>
              {services.map((service) => <option key={service.id} value={service.id}>{name(service)}</option>)}
            </select>
          )}
        </Field>
        {isAdmin && (
          <Field label={t('responsibleAgent')}>
            {(props) => (
              <select {...props} className="field" value={values.assigned_agent_id} onChange={(event) => setValues({ ...values, assigned_agent_id: event.target.value })}>
                <option value="">{t('unassigned')}</option>
                {agents.filter((agent) => String(agent.service_id) === values.service_id).map((agent) => <option key={agent.id} value={agent.id}>{agent.name}</option>)}
              </select>
            )}
          </Field>
        )}
      </div>
      {rerouted && <p className="text-sm text-neutral-600">{t('rerouteNote')}</p>}
      {error && <ErrorNotice error={error} />}
      <button type="submit" disabled={busy} className="btn btn-outline">{busy ? t('saving') : t('save')}</button>
    </form>
  )
}

function StatusForm({ report, onSaved }) {
  const { t } = useLocale()
  const [status, setStatus] = useState(report.allowed_transitions[0])
  const [comment, setComment] = useState('')
  const [photo, setPhoto] = useState(null)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState({ message: null, fields: {} })
  const rejecting = status === 'rejected'

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setFailure({ message: null, fields: {} })
    try {
      const { data } = await api.post(`/reports/${report.id}/status`, toFormData({ status, comment, resolution_image: status === 'resolved' ? photo : null }, 'PATCH'))
      onSaved(data)
    } catch (error) {
      setFailure(describeError(error, t))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{t('newStatus')}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {report.allowed_transitions.map((option) => {
            const { color, Icon } = STATUSES[option]
            return (
              <label key={option} className={`flex items-center gap-3 rounded-lg border-2 px-3 py-3 text-sm font-semibold ${status === option ? 'border-brand bg-neutral-100' : 'border-neutral-200 hover:border-neutral-300'}`}>
                <input type="radio" name="status" value={option} checked={status === option} onChange={() => setStatus(option)} className="accent-brand" />
                <Icon className="size-4" style={{ color }} aria-hidden="true" /> {t(`status_${option}`)}
              </label>
            )
          })}
        </div>
      </fieldset>
      <Field label={t('officialComment')} hint={rejecting ? t('commentRequired') : t('optional')} error={failure.fields.comment}>
        {(props) => <textarea {...props} rows={3} maxLength={2000} required={rejecting} dir="auto" className="field" placeholder={t('commentPlaceholder')} value={comment} onChange={(event) => setComment(event.target.value)} />}
      </Field>
      {status === 'resolved' && <PhotoInput file={photo} onChange={setPhoto} error={failure.fields.resolution_image} label={`${t('afterPhoto')} (${t('optional')})`} height="h-40" />}
      {report.duplicates_count > 0 && <p className="text-sm text-neutral-600">{t('cascadeNote')}</p>}
      {failure.message && Object.keys(failure.fields).every((field) => field === 'status') && <ErrorNotice error={failure.message} />}
      <button type="submit" disabled={busy} className={`btn w-full ${rejecting ? 'btn-danger' : 'btn-primary'}`}>{busy ? t('saving') : t('updateStatus')}</button>
    </form>
  )
}

export default function StatusUpdateModal({ report, onClose, onSaved }) {
  const { t } = useLocale()
  return (
    <Modal title={<>{t('statusUpdateTitle')} <bdi className="font-normal text-neutral-500">{report.reference_code}</bdi></>} onClose={onClose}>
      <div className="space-y-6">
        {report.allowed_transitions.length ? <StatusForm report={report} onSaved={onSaved} /> : <p className="rounded-lg bg-neutral-100 p-3 text-sm">{t('noTransition')}</p>}
        <hr className="border-neutral-200" />
        <TriageForm report={report} onSaved={onSaved} />
      </div>
    </Modal>
  )
}
