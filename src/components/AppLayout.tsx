import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '@/features/auth/AuthContext'
import { NAV } from '@/app/nav'

export function AppLayout() {
  const { usuario, logout, temPapel } = useAuth()
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">Açaí Família</div>
        <nav>
          {NAV.filter((i) => temPapel(...i.papeis)).map((i) => (
            <NavLink key={i.to} to={i.to}>{i.label}</NavLink>
          ))}
        </nav>
        <div className="user">
          <NavLink to="/perfil">{usuario?.nome}</NavLink>
          <button className="btn" onClick={() => void logout()}>Sair</button>
        </div>
      </aside>
      <main className="content"><Outlet /></main>
    </div>
  )
}
