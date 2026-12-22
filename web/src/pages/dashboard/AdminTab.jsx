import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import api, { describeError } from '../../api/client'
import { ErrorNotice, Field, Modal, ServiceIcon, Spinner } from '../../components/ui'
import { useLocale, useToast } from '../../context/contexts'
import useFetch from '../../hooks/useFetch'
import { SERVICE_ICONS } from '../../lib/serviceIcons'

const NO_FAILURE = { message: null, fields: {} }

/** Shared behaviour of both forms: create without id, update with one. */
function EditModal({ path, record, title, initial, onClose, onSaved, children }) {
  const { t } = useLocale()
  const [values, setValues] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState(NO_FAILURE)

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setFailure(NO_FAILURE)
    try {
      await (record ? api.put(`${path}/${record.id}`, values) : api.post(path, values))
      onSaved()
    } catch (error) {
      setFailure(describeError(error, t))
      setBusy(false)
    }
  }

  const bind = (name) => ({ className: 'field', value: values[name], onChange: (event) => setValues({ ...values, [name]: event.target.value }) })

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {children({ bind, errors: failure.fields, values, setValues })}
        {failure.message && Object.keys(failure.fields).length === 0 && <ErrorNotice error={failure.message} />}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn btn-outline">{t('cancel')}</button>
          <button type="submit" disabled={busy} className="btn btn-primary">{busy ? t('saving') : t('save')}</button>
        </div>
      </form>
    </Modal>
  )
}

function DeleteModal({ path, message, onClose, onDeleted }) {
  const { t } = useLocale()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const confirm = async () => {
    setBusy(true)
    try {
      await api.delete(path)
      onDeleted()
    } catch (failure) {
      setError(failure)
      setBusy(false)
    }
  }
  return (
    <Modal title={t('delete')} onClose={onClose}>
      <p>{message}</p>
      {error && <div className="mt-4"><ErrorNotice error={error} /></div>}
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="btn btn-outline">{t('cancel')}</button>
        <button type="button" onClick={confirm} disabled={busy} className="btn btn-danger">{t('delete')}</button>
      </div>
    </Modal>
  )
}

function ServiceFields({ bind, errors, values, setValues }) {
  const { t } = useLocale()
  return (
    <>
      <Field label={t('nameAr')} error={errors.name_ar}>{(props) => <input {...props} {...bind('name_ar')} dir="rtl" required maxLength={100} />}</Field>
      <Field label={t('nameFr')} error={errors.name_fr}>{(props) => <input {...props} {...bind('name_fr')} dir="ltr" required maxLength={100} />}</Field>
      <Field label={t('nameEn')} error={errors.name_en}>{(props) => <input {...props} {...bind('name_en')} dir="ltr" required maxLength={100} />}</Field>
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold">{t('icon')}</legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(SERVICE_ICONS).map(([key, Icon]) => (
            <label key={key} title={key} className={`rounded-lg border-2 p-2.5 has-focus-visible:outline-2 has-focus-visible:outline-brand ${values.icon === key ? 'border-brand bg-neutral-100' : 'border-neutral-200'}`}>
              <input type="radio" name="icon" className="sr-only" aria-label={key} checked={values.icon === key} onChange={() => setValues({ ...values, icon: key })} />
              <Icon className="size-5" style={{ color: values.color }} aria-hidden="true" />
            </label>
          ))}
        </div>
      </fieldset>
      <Field label={t('color')} error={errors.color}>{(props) => <input {...props} {...bind('color')} type="color" className="h-11 w-20 rounded-lg border border-neutral-300 bg-white p-1" />}</Field>
    </>
  )
}

