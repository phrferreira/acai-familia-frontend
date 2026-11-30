import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '@/lib/http'
import { conectarSse, type SseStatus } from '@/lib/sse'
import { tokens } from '@/lib/tokens'
import { DEVICE_SSE_PATH, dispositivosApi } from './api'

// Converte a chave VAPID (base64url) para o formato do pushManager.
function vapid(b64: string): Uint8Array<ArrayBuffer> {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4)
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  const out = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

/** PWA do celular: pedidos abertos (só leitura) + avisos em tempo real + push. */
export default function MobilePedidosPage() {
  const [pedidos, setPedidos] = useState<unknown[]>([])
  const [status, setStatus] = useState<SseStatus>('conectando')
  const [revogado, setRevogado] = useState(!tokens.device())

  const carregar = useCallback(async () => {
    try { setPedidos(await dispositivosApi.comandasAbertas()) }
    catch (e) { if (e instanceof ApiError && e.status === 401) { tokens.clearDevice(); setRevogado(true) } }
  }, [])

  useEffect(() => {
    if (revogado) return
    return conectarSse({
      path: DEVICE_SSE_PATH,
      auth: 'device',
      onStatus: (s) => {
        setStatus(s)
        if (s === 'conectado') void carregar() // recarrega ao (re)conectar
      },
      onEvent: () => void carregar(),
    })
  }, [revogado, carregar])

  async function ativarPush() {
    const { chave_publica } = await dispositivosApi.chavePush()
    if (!chave_publica) return alert('Push indisponível; use apenas a tela aberta.')
    const reg = await navigator.serviceWorker.register('/sw.js')
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: vapid(chave_publica) })
    await dispositivosApi.ligarPush(sub.toJSON())
  }

  if (revogado) return <main className="login"><p>Celular não pareado. Leia um novo QR no PC (aba Celulares).</p><Link to="/login">Ir para o login</Link></main>

  return (
    <main className="mobile">
      <h1>Pedidos abertos</h1>
      {status !== 'conectado' && <p className="aviso">Reconectando…</p>}
      <button className="btn" onClick={() => void ativarPush()}>Ativar avisos com a tela bloqueada</button>
      {pedidos.length === 0 ? <p>Nenhum pedido aberto.</p> : <ul>{pedidos.map((p, i) => <li key={i} className="card"><pre>{JSON.stringify(p, null, 2)}</pre></li>)}</ul>}
    </main>
  )
}
