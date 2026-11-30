import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageHeader } from '@/components/ui/PageHeader'
import { Spinner } from '@/components/ui/Spinner'
import { mensagemDeErro } from '@/lib/errors'
import { formatarDataHora, formatarMoeda } from '@/lib/format'
import type { StatusComanda } from '@/types/common'
import { comandasApi } from './api'

export default function ComandasPage() {
  const [status, setStatus] = useState<StatusComanda | ''>('aberta')
  const { data, isPending, error } = useQuery({
    queryKey: ['comandas', { status }],
    queryFn: () => comandasApi.listar({ status: status || undefined, limit: 50 }),
  })

  return (
    <>
      <PageHeader titulo="Comandas">
        <select value={status} onChange={(e) => setStatus(e.target.value as StatusComanda | '')}>
          <option value="">Todas</option>
          <option value="aberta">Abertas</option>
          <option value="fechada">Fechadas</option>
          <option value="cancelada">Canceladas</option>
        </select>
      </PageHeader>
      {isPending && <Spinner />}
      {error && <p className="erro">{mensagemDeErro(error)}</p>}
      {data && data.itens.length === 0 && <EmptyState texto="Nenhuma comanda encontrada." />}
      {data && data.itens.length > 0 && (
        <table className="tabela">
          <thead><tr><th>#</th><th>Cliente</th><th>Origem</th><th>Itens</th><th>Total</th><th>Aberta em</th></tr></thead>
          <tbody>{data.itens.map((c) => (
            <tr key={c.id}>
              <td>{c.id}</td><td>{c.cliente_nome}</td><td>{c.origem}</td>
              <td>{c.quantidade_itens}</td><td>{formatarMoeda(c.total)}</td><td>{formatarDataHora(c.aberta_em)}</td>
            </tr>
          ))}</tbody>
        </table>
      )}
      {/* TODO: nova comanda, tela de atendimento (itens/adicionais), fechar com pagamentos, cancelar com motivo. */}
    </>
  )
}