export default function AdminTab() {
  const { t, name } = useLocale()
  const toast = useToast()
  const services = useFetch('/services')
  const agents = useFetch('/agents')
  const [dialog, setDialog] = useState(null)
  const error = services.error ?? agents.error

  const done = () => {
    setDialog(null)
    toast(t('saved'))
    services.reload()
    agents.reload()
  }

  if (error) return <ErrorNotice error={error} onRetry={() => { services.reload(); agents.reload() }} />
  if (!services.data || !agents.data) return <Spinner />

  const actions = (type, record) => (
    <span className="flex shrink-0 gap-1">
      <button type="button" aria-label={`${t('edit')}: ${record.name ?? name(record)}`} onClick={() => setDialog({ type, record })} className="rounded-md p-2 text-neutral-500 hover:bg-neutral-100 hover:text-ink"><Pencil className="size-4" /></button>
      <button type="button" aria-label={`${t('delete')}: ${record.name ?? name(record)}`} onClick={() => setDialog({ type: `delete-${type}`, record })} className="rounded-md p-2 text-neutral-500 hover:bg-red-50 hover:text-red-700"><Trash2 className="size-4" /></button>
    </span>
  )

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <section className="card">
        <header className="flex items-center justify-between gap-3 border-b border-neutral-200 px-5 py-4">
          <h2 className="font-bold text-ink">{t('services')}</h2>
          <button type="button" onClick={() => setDialog({ type: 'service' })} className="btn btn-primary"><Plus className="size-4" aria-hidden="true" /> {t('addService')}</button>
        </header>
        <ul className="divide-y divide-neutral-100">
          {services.data.data.map((service) => (
            <li key={service.id} className="flex items-center gap-4 px-5 py-3">
              <ServiceIcon service={service} className="size-6 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-ink">{name(service)}</span>
                <span className="block text-xs text-neutral-500">{t('reportsAndAgents', { reports: service.reports_count, agents: service.agents_count })}</span>
              </span>
              {actions('service', service)}
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <header className="flex items-center justify-between gap-3 border-b border-neutral-200 px-5 py-4">
          <h2 className="font-bold text-ink">{t('agents')}</h2>
          <button type="button" onClick={() => setDialog({ type: 'agent' })} className="btn btn-primary"><Plus className="size-4" aria-hidden="true" /> {t('addAgent')}</button>
        </header>
        <ul className="divide-y divide-neutral-100">
          {agents.data.data.length === 0 && <li className="p-8 text-center text-sm text-neutral-500">{t('noAgents')}</li>}
          {agents.data.data.map((agent) => (
            <li key={agent.id} className="flex items-center gap-4 px-5 py-3">
              <span className="min-w-0 flex-1">
                <bdi className="block font-semibold text-ink">{agent.name}</bdi>
                <bdi className="block truncate text-xs text-neutral-500">{agent.email}</bdi>
              </span>
              <span className="flex items-center gap-1.5 text-sm">
                {agent.service ? <><ServiceIcon service={agent.service} /> {name(agent.service)}</> : t('unassigned')}
              </span>
              {actions('agent', agent)}
            </li>
          ))}
        </ul>
      </section>

      {dialog?.type === 'service' && (
        <EditModal
          path="/services"
          record={dialog.record}
          title={dialog.record ? t('editService') : t('addService')}
          initial={dialog.record ? { name_ar: dialog.record.name_ar, name_fr: dialog.record.name_fr, name_en: dialog.record.name_en, icon: dialog.record.icon, color: dialog.record.color } : { name_ar: '', name_fr: '', name_en: '', icon: 'wrench', color: '#111111' }}
          onClose={() => setDialog(null)}
          onSaved={done}
        >
          {(form) => <ServiceFields {...form} />}
        </EditModal>
      )}
      {dialog?.type === 'agent' && (
        <EditModal
          path="/agents"
          record={dialog.record}
          title={dialog.record ? t('editAgent') : t('addAgent')}
          initial={{ name: dialog.record?.name ?? '', email: dialog.record?.email ?? '', phone: dialog.record?.phone ?? '', password: '', service_id: dialog.record?.service_id ?? services.data.data[0]?.id ?? '' }}
          onClose={() => setDialog(null)}
          onSaved={done}
        >
          {({ bind, errors }) => (
            <>
              <Field label={t('fullName')} error={errors.name}>{(props) => <input {...props} {...bind('name')} dir="auto" required maxLength={100} />}</Field>
              <Field label={t('email')} error={errors.email}>{(props) => <input {...props} {...bind('email')} type="email" dir="ltr" required autoComplete="off" />}</Field>
              <Field label={t('phone')} hint={t('optional')} error={errors.phone}>{(props) => <input {...props} {...bind('phone')} type="tel" dir="ltr" />}</Field>
              <Field label={t('category')} error={errors.service_id}>
                {(props) => (
                  <select {...props} {...bind('service_id')} required>
                    {services.data.data.map((service) => <option key={service.id} value={service.id}>{name(service)}</option>)}
                  </select>
                )}
              </Field>
              <Field label={t('password')} hint={dialog.record ? t('passwordKeep') : t('passwordHint')} error={errors.password}>
                {(props) => <input {...props} {...bind('password')} type="password" dir="ltr" autoComplete="new-password" required={!dialog.record} minLength={8} />}
              </Field>
            </>
          )}
        </EditModal>
      )}
      {dialog?.type === 'delete-service' && <DeleteModal path={`/services/${dialog.record.id}`} message={t('deleteServiceConfirm', { name: name(dialog.record) })} onClose={() => setDialog(null)} onDeleted={done} />}
      {dialog?.type === 'delete-agent' && <DeleteModal path={`/agents/${dialog.record.id}`} message={t('deleteAgentConfirm', { name: dialog.record.name })} onClose={() => setDialog(null)} onDeleted={done} />}
    </div>
  )
}
