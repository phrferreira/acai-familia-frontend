import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { setSessionExpiredHandler } from '@/lib/http'
import { tokens } from '@/lib/tokens'
import type { Papel } from '@/types/common'
import { authApi, type Usuario } from './api'

interface AuthState {
  usuario: Usuario | null
  carregando: boolean
  login: (email: string, senha: string) => Promise<void>
  logout: () => Promise<void>
  logoutTodos: () => Promise<void>
  trocarSenha: (atual: string, nova: string) => Promise<void>
  temPapel: (...papeis: Papel[]) => boolean
}

const Ctx = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [carregando, setCarregando] = useState(() => !!tokens.access())

  const limpar = useCallback(() => { tokens.clear(); setUsuario(null); qc.clear() }, [qc])

  useEffect(() => {
    setSessionExpiredHandler(limpar)
    if (!tokens.access()) return
    authApi.me().then(setUsuario).catch(() => tokens.clear()).finally(() => setCarregando(false))
  }, [limpar])

  const value = useMemo<AuthState>(() => ({
    usuario,
    carregando,
    async login(email, senha) {
      const par = await authApi.login(email, senha)
      tokens.save(par.access_token, par.refresh_token)
      setUsuario(await authApi.me())
    },
    async logout() {
      const r = tokens.refresh()
      try { if (r) await authApi.logout(r) } finally { limpar() }
    },
    async logoutTodos() {
      try { await authApi.logoutTodos() } finally { limpar() }
    },
    async trocarSenha(atual, nova) {
      const par = await authApi.alterarSenha(atual, nova)
      tokens.save(par.access_token, par.refresh_token)
    },
    temPapel: (...papeis) => !!usuario && papeis.includes(usuario.papel),
  }), [usuario, carregando, limpar])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth(): AuthState {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth fora do AuthProvider')
  return v
}
