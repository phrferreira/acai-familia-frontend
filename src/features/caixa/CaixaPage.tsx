import { useQuery } from '@tanstack/react-query'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageHeader } from '@/components/ui/PageHeader'
import { Spinner } from '@/components/ui/Spinner'
import { ApiError } from '@/lib/http'
import { formatarMoeda } from '@/lib/format'
import { caixaApi } from './api'

export default function CaixaPage() {
  const { data, isPending, error } = useQuery({ queryKey: ['caixa', 'atual'], queryFn: caixaApi.atual, retry: false })
  const semCaixa = error instanceof ApiError && error.status === 404

  return (
    <>
      <PageHeader titulo="Caixa" />
      {isPending && <Spinner />}
      {semCaixa && <EmptyState texto="Caixa fechado. TODO: formulário de abertura com troco inicial." />}
      {data && (
        <div className="card">
          <p>Troco inicial: <strong>{formatarMoeda(data.valor_abertura)}</strong></p>
          <p>Saldo em dinheiro: <strong>{formatarMoeda(data.saldo_dinheiro)}</strong></p>
          {/* TODO: sangria/suprimento, fechamento com conferência (mostra diferença), histórico. */}
        </div>
      )}
    </>
  )
}
