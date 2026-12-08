import { api, baixarArquivo } from '@/lib/http'
import type { Dinheiro, FormaPagamento, Quantidade } from '@/types/common'

export type Agrupamento = 'dia' | 'semana' | 'mes'
export interface Periodo { de: string; ate: string; dias: number }
export interface PeriodoQ { de?: string; ate?: string }
export interface Variacoes { faturamento: number | null; qtd_comandas: number | null; ticket_medio: number | null }

export interface VisaoGeral {
  vendas_hoje: {
    data: string; faturamento: Dinheiro; qtd_comandas: number; ticket_medio: Dinheiro
    mesmo_dia_semana_anterior: { data: string; faturamento: Dinheiro; qtd_comandas: number; ticket_medio: Dinheiro }
    variacao_pct: Variacoes
  }
  comandas_abertas: number
  caixa: { aberto: boolean; sessao_id: number | null; saldo_dinheiro: Dinheiro | null }
  estoque: { total_zerados: number; total_criticos: number }
  contas: { qtd_atrasadas_pagar: number; valor_atrasado_pagar: Dinheiro; qtd_atrasadas_receber: number; valor_atrasado_receber: Dinheiro; vence_hoje_pagar: Dinheiro }
}
export interface ResumoVendas {
  periodo: Periodo
  atual: { faturamento: Dinheiro; qtd_comandas: number; ticket_medio: Dinheiro; itens_vendidos: number; comandas_canceladas: number }
  anterior: { periodo: Periodo; faturamento: Dinheiro; qtd_comandas: number; ticket_medio: Dinheiro }
  variacao_pct: Variacoes
}
export interface SerieVendas {
  periodo: Periodo; agrupamento: Agrupamento
  pontos: { inicio: string; fim: string; faturamento: Dinheiro; qtd_comandas: number }[]
  total_faturamento: Dinheiro; total_comandas: number
}
export interface MaisVendidos { periodo: Periodo; itens: { produto_id: number; nome: string; quantidade: number; receita: Dinheiro; participacao_pct: number }[] }
export interface VendasPorForma { periodo: Periodo; total: Dinheiro; formas: { forma: FormaPagamento; valor: Dinheiro; qtd_pagamentos: number; participacao_pct: number }[] }
export interface VendasPorHora { periodo: Periodo; horas: { hora: number; qtd_comandas: number; faturamento: Dinheiro }[] }
export type NivelEstoque = 'zerado' | 'critico'
export interface EstoqueCritico {
  total_zerados: number; total_criticos: number; total: number; limit: number; offset: number
  itens: { insumo_id: number; nome: string; unidade: string; estoque_atual: Quantidade; estoque_minimo: Quantidade; deficit: Quantidade; cobertura_pct: number; nivel: NivelEstoque }[]
}
export interface FluxoCaixa {
  periodo: Periodo; agrupamento: Agrupamento
  realizado: { inicio: string; fim: string; entradas_vendas: Dinheiro; entradas_outras: Dinheiro; saidas: Dinheiro; saldo_periodo: Dinheiro; saldo_acumulado: Dinheiro }[]
  resultado: { entradas_vendas: Dinheiro; entradas_outras: Dinheiro; saidas: Dinheiro; resultado: Dinheiro }
  saidas_por_categoria: { categoria: string; valor: Dinheiro; participacao_pct: number }[]
  projecao: { inicio: string; fim: string; a_receber: Dinheiro; a_pagar: Dinheiro }[] | null
}
interface Posicao { total_pendente: Dinheiro; qtd_pendente: number; total_atrasado: Dinheiro; qtd_atrasado: number; vence_hoje: { valor: Dinheiro; qtd: number }; vence_em_7_dias: { valor: Dinheiro; qtd: number } }
export interface Contas {
  hoje: string; pagar: Posicao; receber: Posicao
  proximos_vencimentos: { id: number; tipo: 'pagar' | 'receber'; descricao: string; valor: Dinheiro; vencimento: string; atrasado: boolean }[]
}

export type TipoRelatorio = 'vendas' | 'mais-vendidos' | 'formas-pagamento' | 'vendas-por-hora' | 'estoque-critico' | 'fluxo-caixa'

export const dashboardApi = {
  visaoGeral: () => api.get<VisaoGeral>('/dashboard/visao-geral'),
  resumo: (q: PeriodoQ) => api.get<ResumoVendas>('/dashboard/vendas/resumo', { ...q }),
  serie: (q: PeriodoQ & { agrupamento: Agrupamento }) => api.get<SerieVendas>('/dashboard/vendas/serie', { ...q }),
  maisVendidos: (q: PeriodoQ & { limite?: number; ordenar_por?: 'quantidade' | 'receita' }) => api.get<MaisVendidos>('/dashboard/vendas/mais-vendidos', { ...q }),
  porForma: (q: PeriodoQ) => api.get<VendasPorForma>('/dashboard/vendas/por-forma-pagamento', { ...q }),
  porHora: (q: PeriodoQ) => api.get<VendasPorHora>('/dashboard/vendas/por-hora', { ...q }),
  estoqueCritico: (q?: { limit?: number; offset?: number; nivel?: NivelEstoque }) => api.get<EstoqueCritico>('/dashboard/estoque/critico', { ...q }),
  fluxoCaixa: (q: PeriodoQ & { agrupamento: Agrupamento; incluir_projecao?: boolean }) => api.get<FluxoCaixa>('/dashboard/financeiro/fluxo-caixa', { ...q }),
  contas: () => api.get<Contas>('/dashboard/financeiro/contas'),
  exportar: (relatorio: TipoRelatorio, formato: 'csv' | 'pdf', q: PeriodoQ & { agrupamento?: Agrupamento; incluir_projecao?: boolean; ordenar_por?: string; limite?: number }) =>
    baixarArquivo(`/dashboard/exportar/${relatorio}`, { ...q, formato }, `${relatorio}.${formato}`),
}
