import { api } from '@/lib/http'
import type { Dinheiro, FormaPagamento, Pagina, PaginacaoQuery } from '@/types/common'

export type TipoMovimento = 'sangria' | 'suprimento'
export interface Movimento { id: number; sessao_id: number; tipo: TipoMovimento; valor: Dinheiro; motivo: string; criado_por_id: number; criado_em: string }
export interface SessaoResumo {
  id: number; status: 'aberta' | 'fechada'; valor_abertura: Dinheiro; aberta_por_id: number; fechada_por_id: number | null
  aberta_em: string; fechada_em: string | null; valor_esperado: Dinheiro | null; valor_contado: Dinheiro | null
  diferenca: Dinheiro | null; observacao: string | null
}
export interface SessaoDetalhe extends SessaoResumo {
  saldo_dinheiro: Dinheiro; total_suprimentos: Dinheiro; total_sangrias: Dinheiro
  resumo_por_forma: Partial<Record<FormaPagamento, Dinheiro>>; movimentos: Movimento[]
}

export const caixaApi = {
  /** 404 `nenhuma_sessao_aberta` quando o caixa está fechado. */
  atual: () => api.get<SessaoDetalhe>('/caixa/sessoes/atual'),
  listar: (q?: PaginacaoQuery & { de?: string; ate?: string }) => api.get<Pagina<SessaoResumo>>('/caixa/sessoes', { ...q }),
  obter: (id: number) => api.get<SessaoDetalhe>(`/caixa/sessoes/${id}`),
  abrir: (valor_abertura: Dinheiro, observacao?: string) => api.post<SessaoDetalhe>('/caixa/sessoes', { valor_abertura, observacao }),
  movimentar: (id: number, b: { tipo: TipoMovimento; valor: Dinheiro; motivo: string }) =>
    api.post<Movimento>(`/caixa/sessoes/${id}/movimentos`, b),
  fechar: (id: number, valor_contado: Dinheiro, observacao?: string) =>
    api.post<SessaoDetalhe>(`/caixa/sessoes/${id}/fechar`, { valor_contado, observacao }),
}
