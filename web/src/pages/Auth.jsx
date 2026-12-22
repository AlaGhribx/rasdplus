import { useState } from 'react'
import { Construction, Lightbulb, ShieldCheck, User } from 'lucide-react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { describeError } from '../api/client'
import Logo from '../components/Logo'
import { ErrorNotice, Field } from '../components/ui'
import { useAuth, useLocale } from '../context/contexts'

const DEMO_ACCOUNTS = [
  { label: 'demoCitizen', email: 'citizen@rasdplus.dz', Icon: User },
  { label: 'demoAgent', email: 'agent.lighting@rasdplus.dz', Icon: Lightbulb },
  { label: 'demoRoadsAgent', email: 'agent.roads@rasdplus.dz', Icon: Construction },
  { label: 'demoAdmin', email: 'admin@rasdplus.dz', Icon: ShieldCheck },
]
const DEMO_ENABLED = import.meta.env.VITE_ENABLE_DEMO_LOGIN !== 'false'
const NO_FAILURE = { message: null, fields: {} }

/** Once signed in, go back to the page that asked for an account, or to the page of the role. */
function useAfterLogin() {
  const { user, isStaff } = useAuth()
  const from = useLocation().state?.from
  if (!user) return null
  return <Navigate to={from ?? (isStaff ? '/dashboard' : '/my-reports')} replace />
}

function AuthCard({ title, text, children }) {
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="card p-6 sm:p-8">
        <Logo className="h-12" />
        <h1 className="mt-4 text-2xl font-bold text-ink">{title}</h1>
        <p className="mt-1 mb-6 text-sm text-neutral-600">{text}</p>
        {children}
      </div>
    </div>
  )
}

export function Login() {
  const { t } = useLocale()
  const { login } = useAuth()
  const state = useLocation().state
  const [values, setValues] = useState({ email: '', password: '' })
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)
  const redirect = useAfterLogin()

  const signIn = async (email, password) => {
    setBusy(true)
    setMessage(null)
    try {
      await login(email, password)
    } catch (error) {
      setMessage(describeError(error, t).message)
      setBusy(false)
    }
  }

  if (redirect) return redirect

  return (
    <AuthCard title={t('login')} text={t('loginText')}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          signIn(values.email, values.password)
        }}
      >
        <Field label={t('email')}>
          {(props) => <input {...props} type="email" dir="ltr" autoComplete="email" required className="field" value={values.email} onChange={(event) => setValues({ ...values, email: event.target.value })} />}
        </Field>
        <Field label={t('password')}>
          {(props) => <input {...props} type="password" dir="ltr" autoComplete="current-password" required className="field" value={values.password} onChange={(event) => setValues({ ...values, password: event.target.value })} />}
        </Field>
        {message && <ErrorNotice error={message} />}
        <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? t('loading') : t('login')}</button>
      </form>

      {DEMO_ENABLED && (
        <section className="mt-6 border-t border-neutral-200 pt-5">
          <h2 className="mb-3 text-sm font-semibold text-neutral-600">{t('demoTitle')}</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map(({ label, email, Icon }) => (
              <button key={email} type="button" disabled={busy} onClick={() => signIn(email, 'password')} className="btn btn-outline justify-start px-3 text-start">
                <Icon className="size-5 shrink-0 text-brand" aria-hidden="true" />
                <span className="min-w-0">
                  {t(label)}
                  <bdi className="block truncate text-xs font-normal text-neutral-500">{email}</bdi>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      <p className="mt-6 text-center text-sm text-neutral-600">
        {t('noAccount')} <Link to="/register" state={state} className="font-semibold text-brand hover:underline">{t('register')}</Link>
      </p>
    </AuthCard>
  )
}

export function Register() {
  const { t } = useLocale()
  const { register } = useAuth()
  const state = useLocation().state
  const [values, setValues] = useState({ name: '', email: '', phone: '', password: '', password_confirmation: '' })
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState(NO_FAILURE)
  const redirect = useAfterLogin()

  if (redirect) return redirect

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setFailure(NO_FAILURE)
    try {
      await register(values)
    } catch (error) {
      setFailure(describeError(error, t))
      setBusy(false)
    }
  }

  const bind = (name) => ({ className: 'field', value: values[name], onChange: (event) => setValues({ ...values, [name]: event.target.value }) })

  return (
    <AuthCard title={t('register')} text={t('registerText')}>
      <form onSubmit={submit} className="space-y-4">
        <Field label={t('fullName')} error={failure.fields.name}>
          {(props) => <input {...props} {...bind('name')} dir="auto" autoComplete="name" required maxLength={100} />}
        </Field>
        <Field label={t('email')} error={failure.fields.email}>
          {(props) => <input {...props} {...bind('email')} type="email" dir="ltr" autoComplete="email" required />}
        </Field>
        <Field label={t('phone')} hint={t('optional')} error={failure.fields.phone}>
          {(props) => <input {...props} {...bind('phone')} type="tel" dir="ltr" autoComplete="tel" />}
        </Field>
        <Field label={t('password')} hint={t('passwordHint')} error={failure.fields.password}>
          {(props) => <input {...props} {...bind('password')} type="password" dir="ltr" autoComplete="new-password" required minLength={8} />}
        </Field>
        <Field label={t('passwordConfirm')}>
          {(props) => <input {...props} {...bind('password_confirmation')} type="password" dir="ltr" autoComplete="new-password" required minLength={8} />}
        </Field>
        <p className="text-xs text-neutral-500">{t('privacyNote')}</p>
        {failure.message && Object.keys(failure.fields).length === 0 && <ErrorNotice error={failure.message} />}
        <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? t('loading') : t('register')}</button>
      </form>
      <p className="mt-6 text-center text-sm text-neutral-600">
        {t('haveAccount')} <Link to="/login" state={state} className="font-semibold text-brand hover:underline">{t('login')}</Link>
      </p>
    </AuthCard>
  )
}
