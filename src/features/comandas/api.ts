import { api } from '@/lib/http'
import type { Dinheiro, FormaPagamento, OrigemComanda, Pagina, PaginacaoQuery, StatusComanda } from '@/types/common'

export interface AdicionalItem { adicional_id: number; nome: string; quantidade: number; preco_unitario: Dinheiro }
export interface ItemComanda {
  id: number; produto_id: number; tamanho_id: number; nome_produto: string; nome_tamanho: string
  quantidade: number; preco_unitario: Dinheiro; observacao: string | null; adicionais: AdicionalItem[]; subtotal: Dinheiro
}
export interface ComandaResumo {
  id: number; cliente_nome: string; origem: OrigemComanda; status: StatusComanda
  aberta_por_id: number | null; aberta_em: string; fechada_em: string | null
  quantidade_itens: number; total: Dinheiro
}
export interface Pagamento {
  id: number; forma: FormaPagamento; valor: Dinheiro; valor_recebido: Dinheiro | null
  troco: Dinheiro; sessao_id: number; criado_em: string
}
export interface ComandaDetalhe extends Omit<ComandaResumo, 'quantidade_itens'> {
  cliente_contato: string | null; observacao: string | null; fechada_por_id: number | null
  itens: ItemComanda[]; pagamentos: Pagamento[]; troco: Dinheiro
}

export interface ComandaFiltro extends PaginacaoQuery {
  status?: StatusComanda; origem?: OrigemComanda; cliente?: string; aberta_por_id?: number; de?: string; ate?: string
}
export interface ComandaNova { cliente_nome: string; origem?: OrigemComanda; cliente_contato?: string; observacao?: string }
export interface ItemNovo {
  produto_id: number; tamanho_id: number; quantidade?: number; observacao?: string
  adicionais?: { adicional_id: number; quantidade?: number }[]
}
export interface PagamentoNovo { forma: FormaPagamento; valor: Dinheiro; valor_recebido?: Dinheiro }

export const comandasApi = {
  listar: (f?: ComandaFiltro) => api.get<Pagina<ComandaResumo>>('/comandas', { ...f }),
  obter: (id: number) => api.get<ComandaDetalhe>(`/comandas/${id}`),
  abrir: (b: ComandaNova) => api.post<ComandaDetalhe>('/comandas', b),
  addItem: (id: number, b: ItemNovo) => api.post<ComandaDetalhe>(`/comandas/${id}/itens`, b),
  editarItem: (id: number, itemId: number, b: { quantidade?: number; observacao?: string }) =>
    api.patch<ComandaDetalhe>(`/comandas/${id}/itens/${itemId}`, b),
  removerItem: (id: number, itemId: number) => api.delete(`/comandas/${id}/itens/${itemId}`),
  /** Pode falhar com `estoque_insuficiente` ou `caixa_fechado`. */
  fechar: (id: number, pagamentos: PagamentoNovo[]) => api.post<ComandaDetalhe>(`/comandas/${id}/fechar`, { pagamentos }),
  cancelar: (id: number, motivo: string) => api.post<ComandaDetalhe>(`/comandas/${id}/cancelar`, { motivo }),
}
