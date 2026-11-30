import type { Dinheiro } from '@/types/common'

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const formatarMoeda = (v: Dinheiro | number | null | undefined) =>
  v === null || v === undefined ? '—' : brl.format(Number(v))

export const formatarDataHora = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—'

export const formatarData = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString('pt-BR') : '—'

/** Valor digitado pelo usuário ("12,5") -> string decimal da API ("12.50"). */
export const paraDinheiroApi = (texto: string): Dinheiro =>
  Number(texto.replace(/\./g, '').replace(',', '.')).toFixed(2)
