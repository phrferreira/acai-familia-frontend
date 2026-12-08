import { api } from '@/lib/http'
import type { Dinheiro, Pagina, PaginacaoQuery } from '@/types/common'

export interface Categoria { id: number; nome: string; ativo: boolean }
export interface Tamanho { id: number; nome: string; ativo: boolean }
export interface Adicional { id: number; nome: string; preco: Dinheiro; ativo: boolean }
export interface PrecoTamanho { tamanho_id: number; preco: Dinheiro }
export interface Produto { id: number; nome: string; categoria_id: number; ativo: boolean; precos: PrecoTamanho[] }

interface Filtro extends PaginacaoQuery { ativo?: boolean }

/** Lista tudo (a API limita a 100 por página) — o cardápio de uma loja cabe em poucas páginas. */
async function listarTudo<T>(buscar: (q: PaginacaoQuery) => Promise<Pagina<T>>): Promise<T[]> {
  const out: T[] = []
  for (let offset = 0; ; offset += 100) {
    const p = await buscar({ limit: 100, offset })
    out.push(...p.itens)
    if (out.length >= p.total || p.itens.length === 0) return out
  }
}

export const cardapioApi = {
  categorias: {
    listar: (q?: Filtro) => api.get<Pagina<Categoria>>('/categorias', { ...q }),
    todas: (ativo?: boolean) => listarTudo((q) => api.get<Pagina<Categoria>>('/categorias', { ...q, ativo })),
    criar: (nome: string) => api.post<Categoria>('/categorias', { nome }),
    atualizar: (id: number, nome: string) => api.patch<Categoria>(`/categorias/${id}`, { nome }),
    ativar: (id: number) => api.post<Categoria>(`/categorias/${id}/ativar`),
    desativar: (id: number) => api.post<Categoria>(`/categorias/${id}/desativar`),
  },
  tamanhos: {
    listar: (q?: Filtro) => api.get<Pagina<Tamanho>>('/tamanhos', { ...q }),
    todos: (ativo?: boolean) => listarTudo((q) => api.get<Pagina<Tamanho>>('/tamanhos', { ...q, ativo })),
    criar: (nome: string) => api.post<Tamanho>('/tamanhos', { nome }),
    atualizar: (id: number, nome: string) => api.patch<Tamanho>(`/tamanhos/${id}`, { nome }),
    ativar: (id: number) => api.post<Tamanho>(`/tamanhos/${id}/ativar`),
    desativar: (id: number) => api.post<Tamanho>(`/tamanhos/${id}/desativar`),
  },
  adicionais: {
    listar: (q?: Filtro) => api.get<Pagina<Adicional>>('/adicionais', { ...q }),
    todos: (ativo?: boolean) => listarTudo((q) => api.get<Pagina<Adicional>>('/adicionais', { ...q, ativo })),
    criar: (b: { nome: string; preco: Dinheiro }) => api.post<Adicional>('/adicionais', b),
    atualizar: (id: number, b: { nome?: string; preco?: Dinheiro }) => api.patch<Adicional>(`/adicionais/${id}`, b),
    ativar: (id: number) => api.post<Adicional>(`/adicionais/${id}/ativar`),
    desativar: (id: number) => api.post<Adicional>(`/adicionais/${id}/desativar`),
  },
  produtos: {
    listar: (q?: Filtro & { categoria_id?: number; q?: string }) => api.get<Pagina<Produto>>('/produtos', { ...q }),
    todos: (ativo?: boolean) => listarTudo((q) => api.get<Pagina<Produto>>('/produtos', { ...q, ativo })),
    obter: (id: number) => api.get<Produto>(`/produtos/${id}`),
    criar: (b: { nome: string; categoria_id: number }) => api.post<Produto>('/produtos', b),
    atualizar: (id: number, b: { nome?: string; categoria_id?: number }) => api.patch<Produto>(`/produtos/${id}`, b),
    ativar: (id: number) => api.post<Produto>(`/produtos/${id}/ativar`),
    desativar: (id: number) => api.post<Produto>(`/produtos/${id}/desativar`),
    definirPreco: (produtoId: number, tamanhoId: number, preco: Dinheiro) =>
      api.put<Produto>(`/produtos/${produtoId}/tamanhos/${tamanhoId}`, { preco }),
  },
}
