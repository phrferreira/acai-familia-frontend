import type { Dinheiro } from '@/types/common'

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const formatarMoeda = (v: Dinheiro | number | null | undefined) =>
  v === null || v === undefined ? '—' : brl.format(Number(v))

export const formatarDataHora = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—'

export const formatarHora = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '—'

/** Data "AAAA-MM-DD" (sem fuso) ou ISO completo -> dd/mm/aaaa. */
export const formatarData = (iso: string | null | undefined) => {
  if (!iso) return '—'
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  return m ? `${m[3]}/${m[2]}/${m[1]}` : new Date(iso).toLocaleDateString('pt-BR')
}

/** Quantidade de estoque (até 3 casas) no padrão pt-BR. */
export const formatarQuantidade = (v: string | number | null | undefined) =>
  v === null || v === undefined ? '—' : Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 3 })

export const formatarPct = (v: number | null | undefined, casas = 1) =>
  v === null || v === undefined ? '—' : `${v.toLocaleString('pt-BR', { maximumFractionDigits: casas })}%`

/** "12,5" / "1.234,50" / "12.5" -> número. NaN se inválido. */
export function lerNumero(texto: string): number {
  const t = texto.trim()
  if (!t) return NaN
  const normal = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t
  return /^\d+(\.\d+)?$/.test(normal) ? Number(normal) : NaN
}

/** Valor digitado pelo usuário -> string decimal da API com 2 casas ("12.50"). */
export const paraDinheiroApi = (texto: string): Dinheiro => lerNumero(texto).toFixed(2)
/** Quantidade de estoque -> 3 casas ("1.500"). */
export const paraQuantidadeApi = (texto: string): string => lerNumero(texto).toFixed(3)

/** Número da API ("12.50") -> texto editável pt-BR ("12,50"). */
export const dinheiroParaCampo = (v: string | number | null | undefined) =>
  v === null || v === undefined ? '' : Number(v).toFixed(2).replace('.', ',')
export const quantidadeParaCampo = (v: string | number | null | undefined) =>
  v === null || v === undefined ? '' : String(Number(v)).replace('.', ',')

/** Soma em centavos para evitar erro de ponto flutuante. */
export const centavos = (v: string | number): number => Math.round(Number(v) * 100)
export const deCentavos = (c: number): string => (c / 100).toFixed(2)

/* ---------- datas ---------- */
const pad = (n: number) => String(n).padStart(2, '0')
/** Date -> "AAAA-MM-DD" no fuso local. */
export const isoData = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const hoje = () => isoData(new Date())
export const somarDias = (iso: string, dias: number) => {
  const [a, m, d] = iso.split('-').map(Number)
  return isoData(new Date(a, m - 1, d + dias))
}
export const primeiroDiaDoMes = (iso = hoje()) => `${iso.slice(0, 8)}01`
/** "AAAA-MM-DD" -> ISO datetime do início do dia local (para filtros `de`). */
export const inicioDoDia = (iso: string) => new Date(`${iso}T00:00:00`).toISOString()
/** "AAAA-MM-DD" -> ISO datetime do fim do dia local (para filtros `ate`). */
export const fimDoDia = (iso: string) => new Date(`${iso}T23:59:59.999`).toISOString()
export const diasEntre = (de: string, ate: string) =>
  Math.round((new Date(`${ate}T00:00:00`).getTime() - new Date(`${de}T00:00:00`).getTime()) / 86_400_000) + 1

export const iniciais = (nome: string) =>
  nome.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('')

export const ROTULO_FORMA: Record<string, string> = {
  dinheiro: 'Dinheiro', pix: 'Pix', cartao_debito: 'Cartão de débito', cartao_credito: 'Cartão de crédito',
}
