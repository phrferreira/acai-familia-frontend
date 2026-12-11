import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Alert, Button, TextField } from '@/components/ui/kit'
import { ApiError } from '@/lib/http'
import { mensagemDeErro } from '@/lib/errors'
import { useAuth } from './AuthContext'

export default function LoginPage() {
  const { login, usuario } = useAuth()
  const nav = useNavigate()
  const loc = useLocation()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [espera, setEspera] = useState(0) // segundos de bloqueio (429 + Retry-After)

  useEffect(() => {
    if (espera <= 0) return
    const t = setTimeout(() => setEspera((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [espera])

  if (usuario) return <Navigate to="/" replace />

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    setEnviando(true)
    try {
      await login(email.trim(), senha)
      nav((loc.state as { from?: string } | null)?.from ?? '/', { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.code === 'muitas_tentativas') setEspera(err.retryAfter ?? 60)
      setErro(mensagemDeErro(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="login">
      <form className="login-card" onSubmit={enviar}>
        <div className="brand" style={{ padding: 0 }}>
          <div className="brand-mark" aria-hidden="true">A</div>
          <span style={{ fontSize: 24 }}>Açaí Família</span>
        </div>
        <div className="login-head">
          <h1>Bem-vindo de volta</h1>
          <p>Entre com seu e-mail e senha para continuar.</p>
        </div>
        <TextField label="E-mail" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        <TextField label="Senha" type="password" autoComplete="current-password" placeholder="Sua senha" value={senha} onChange={(e) => setSenha(e.target.value)} required />
        {erro && <Alert tone="error">{espera > 0 ? `Muitas tentativas. Tente novamente em ${espera}s.` : erro}</Alert>}
        <Button type="submit" variant="primary" size="lg" full loading={enviando} disabled={espera > 0}>
          {espera > 0 ? `Aguarde ${espera}s` : 'Entrar'}
        </Button>
      </form>
    </main>
  )
}
