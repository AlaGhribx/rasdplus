import { Suspense, useState } from 'react'
import { LogOut, Menu, X } from 'lucide-react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth, useLocale } from '../context/contexts'
import LanguageSwitcher from './LanguageSwitcher'
import Logo from './Logo'
import NotificationBell from './NotificationBell'
import { Spinner } from './ui'

export default function Layout() {
  const { t } = useLocale()
  const { user, isStaff, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const links = [
    { to: '/', label: t('navMap') },
    ...(isStaff
      ? [{ to: '/dashboard', label: t('navDashboard') }]
      : [
          { to: '/report/new', label: t('navNewReport') },
          { to: '/my-reports', label: t('navMyReports') },
        ]),
  ]

  const signOut = async () => {
    setOpen(false)
    await logout()
    navigate('/')
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 bg-ink text-white print:hidden">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
          <Link to="/" aria-label={t('appName')}>
            <Logo onDark />
          </Link>

          <nav
            className={`${open ? 'flex' : 'hidden'} absolute inset-x-0 top-16 flex-col gap-1 border-t border-white/10 bg-ink p-4 lg:static lg:flex lg:flex-row lg:items-center lg:border-0 lg:p-0 lg:ps-6`}
          >
            {links.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end
                onClick={() => setOpen(false)}
                className={({ isActive }) => `rounded-lg px-3 py-2 text-sm font-semibold ${isActive ? 'bg-brand text-white' : 'text-neutral-300 hover:text-white'}`}
              >
                {label}
              </NavLink>
            ))}
            <div className="mt-3 flex flex-col items-start gap-3 border-t border-white/10 pt-4 lg:hidden">
              <LanguageSwitcher />
              {user ? (
                <button type="button" onClick={signOut} className="flex items-center gap-2 text-sm font-semibold text-neutral-200">
                  <LogOut className="size-4 rtl:-scale-x-100" /> {t('logout')}
                </button>
              ) : (
                <div className="flex gap-2">
                  <Link to="/login" onClick={() => setOpen(false)} className="btn bg-white/10 text-white">{t('login')}</Link>
                  <Link to="/register" onClick={() => setOpen(false)} className="btn btn-primary">{t('register')}</Link>
                </div>
              )}
            </div>
          </nav>

          <div className="ms-auto flex items-center gap-2 sm:gap-3">
            <div className="hidden lg:block">
              <LanguageSwitcher />
            </div>
            {user ? (
              <>
                <NotificationBell />
                <span className="hidden max-w-40 truncate text-sm text-neutral-200 xl:block">
                  <bdi>{user.name}</bdi>
                </span>
                <button type="button" onClick={signOut} aria-label={t('logout')} title={t('logout')} className="hidden rounded-lg p-2 text-neutral-200 hover:bg-white/10 hover:text-white lg:block">
                  <LogOut className="size-5 rtl:-scale-x-100" />
                </button>
              </>
            ) : (
              <div className="hidden gap-2 lg:flex">
                <Link to="/login" className="btn text-white hover:bg-white/10">{t('login')}</Link>
                <Link to="/register" className="btn btn-primary">{t('register')}</Link>
              </div>
            )}
            <button type="button" aria-label={t('menu')} aria-expanded={open} onClick={() => setOpen(!open)} className="rounded-lg p-2 text-neutral-200 hover:bg-white/10 lg:hidden">
              {open ? <X className="size-6" /> : <Menu className="size-6" />}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Suspense fallback={<Spinner />}>
          <Outlet />
        </Suspense>
      </main>

      <footer className="bg-ink print:hidden">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-neutral-300 sm:px-6">
          <Logo onDark />
          <p>{t('footerText')}</p>
        </div>
      </footer>
    </div>
  )
}
