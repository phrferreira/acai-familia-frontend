import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { PageHeader } from '@/components/ui/PageHeader'
import { conectarSse, type SseStatus } from '@/lib/sse'
import { BOT_SSE_PATH } from './api'

export default function BotPage() {
  const qc = useQueryClient()
  const [status, setStatus] = useState<SseStatus>('conectando')
  const [avisos, setAvisos] = useState<string[]>([])

  useEffect(() => {
    let primeira = true
    return conectarSse({
      path: BOT_SSE_PATH,
      auth: 'user',
      onStatus: (s) => {
        setStatus(s)
        // Ao (re)conectar, recarrega a lista: eventos perdidos durante a queda.
        if (s === 'conectado' && !primeira) void qc.invalidateQueries({ queryKey: ['comandas'] })
        if (s === 'conectado') primeira = false
      },
      onEvent: (e) => {
        setAvisos((a) => [`${new Date().toLocaleTimeString('pt-BR')} · ${e.event}`, ...a].slice(0, 20))
        void qc.invalidateQueries({ queryKey: ['comandas'] })
      },
    })
  }, [qc])

  return (
    <>
      <PageHeader titulo="Bot do WhatsApp" subtitulo={status === 'conectado' ? 'Tempo real ativo' : 'Reconectando…'} />
      <ul className="card">{avisos.length === 0 ? <li>Sem avisos.</li> : avisos.map((a) => <li key={a}>{a}</li>)}</ul>
      {/* TODO: status da fila, log de mensagens, conexão por QR code, lista de pedidos abertos (origem=whatsapp). */}
    </>
  )
}
