import { api } from '@/lib/http'
import type { Pagina, PaginacaoQuery } from '@/types/common'

export interface Insumo { id: number; nome: string; unidade: string; quantidade_atual: string; estoque_minimo: string; ativo: boolean }
export type TipoMovimentacao = 'entrada' | 'saida' | 'ajuste'
export interface Movimentacao { id: number; tipo: TipoMovimentacao; quantidade: string; motivo: string | null; criado_em: string }
export interface ItemFicha { insumo_id: number; quantidade: string }

export const estoqueApi = {
  insumos: (q?: PaginacaoQuery) => api.get<Pagina<Insumo>>('/estoque/insumos', { ...q }),
  criarInsumo: (b: Partial<Insumo>) => api.post<Insumo>('/estoque/insumos', b),
  atualizarInsumo: (id: number, b: Partial<Insumo>) => api.patch<Insumo>(`/estoque/insumos/${id}`, b),
  movimentacoes: (id: number, q?: PaginacaoQuery) => api.get<Pagina<Movimentacao>>(`/estoque/insumos/${id}/movimentacoes`, { ...q }),
  movimentar: (id: number, b: { tipo: TipoMovimentacao; quantidade: string; motivo?: string }) =>
    api.post<Movimentacao>(`/estoque/insumos/${id}/movimentacoes`, b),
  alertas: () => api.get<Insumo[]>('/estoque/alertas'),
  fichaProduto: (produtoId: number, tamanhoId: number) =>
    api.get<ItemFicha[]>(`/produtos/${produtoId}/tamanhos/${tamanhoId}/ficha-tecnica`),
  salvarFichaProduto: (produtoId: number, tamanhoId: number, itens: ItemFicha[]) =>
    api.put(`/produtos/${produtoId}/tamanhos/${tamanhoId}/ficha-tecnica`, { itens }),
  fichaAdicional: (id: number) => api.get<ItemFicha[]>(`/adicionais/${id}/ficha-tecnica`),
  salvarFichaAdicional: (id: number, itens: ItemFicha[]) => api.put(`/adicionais/${id}/ficha-tecnica`, { itens }),
}
