import { api } from '@/lib/http'
import type { Dinheiro, Pagina, PaginacaoQuery } from '@/types/common'

export interface CategoriaFinanceira { id: number; nome: string; tipo: 'receita' | 'despesa'; ativo: boolean }
export interface Lancamento {
  id: number; descricao: string; valor: Dinheiro; tipo: 'pagar' | 'receber'; vencimento: string
  status: 'pendente' | 'baixado' | 'cancelado'; categoria_id: number | null
}
export interface LancamentoFiltro extends PaginacaoQuery { status?: string; tipo?: string; de?: string; ate?: string }

export const financeiroApi = {
  categorias: () => api.get<CategoriaFinanceira[] | Pagina<CategoriaFinanceira>>('/financeiro/categorias'),
  criarCategoria: (b: Partial<CategoriaFinanceira>) => api.post<CategoriaFinanceira>('/financeiro/categorias', b),
  atualizarCategoria: (id: number, b: Partial<CategoriaFinanceira>) => api.patch<CategoriaFinanceira>(`/financeiro/categorias/${id}`, b),
  lancamentos: (f?: LancamentoFiltro) => api.get<Pagina<Lancamento>>('/financeiro/lancamentos', { ...f }),
  obterLancamento: (id: number) => api.get<Lancamento>(`/financeiro/lancamentos/${id}`),
  criarLancamento: (b: Partial<Lancamento>) => api.post<Lancamento>('/financeiro/lancamentos', b),
  atualizarLancamento: (id: number, b: Partial<Lancamento>) => api.patch<Lancamento>(`/financeiro/lancamentos/${id}`, b),
  baixar: (id: number, b?: Record<string, unknown>) => api.post<Lancamento>(`/financeiro/lancamentos/${id}/baixar`, b),
  cancelar: (id: number) => api.post<Lancamento>(`/financeiro/lancamentos/${id}/cancelar`),
}
