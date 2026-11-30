import { api } from '@/lib/http'
import type { Papel } from '@/types/common'

export interface Usuario { id: number; nome: string; email: string; papel: Papel; ativo: boolean }
export interface TokenPar { access_token: string; refresh_token: string; token_type: string }

export const authApi = {
  login: (email: string, senha: string) => api.post<TokenPar>('/auth/login', { email, senha }, { auth: false }),
  logout: (refresh_token: string) => api.post('/auth/logout', { refresh_token }, { auth: false }),
  logoutTodos: () => api.post('/auth/logout-todos'),
  me: () => api.get<Usuario>('/auth/me'),
  alterarSenha: (senha_atual: string, nova_senha: string) =>
    api.post<TokenPar>('/auth/alterar-senha', { senha_atual, nova_senha }),
}
