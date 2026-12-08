import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '@/components/ui/PageHeader'
import { useToast } from '@/components/Toast'
import { Alert, Badge, Button, ConfirmModal, Painel, TextField } from '@/components/ui/kit'
import { mensagemDeErro } from '@/lib/errors'
import { api, buildUrl } from '@/lib/http'
import { PAPEIS } from '@/types/common'
import { useAuth } from './AuthContext'

function EstadoSistema() {
  const vivo = useQuery({ queryKey: ['sistema', 'health'], queryFn: () => api.get<{ status: string; versao?: string }>('/health', undefined, { auth: false }), retry: false })
  const pronto = useQuery({
    queryKey: ['sistema', 'ready'],
    retry: false,
    queryFn: async () => {
      // /ready devolve 503 + JSON com o que está fora: não tratar como exceção.
      const res = await fetch(buildUrl('/ready'))
      const itens = (await res.json().catch(() => ({}))) as Record<string, boolean>
      return { ok: res.ok, itens }
    },
  })
  return (
    <Painel titulo="Estado do sistema" acoes={<Button size="sm" variant="secondary" icon="refresh" onClick={() => { void vivo.refetch(); void pronto.refetch() }}>Verificar</Button>}>
      <div className="row">
        <span>API:</span>{' '}
        {vivo.isPending ? <Badge>verificando…</Badge> : vivo.isError ? <Badge tone="bad">fora do ar</Badge> : <Badge tone="ok">no ar{vivo.data?.versao ? ` · ${vivo.data.versao.slice(0, 7)}` : ''}</Badge>}
      </div>
      {pronto.data && (
        <div className="row">
          <span>Dependências:</span>
          {Object.entries(pronto.data.itens).map(([k, v]) => <Badge key={k} tone={v ? 'ok' : 'bad'}>{k}: {v ? 'ok' : 'fora'}</Badge>)}
          {!pronto.data.ok && Object.keys(pronto.data.itens).length === 0 && <Badge tone="bad">indisponível (503)</Badge>}
        </div>
      )}
    </Painel>
  )
}

export default function PerfilPage() {
  const { usuario, trocarSenha, logoutTodos } = useAuth()
  const toast = useToast()
  const [atual, setAtual] = useState('')
  const [nova, setNova] = useState('')
  const [confirma, setConfirma] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [sairTodos, setSairTodos] = useState(false)

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    setErro(null)
    if (nova !== confirma) return setErro('A confirmação não confere com a nova senha.')
    setEnviando(true)
    try {
      await trocarSenha(atual, nova)
      setAtual(''); setNova(''); setConfirma('')
      toast.ok('Senha alterada. Os outros dispositivos foram desconectados.')
    } catch (err) {
      setErro(mensagemDeErro(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <PageHeader titulo="Meu perfil" subtitulo={`${usuario?.nome} · ${PAPEIS.find((p) => p.id === usuario?.papel)?.nome} · ${usuario?.email}`} />
      <div className="grid cols-2">
        <Painel titulo="Alterar senha">
          <form className="stack" onSubmit={enviar}>
            <TextField label="Senha atual" type="password" autoComplete="current-password" value={atual} onChange={(e) => setAtual(e.target.value)} required />
            <TextField label="Nova senha" type="password" autoComplete="new-password" minLength={8} maxLength={128} hint="Mínimo de 8 caracteres." value={nova} onChange={(e) => setNova(e.target.value)} required />
            <TextField label="Confirmar nova senha" type="password" autoComplete="new-password" value={confirma} onChange={(e) => setConfirma(e.target.value)} required />
            {erro && <Alert tone="error">{erro}</Alert>}
            <div><Button type="submit" loading={enviando}>Salvar nova senha</Button></div>
          </form>
        </Painel>
        <div className="stack">
          <Painel titulo="Sessões">
            <p className="muted">Encerra a sessão em todos os computadores e celulares onde você entrou com este usuário, inclusive neste.</p>
            <div><Button variant="secondary" icon="logout" onClick={() => setSairTodos(true)}>Sair de todos os dispositivos</Button></div>
          </Painel>
          <EstadoSistema />
        </div>
      </div>
      {sairTodos && (
        <ConfirmModal titulo="Sair de todos os dispositivos?" texto="Você precisará entrar novamente em todos eles." confirmar="Sair de todos"
          onClose={() => setSairTodos(false)} onConfirm={() => void logoutTodos()} />
      )}
    </>
  )
}
