import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '@/components/ui/PageHeader'
import { Spinner } from '@/components/ui/Spinner'
import { mensagemDeErro } from '@/lib/errors'
import { dashboardApi } from './api'

export default function DashboardPage() {
  const { data, isPending, error } = useQuery({ queryKey: ['dashboard', 'visao-geral'], queryFn: () => dashboardApi.visaoGeral() })
  return (
    <>
      <PageHeader titulo="Dashboard" />
      {isPending && <Spinner />}
      {error && <p className="erro">{mensagemDeErro(error)}</p>}
      {/* TODO: cards e gráficos (instale uma lib, ex.: recharts) a partir dos endpoints de dashboardApi. */}
      {data !== undefined && <pre className="card">{JSON.stringify(data, null, 2)}</pre>}
    </>
  )
}
