import { api } from '@/lib/http'
import type { Dinheiro, FormaPagamento, Pagina, PaginacaoQuery } from '@/types/common'

export type TipoCategoria = 'receita' | 'despesa'
export type TipoLancamento = 'pagar' | 'receber'
export type StatusLancamento = 'pendente' | 'pago' | 'cancelado'

export interface CategoriaFinanceira { id: number; nome: string; tipo: TipoCategoria; ativo: boolean }
export interface Lancamento {
  id: number; tipo: TipoLancamento; descricao: string; valor: Dinheiro; vencimento: string; categoria_id: number
  contraparte: string | null; observacao: string | null; status: StatusLancamento; atrasado: boolean
  data_pagamento: string | null; forma_pagamento: FormaPagamento | null; criado_por_id: number; baixado_por_id: number | null
}
export interface LancamentoFiltro extends PaginacaoQuery {
  tipo?: TipoLancamento; status?: StatusLancamento; categoria_id?: number; atrasados?: boolean
  vencimento_de?: string; vencimento_ate?: string; contraparte?: string
}
export interface LancamentoNovo {
  tipo: TipoLancamento; descricao: string; valor: Dinheiro; vencimento: string; categoria_id: number
  contraparte?: string; observacao?: string; baixa?: { data_pagamento: string; forma: FormaPagamento }
}
export interface LancamentoAlteracao {
  descricao?: string; valor?: Dinheiro; vencimento?: string; categoria_id?: number; contraparte?: string; observacao?: string
}

export const financeiroApi = {
  /** Lista simples (sem paginação). */
  categorias: (q?: { tipo?: TipoCategoria; ativo?: boolean }) => api.get<CategoriaFinanceira[]>('/financeiro/categorias', { ...q }),
  criarCategoria: (b: { nome: string; tipo: TipoCategoria }) => api.post<CategoriaFinanceira>('/financeiro/categorias', b),
  atualizarCategoria: (id: number, b: { nome?: string; ativo?: boolean }) => api.patch<CategoriaFinanceira>(`/financeiro/categorias/${id}`, b),
  lancamentos: (f?: LancamentoFiltro) => api.get<Pagina<Lancamento>>('/financeiro/lancamentos', { ...f }),
  obterLancamento: (id: number) => api.get<Lancamento>(`/financeiro/lancamentos/${id}`),
  criarLancamento: (b: LancamentoNovo) => api.post<Lancamento>('/financeiro/lancamentos', b),
  atualizarLancamento: (id: number, b: LancamentoAlteracao) => api.patch<Lancamento>(`/financeiro/lancamentos/${id}`, b),
  baixar: (id: number, b: { data_pagamento: string; forma: FormaPagamento }) => api.post<Lancamento>(`/financeiro/lancamentos/${id}/baixar`, b),
  cancelar: (id: number, motivo?: string) => api.post<Lancamento>(`/financeiro/lancamentos/${id}/cancelar`, { motivo }),
}
