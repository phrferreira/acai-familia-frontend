import { Navigate, Outlet, useLocation } from 'react-router-dom'
import type { Papel } from '@/types/common'
import { Spinner } from '@/components/ui/Spinner'
import { useAuth } from './AuthContext'

/** Exige login. */
export function RequireAuth() {
  const { usuario, carregando } = useAuth()
  const loc = useLocation()
  if (carregando) return <Spinner />
  if (!usuario) return <Navigate to="/login" replace state={{ from: loc.pathname }} />
  return <Outlet />
}

/** Exige um dos papéis informados (a API também valida: isto só esconde a UI). */
export function RequireRole({ papeis }: { papeis: Papel[] }) {
  const { temPapel } = useAuth()
  if (!temPapel(...papeis)) return <Navigate to="/" replace />
  return <Outlet />
}
