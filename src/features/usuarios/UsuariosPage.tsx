import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PageHeader } from '@/components/ui/PageHeader'
import { EmptyState } from '@/components/ui/EmptyState'
import { Spinner } from '@/components/ui/Spinner'
import { useToast } from '@/components/Toast'
import { Alert, Badge, Button, ConfirmModal, ErroConsulta, FormModal, Pager, Painel, SelectField, TextField } from '@/components/ui/kit'
import { useAuth } from '@/features/auth/AuthContext'
import type { Usuario } from '@/features/auth/api'
import { PAPEIS, type Papel } from '@/types/common'
import { usuariosApi } from './api'

const LIM = 15
const nomePapel = (p: Papel) => PAPEIS.find((x) => x.id === p)?.nome ?? p

function UsuarioModal({ usuario, eu, onClose }: { usuario?: Usuario; eu: boolean; onClose: () => void }) {
  const qc = useQueryClient()
  const toast = useToast()
  const [nome, setNome] = useState(usuario?.nome ?? '')
  const [email, setEmail] = useState(usuario?.email ?? '')
  const [papel, setPapel] = useState<Papel>(usuario?.papel ?? 'atendente')
  const [senha, setSenha] = useState('')
  const salvar = useMutation({
    mutationFn: () => {
      if (!usuario) return usuariosApi.criar({ nome: nome.trim(), email: email.trim(), senha, papel })
      // só envia o que mudou (a API rejeita corpo vazio)
      const b: { nome?: string; email?: string; papel?: Papel } = {}
      if (nome.trim() !== usuario.nome) b.nome = nome.trim()
      if (email.trim() !== usuario.email) b.email = email.trim()
      if (papel !== usuario.papel) b.papel = papel
      return usuariosApi.atualizar(usuario.id, b)
    },
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['usuarios'] }); toast.ok(usuario ? 'Usuário atualizado.' : 'Usuário criado.'); onClose() },
  })
  const mudou = !usuario || nome.trim() !== usuario.nome || email.trim() !== usuario.email || papel !== usuario.papel
  return (
    <FormModal titulo={usuario ? 'Editar usuário' : 'Novo usuário'} onClose={onClose} onSubmit={() => salvar.mutate()} enviando={salvar.isPending} erro={salvar.error}
      desabilitarEnviar={!mudou || nome.trim().length < 2 || !email.includes('@') || (!usuario && senha.length < 8)}>
      <TextField label="Nome" required minLength={2} maxLength={120} value={nome} onChange={(e) => setNome(e.target.value)} />
      <TextField label="E-mail" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      <SelectField label="Papel" value={papel} disabled={eu} onChange={(e) => setPapel(e.target.value as Papel)}
        hint={eu ? 'Você não pode rebaixar o próprio papel; peça a outro administrador.' : 'Define o que a pessoa vê e pode fazer.'}>
        {PAPEIS.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
      </SelectField>
      {!usuario && <TextField label="Senha inicial" type="password" required minLength={8} maxLength={128} autoComplete="new-password" hint="Mínimo de 8 caracteres. A pessoa pode trocar depois em Meu perfil." value={senha} onChange={(e) => setSenha(e.target.value)} />}
    </FormModal>
  )
}

function SenhaModal({ usuario, onClose }: { usuario: Usuario; onClose: () => void }) {
  const toast = useToast()
  const [nova, setNova] = useState('')
  const redefinir = useMutation({
    mutationFn: () => usuariosApi.redefinirSenha(usuario.id, nova),
    onSuccess: () => { toast.ok(`Senha de ${usuario.nome} redefinida.`); onClose() },
  })
  return (
    <FormModal titulo={`Redefinir senha · ${usuario.nome}`} enviar="Redefinir" onClose={onClose} onSubmit={() => redefinir.mutate()} enviando={redefinir.isPending} erro={redefinir.error} desabilitarEnviar={nova.length < 8}>
      <Alert tone="warn">As sessões abertas desta pessoa serão encerradas. Informe a nova senha a ela por um canal seguro.</Alert>
      <TextField label="Nova senha" type="password" required minLength={8} maxLength={128} autoComplete="new-password" value={nova} onChange={(e) => setNova(e.target.value)} hint="Mínimo de 8 caracteres." />
    </FormModal>
  )
}

