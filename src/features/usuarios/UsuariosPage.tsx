import { useQuery } from '@tanstack/react-query'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageHeader } from '@/components/ui/PageHeader'
import { Spinner } from '@/components/ui/Spinner'
import { mensagemDeErro } from '@/lib/errors'
import { usuariosApi } from './api'

export default function UsuariosPage() {
  const { data, isPending, error } = useQuery({ queryKey: ['usuarios'], queryFn: () => usuariosApi.listar({ limit: 100 }) })

  return (
    <>
      <PageHeader titulo="Usuários" />
      {isPending && <Spinner />}
      {error && <p className="erro">{mensagemDeErro(error)}</p>}
      {data && data.itens.length === 0 && <EmptyState texto="Nenhum usuário." />}
      {data && data.itens.length > 0 && (
        <table className="tabela">
          <thead><tr><th>Nome</th><th>E-mail</th><th>Papel</th><th>Status</th></tr></thead>
          <tbody>
            {data.itens.map((u) => (
              <tr key={u.id}><td>{u.nome}</td><td>{u.email}</td><td>{u.papel}</td><td>{u.ativo ? 'Ativo' : 'Inativo'}</td></tr>
            ))}
          </tbody>
        </table>
      )}
      {/* TODO: formulário de criação/edição, desativar/reativar, redefinir senha. */}
    </>
  )
}
