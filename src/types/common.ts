export type Papel = 'admin' | 'gerente' | 'atendente' | 'caixa'

/** Dinheiro trafega como string decimal com 2 casas (ex.: "12.50"). */
export type Dinheiro = string
/** Quantidade de estoque: string decimal com 3 casas. */
export type Quantidade = string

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

export const FORMAS: { id: FormaPagamento; nome: string }[] = [
  { id: 'dinheiro', nome: 'Dinheiro' },
  { id: 'pix', nome: 'Pix' },
  { id: 'cartao_debito', nome: 'Cartão de débito' },
  { id: 'cartao_credito', nome: 'Cartão de crédito' },
]

export const PAPEIS: { id: Papel; nome: string }[] = [
  { id: 'admin', nome: 'Administrador' },
  { id: 'gerente', nome: 'Gerente' },
  { id: 'atendente', nome: 'Atendente' },
  { id: 'caixa', nome: 'Caixa' },
]
