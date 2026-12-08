import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/features/auth/AuthContext'
import { NAV } from '@/app/nav'
import { iniciais } from '@/lib/format'
import { Icon } from './ui/Icon'
import { IconButton } from './ui/kit'

const ROTULO_PAPEL = { admin: 'Administrador', gerente: 'Gerente', atendente: 'Atendente', caixa: 'Caixa' } as const

function Menu({ onNavigate }: { onNavigate?: () => void }) {
  const { usuario, logout, temPapel } = useAuth()

  return (
    <>
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">A</div>
        <span>Açaí Família</span>
      </div>
      <nav aria-label="Principal">
        {NAV.filter((i) => temPapel(...i.papeis)).map((i) => (
          <NavLink key={i.to} to={i.to} className={({ isActive }) => `navi${isActive ? ' active' : ''}`} onClick={onNavigate}>
            <Icon name={i.icon} />
            {i.label}
          </NavLink>
        ))}
      </nav>
      <div className="user-box">
        <NavLink to="/perfil" className="user-link" onClick={onNavigate} style={{ textDecoration: 'none' }}>
          <span className="avatar" aria-hidden="true">{iniciais(usuario?.nome ?? '')}</span>
          <span>
            <span className="user-name">{usuario?.nome}</span>
            <span className="user-role">{usuario ? ROTULO_PAPEL[usuario.papel] : ''}</span>
          </span>
        </NavLink>
        <button type="button" className="navi" style={{ border: 0, background: 'transparent', cursor: 'pointer', width: '100%' }} onClick={() => void logout()}>
          <Icon name="logout" /> Sair
        </button>
      </div>
    </>
  )
}

export function AppLayout() {
  const [aberto, setAberto] = useState(false)
  const loc = useLocation()
  useEffect(() => setAberto(false), [loc.pathname])

  return (
      <div className="shell">
        <aside className={`sidebar${aberto ? ' open' : ''}`}>
          <Menu onNavigate={() => setAberto(false)} />
        </aside>
        {aberto && <div className="scrim" onClick={() => setAberto(false)} aria-hidden="true" />}
        <div style={{ minWidth: 0 }}>
          <div className="topbar">
            <IconButton icon="menu" label="Abrir menu" onClick={() => setAberto(true)} />
            <span className="brand" style={{ padding: 0, fontSize: 18 }}>Açaí Família</span>
          </div>
          <main className="content"><Outlet /></main>
        </div>
      </div>
  )
}
