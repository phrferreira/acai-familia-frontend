import { api } from '@/lib/http'
import type { Pagina, PaginacaoQuery, Quantidade } from '@/types/common'

export type Unidade = 'g' | 'kg' | 'ml' | 'l' | 'un'
export const UNIDADES: Unidade[] = ['g', 'kg', 'ml', 'l', 'un']

export interface Insumo {
  id: number; nome: string; unidade: Unidade; estoque_minimo: Quantidade; estoque_atual: Quantidade
  abaixo_do_minimo: boolean; ativo: boolean
}
export type TipoMovimentacao = 'entrada' | 'saida' | 'ajuste'
export interface Movimentacao {
  id: number; insumo_id: number; tipo: TipoMovimentacao; quantidade: Quantidade
  saldo_antes: Quantidade; saldo_apos: Quantidade; motivo: string | null; usuario_id: number | null; criado_em: string | null
}
export interface ItemFicha { insumo_id: number; quantidade: Quantidade }
export interface Ficha { itens: ItemFicha[] }

export interface InsumoFiltro extends PaginacaoQuery { ativo?: boolean; abaixo_do_minimo?: boolean; q?: string }

export const estoqueApi = {
  insumos: (q?: InsumoFiltro) => api.get<Pagina<Insumo>>('/estoque/insumos', { ...q }),
  /** Todos os insumos (para selects). */
  async todosInsumos(ativo?: boolean): Promise<Insumo[]> {
    const out: Insumo[] = []
    for (let offset = 0; ; offset += 100) {
      const p = await estoqueApi.insumos({ limit: 100, offset, ativo })
      out.push(...p.itens)
      if (out.length >= p.total || p.itens.length === 0) return out
    }
  },
  criarInsumo: (b: { nome: string; unidade: Unidade; estoque_minimo: Quantidade }) => api.post<Insumo>('/estoque/insumos', b),
  atualizarInsumo: (id: number, b: { nome?: string; estoque_minimo?: Quantidade }) => api.patch<Insumo>(`/estoque/insumos/${id}`, b),
  ativarInsumo: (id: number) => api.post<Insumo>(`/estoque/insumos/${id}/ativar`),
  desativarInsumo: (id: number) => api.post<Insumo>(`/estoque/insumos/${id}/desativar`),
  movimentacoes: (id: number, q?: PaginacaoQuery & { tipo?: TipoMovimentacao; de?: string; ate?: string }) =>
    api.get<Pagina<Movimentacao>>(`/estoque/insumos/${id}/movimentacoes`, { ...q }),
  movimentar: (id: number, b: { tipo: TipoMovimentacao; quantidade: Quantidade; motivo?: string }) =>
    api.post<Movimentacao>(`/estoque/insumos/${id}/movimentacoes`, b),
  alertas: (q?: PaginacaoQuery) => api.get<Pagina<Insumo>>('/estoque/alertas', { ...q }),

  fichaProduto: (produtoId: number, tamanhoId: number) => api.get<Ficha>(`/produtos/${produtoId}/tamanhos/${tamanhoId}/ficha-tecnica`),
  salvarFichaProduto: (produtoId: number, tamanhoId: number, itens: ItemFicha[]) =>
    api.put<Ficha>(`/produtos/${produtoId}/tamanhos/${tamanhoId}/ficha-tecnica`, { itens }),
  fichaAdicional: (id: number) => api.get<Ficha>(`/adicionais/${id}/ficha-tecnica`),
  salvarFichaAdicional: (id: number, itens: ItemFicha[]) => api.put<Ficha>(`/adicionais/${id}/ficha-tecnica`, { itens }),
}
