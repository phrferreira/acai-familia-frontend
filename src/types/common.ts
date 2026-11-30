export type Papel = 'admin' | 'gerente' | 'atendente' | 'caixa'

/** Dinheiro trafega como string decimal com 2 casas (ex.: "12.50"). */
export type Dinheiro = string

export interface Pagina<T> {
  itens: T[]
  total: number
  limit: number
  offset: number
}

export interface PaginacaoQuery {
  limit?: number
  offset?: number
}

export interface PeriodoQuery {
  de?: string
  ate?: string
}

export type FormaPagamento = 'dinheiro' | 'pix' | 'cartao_debito' | 'cartao_credito'
export type OrigemComanda = 'balcao' | 'whatsapp'
export type StatusComanda = 'aberta' | 'fechada' | 'cancelada'
