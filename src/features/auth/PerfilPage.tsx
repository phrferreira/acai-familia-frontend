import { useState, type FormEvent } from 'react'
import { PageHeader } from '@/components/ui/PageHeader'
import { mensagemDeErro } from '@/lib/errors'
import { useAuth } from './AuthContext'

export default function PerfilPage() {
  const { usuario, trocarSenha, logoutTodos } = useAuth()
  const [atual, setAtual] = useState('')
  const [nova, setNova] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    try {
      await trocarSenha(atual, nova)
      setAtual(''); setNova('')
      setMsg({ ok: true, texto: 'Senha alterada.' })
    } catch (err) {
      setMsg({ ok: false, texto: mensagemDeErro(err) })
    }
  }

  return (
    <>
      <PageHeader titulo="Meu perfil" subtitulo={`${usuario?.nome} · ${usuario?.papel}`} />
      <form className="card form" onSubmit={enviar}>
        <h2>Alterar senha</h2>
        <label>Senha atual<input type="password" value={atual} onChange={(e) => setAtual(e.target.value)} required /></label>
        <label>Nova senha (mín. 8)<input type="password" minLength={8} value={nova} onChange={(e) => setNova(e.target.value)} required /></label>
        {msg && <p className={msg.ok ? 'ok' : 'erro'}>{msg.texto}</p>}
        <button className="btn primary">Salvar</button>
      </form>
      <div className="card">
        <h2>Sessões</h2>
        <button className="btn" onClick={() => void logoutTodos()}>Sair de todos os dispositivos</button>
      </div>
    </>
  )
}
