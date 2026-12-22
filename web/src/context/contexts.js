import { createContext, useContext } from 'react'

export const LocaleContext = createContext(null)
export const AuthContext = createContext(null)
export const ToastContext = createContext(null)

/** { lang, dir, setLang, t, name, formatDate, formatNumber } */
export const useLocale = () => useContext(LocaleContext)
/** { user, ready, isStaff, isAdmin, login, register, logout } */
export const useAuth = () => useContext(AuthContext)
/** (message, tone) => void */
export const useToast = () => useContext(ToastContext)
