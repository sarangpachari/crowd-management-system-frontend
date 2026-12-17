import { createContext, useContext, useMemo, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { login as loginRequest } from '../api/client'
const STORAGE_KEY = 'kloudspot-session'; const AuthContext = createContext(null)
function getStoredSession() { try { return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null') } catch { return null } }
export function AuthProvider({ children }) { const [session, setSession] = useState(getStoredSession); const value = useMemo(() => ({ token: session?.token || null, async login(credentials) { const nextSession = await loginRequest(credentials); sessionStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession)); setSession(nextSession) }, logout() { sessionStorage.removeItem(STORAGE_KEY); setSession(null) } }), [session]); return <AuthContext.Provider value={value}>{children}</AuthContext.Provider> }
export function useAuth() { const context = useContext(AuthContext); if (!context) throw new Error('useAuth must be used inside AuthProvider'); return context }
export function ProtectedRoute() { const { token } = useAuth(); const location = useLocation(); return token ? <Outlet /> : <Navigate to="/login" replace state={{ from: location }} /> }
