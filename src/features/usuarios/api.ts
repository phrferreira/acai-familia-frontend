import { api } from '@/lib/http'
import type { Pagina, PaginacaoQuery, Papel } from '@/types/common'
import type { Usuario } from '@/features/auth/api'

export interface UsuarioCreate { nome: string; email: string; senha: string; papel: Papel }
export interface UsuarioUpdate { nome?: string; email?: string; papel?: Papel }

export const usuariosApi = {
  listar: (q?: PaginacaoQuery & { q?: string }) => api.get<Pagina<Usuario>>('/usuarios', { ...q }),
  obter: (id: number) => api.get<Usuario>(`/usuarios/${id}`),
  criar: (b: UsuarioCreate) => api.post<Usuario>('/usuarios', b),
  atualizar: (id: number, b: UsuarioUpdate) => api.patch<Usuario>(`/usuarios/${id}`, b),
  desativar: (id: number) => api.post<Usuario>(`/usuarios/${id}/desativar`),
  reativar: (id: number) => api.post<Usuario>(`/usuarios/${id}/reativar`),
  redefinirSenha: (id: number, nova_senha: string) => api.post(`/usuarios/${id}/redefinir-senha`, { nova_senha }),
}