export default function UsuariosPage() {
  const { usuario: logado, temPapel } = useAuth()
  const qc = useQueryClient()
  const toast = useToast()
  const ehAdmin = temPapel('admin')
  const [busca, setBusca] = useState('')
  const [offset, setOffset] = useState(0)
  const [modal, setModal] = useState<{ tipo: 'novo' | 'editar' | 'senha' | 'status'; u?: Usuario } | null>(null)

  const q = useQuery({
    queryKey: ['usuarios', busca, offset],
    queryFn: () => usuariosApi.listar({ q: busca.trim() || undefined, limit: LIM, offset }),
    placeholderData: (p) => p,
  })
  const alternar = useMutation({
    mutationFn: (u: Usuario) => (u.ativo ? usuariosApi.desativar(u.id) : usuariosApi.reativar(u.id)),
    onSuccess: (u) => { void qc.invalidateQueries({ queryKey: ['usuarios'] }); toast.ok(u.ativo ? 'Usuário reativado.' : 'Usuário desativado. Ele não consegue mais entrar.'); setModal(null) },
  })

  return (
    <>
      <PageHeader titulo="Usuários" subtitulo={ehAdmin ? 'Contas de acesso e papéis. Sempre deve existir ao menos um administrador ativo.' : 'Consulta das contas de acesso. Criar e alterar usuários é só do administrador.'}>
        {ehAdmin && <Button icon="plus" onClick={() => setModal({ tipo: 'novo' })}>Novo usuário</Button>}
      </PageHeader>
      <Painel>
        <div className="filters" style={{ maxWidth: 360 }}>
          <TextField label="Buscar" placeholder="Nome ou e-mail" value={busca} onChange={(e) => { setBusca(e.target.value); setOffset(0) }} />
        </div>
        {q.isPending ? <Spinner /> : q.isError ? <ErroConsulta erro={q.error} onRetry={() => void q.refetch()} /> : q.data.itens.length === 0 ? <EmptyState texto="Nenhum usuário encontrado" /> : (
          <div className="table-wrap"><table className="tbl">
            <thead><tr><th>Nome</th><th>E-mail</th><th>Papel</th><th>Situação</th>{ehAdmin && <th />}</tr></thead>
            <tbody>{q.data.itens.map((u) => {
              const eu = u.id === logado?.id
              return (
                <tr key={u.id} className={u.ativo ? '' : 'off'}>
                  <td><b>{u.nome}</b> {eu && <Badge tone="info">você</Badge>}</td><td>{u.email}</td>
                  <td><Badge tone={u.papel === 'admin' ? 'best' : 'muted'}>{nomePapel(u.papel)}</Badge></td>
                  <td>{u.ativo ? <Badge tone="ok">Ativo</Badge> : <Badge>Desativado</Badge>}</td>
                  {ehAdmin && <td><div className="actions">
                    <Button size="sm" variant="ghost" onClick={() => setModal({ tipo: 'editar', u })}>Editar</Button>
                    <Button size="sm" variant="ghost" onClick={() => setModal({ tipo: 'senha', u })}>Redefinir senha</Button>
                    <Button size="sm" variant="ghost" disabled={eu && u.ativo} title={eu ? 'Você não pode desativar a si mesmo' : undefined}
                      onClick={() => (u.ativo ? setModal({ tipo: 'status', u }) : alternar.mutate(u))}>{u.ativo ? 'Desativar' : 'Reativar'}</Button>
                  </div></td>}
                </tr>
              )
            })}</tbody>
          </table></div>
        )}
        {q.data && <Pager total={q.data.total} limit={LIM} offset={offset} onChange={setOffset} />}
      </Painel>

      {modal?.tipo === 'novo' && <UsuarioModal eu={false} onClose={() => setModal(null)} />}
      {modal?.tipo === 'editar' && <UsuarioModal usuario={modal.u} eu={modal.u!.id === logado?.id} onClose={() => setModal(null)} />}
      {modal?.tipo === 'senha' && <SenhaModal usuario={modal.u!} onClose={() => setModal(null)} />}
      {modal?.tipo === 'status' && (
        <ConfirmModal titulo="Desativar usuário?" perigo confirmar="Desativar" onClose={() => setModal(null)}
          texto={<><b>{modal.u!.nome}</b> não conseguirá mais entrar no sistema. Os registros dele continuam no histórico.</>}
          onConfirm={() => alternar.mutate(modal.u!)} enviando={alternar.isPending} erro={alternar.error} />
      )}
    </>
  )
}
