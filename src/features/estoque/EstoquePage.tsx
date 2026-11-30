import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '@/components/ui/PageHeader'
import { Spinner } from '@/components/ui/Spinner'
import { EmptyState } from '@/components/ui/EmptyState'
import { estoqueApi } from './api'

export default function EstoquePage() {
  const { data, isPending } = useQuery({ queryKey: ['insumos'], queryFn: () => estoqueApi.insumos({ limit: 100 }) })
  return (
    <>
      <PageHeader titulo="Estoque" subtitulo="Insumos, movimentações e ficha técnica" />
      {isPending && <Spinner />}
      {data && data.itens.length === 0 && <EmptyState texto="Nenhum insumo cadastrado." />}
      {data && data.itens.length > 0 && (
        <table className="tabela">
          <thead><tr><th>Insumo</th><th>Atual</th><th>Mínimo</th></tr></thead>
          <tbody>{data.itens.map((i) => (
            <tr key={i.id}><td>{i.nome}</td><td>{i.quantidade_atual} {i.unidade}</td><td>{i.estoque_minimo}</td></tr>
          ))}</tbody>
        </table>
      )}
      {/* TODO: movimentações, alertas, ficha técnica. */}
    </>
  )
}
