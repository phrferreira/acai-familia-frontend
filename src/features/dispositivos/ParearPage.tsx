import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { mensagemDeErro } from '@/lib/errors'
import { tokens } from '@/lib/tokens'
import { dispositivosApi } from './api'

/** Página aberta pelo celular ao ler o QR: /parear?c=<codigo>. Sem login. */
export default function ParearPage() {
  const [params] = useSearchParams()
  const codigo = params.get('c') ?? ''
  const nav = useNavigate()
  const [nome, setNome] = useState('')
  const [erro, setErro] = useState<string | null>(null)

  async function confirmar(e: FormEvent) {
    e.preventDefault()
    try {
      const { token } = await dispositivosApi.confirmar(codigo, nome || undefined)
      tokens.saveDevice(token) // só aparece uma vez
      nav('/m', { replace: true })
    } catch (err) {
      setErro(mensagemDeErro(err))
    }
  }

  if (!codigo) return <main className="login"><p>Código ausente. Leia o QR novamente.</p></main>
  return (
    <main className="login">
      <form className="card" onSubmit={confirmar}>
        <h1>Parear celular</h1>
        <label>Nome do aparelho (opcional)<input value={nome} onChange={(e) => setNome(e.target.value)} /></label>
        {erro && <p className="erro">{erro}</p>}
        <button className="btn primary">Confirmar</button>
      </form>
    </main>
  )
}
