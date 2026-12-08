import { lazy } from 'react'
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom'
import { AppLayout } from '@/components/AppLayout'
import { RequireAuth, RequireRole } from '@/features/auth/guards'
import LoginPage from '@/features/auth/LoginPage'
import NotFoundPage from '@/pages/NotFoundPage'
import { NAV } from './nav'

const ComandasPage = lazy(() => import('@/features/comandas/ComandasPage'))
const CaixaPage = lazy(() => import('@/features/caixa/CaixaPage'))
const CardapioPage = lazy(() => import('@/features/cardapio/CardapioPage'))
const EstoquePage = lazy(() => import('@/features/estoque/EstoquePage'))
const FinanceiroPage = lazy(() => import('@/features/financeiro/FinanceiroPage'))
const DashboardPage = lazy(() => import('@/features/dashboard/DashboardPage'))
const UsuariosPage = lazy(() => import('@/features/usuarios/UsuariosPage'))
const PerfilPage = lazy(() => import('@/features/auth/PerfilPage'))

const papeisDe = (to: string) => NAV.find((n) => n.to === to)!.papeis

const protegida = (to: string, el: React.ReactNode): RouteObject => ({
  element: <RequireRole papeis={papeisDe(to)} />,
  children: [{ path: to.slice(1), element: el }],
})

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireAuth />,
    children: [{
      element: <AppLayout />,
      children: [
        { index: true, element: <Navigate to="/comandas" replace /> },
        protegida('/comandas', <ComandasPage />),
        protegida('/caixa', <CaixaPage />),
        protegida('/cardapio', <CardapioPage />),
        protegida('/estoque', <EstoquePage />),
        protegida('/financeiro', <FinanceiroPage />),
        protegida('/dashboard', <DashboardPage />),
        protegida('/usuarios', <UsuariosPage />),
        { path: 'perfil', element: <PerfilPage /> },
      ],
    }],
  },
  { path: '*', element: <NotFoundPage /> },
])
