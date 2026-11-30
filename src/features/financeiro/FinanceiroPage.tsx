import { useQuery } from '@tanstack/react-query'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageHeader } from '@/components/ui/PageHeader'
import { Spinner } from '@/components/ui/Spinner'
import { formatarData, formatarMoeda } from '@/lib/format'
import { financeiroApi } from './api'

export default function FinanceiroPage() {
  const { data, isPending } = useQuery({ queryKey: ['lancamentos'], queryFn: () => financeiroApi.lancamentos({ limit: 50 }) })
  return (
    <>
      <PageHeader titulo="Financeiro" subtitulo="Contas a pagar e a receber" />
      {isPending && <Spinner />}
      {data && data.itens.length === 0 && <EmptyState texto="Nenhum lançamento." />}
      {data && data.itens.length > 0 && (
        <table className="tabela">
          <thead><tr><th>Descrição</th><th>Tipo</th><th>Vencimento</th><th>Valor</th><th>Status</th></tr></thead>
          <tbody>{data.itens.map((l) => (
            <tr key={l.id}><td>{l.descricao}</td><td>{l.tipo}</td><td>{formatarData(l.vencimento)}</td><td>{formatarMoeda(l.valor)}</td><td>{l.status}</td></tr>
          ))}</tbody>
        </table>
      )}
      {/* TODO: criar/editar lançamento, baixar, cancelar, categorias. */}
    </>
  )
}
