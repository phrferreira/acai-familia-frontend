import { api } from '@/lib/http'
import type { PeriodoQuery } from '@/types/common'

// Os formatos exatos estão em app/interfaces/http/schemas/dashboard.py do backend.
// Tipados como unknown até você refinar; todos aceitam ?de=&ate=.
const get = <T = unknown>(p: string, q?: PeriodoQuery) => api.get<T>(`/dashboard${p}`, { ...q })

export const dashboardApi = {
  visaoGeral: (q?: PeriodoQuery) => get('/visao-geral', q),
  vendasResumo: (q?: PeriodoQuery) => get('/vendas/resumo', q),
  vendasSerie: (q?: PeriodoQuery) => get('/vendas/serie', q),
  maisVendidos: (q?: PeriodoQuery) => get('/vendas/mais-vendidos', q),
  vendasPorForma: (q?: PeriodoQuery) => get('/vendas/por-forma-pagamento', q),
  vendasPorHora: (q?: PeriodoQuery) => get('/vendas/por-hora', q),
  estoqueCritico: () => get('/estoque/critico'),
  fluxoCaixa: (q?: PeriodoQuery) => get('/financeiro/fluxo-caixa', q),
  contas: (q?: PeriodoQuery) => get('/financeiro/contas', q),
}
