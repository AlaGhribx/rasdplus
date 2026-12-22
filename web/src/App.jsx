import { lazy } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import { Spinner } from './components/ui'
import { useAuth, useLocale } from './context/contexts'
import Home from './pages/Home'
import { Login, Register } from './pages/Auth'
import MyReports from './pages/MyReports'
import NewReport from './pages/NewReport'

// The charts are only needed by municipal staff.
const Dashboard = lazy(() => import('./pages/Dashboard'))

function Protected({ staff = false, children }) {
  const { user, ready, isStaff } = useAuth()
  const location = useLocation()
  if (!ready) return <Spinner />
  if (!user) return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />
  if (staff && !isStaff) return <Navigate to="/" replace />
  return children
}

function NotFound() {
  const { t } = useLocale()
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <h1 className="text-2xl font-bold text-ink">{t('notFoundTitle')}</h1>
      <Link to="/" className="btn btn-primary mt-6">{t('backHome')}</Link>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="report/new" element={<Protected><NewReport /></Protected>} />
        <Route path="my-reports" element={<Protected><MyReports /></Protected>} />
        <Route path="dashboard" element={<Protected staff><Dashboard /></Protected>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
