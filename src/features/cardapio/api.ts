import { api } from '@/lib/http'
import type { Dinheiro, Pagina, PaginacaoQuery } from '@/types/common'

export interface Categoria { id: number; nome: string; ativo: boolean }
export interface Tamanho { id: number; nome: string; ativo: boolean }
export interface Adicional { id: number; nome: string; preco: Dinheiro; ativo: boolean }
export interface Produto { id: number; nome: string; categoria_id: number; ativo: boolean }

// Recursos do cardápio seguem o mesmo padrão CRUD + ativar/desativar.
// Confira os campos exatos em /docs do backend e ajuste os tipos acima.
function crud<T, C = Partial<T>>(base: string) {
  return {
    listar: (q?: PaginacaoQuery & { ativo?: boolean }) => api.get<Pagina<T>>(base, { ...q }),
    obter: (id: number) => api.get<T>(`${base}/${id}`),
    criar: (b: C) => api.post<T>(base, b),
    atualizar: (id: number, b: Partial<C>) => api.patch<T>(`${base}/${id}`, b),
    ativar: (id: number) => api.post<T>(`${base}/${id}/ativar`),
    desativar: (id: number) => api.post<T>(`${base}/${id}/desativar`),
  }
}

export const cardapioApi = {
  categorias: crud<Categoria>('/categorias'),
  tamanhos: crud<Tamanho>('/tamanhos'),
  adicionais: crud<Adicional>('/adicionais'),
  produtos: {
    ...crud<Produto>('/produtos'),
    definirPreco: (produtoId: number, tamanhoId: number, preco: Dinheiro) =>
      api.put(`/produtos/${produtoId}/tamanhos/${tamanhoId}`, { preco }),
  },
}
