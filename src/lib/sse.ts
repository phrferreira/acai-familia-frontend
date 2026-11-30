import { authHeader, buildUrl } from './http'

export type SseStatus = 'conectando' | 'conectado' | 'reconectando'

export interface SseEvent {
  event: string
  data: string
}

interface Options {
  path: string
  auth: 'user' | 'device'
  onEvent: (e: SseEvent) => void
  onStatus?: (s: SseStatus) => void
}

/**
 * SSE via fetch + stream (EventSource não aceita o header Bearer).
 * Reconecta sozinho com backoff. Ao voltar de uma queda, `onStatus('conectado')`
 * dispara de novo: use isso para recarregar a lista (o evento é só um aviso).
 * Retorna uma função para encerrar.
 */
export function conectarSse({ path, auth, onEvent, onStatus }: Options): () => void {
  const ctrl = new AbortController()
  let tentativa = 0

  const loop = async () => {
    while (!ctrl.signal.aborted) {
      onStatus?.(tentativa === 0 ? 'conectando' : 'reconectando')
      try {
        const res = await fetch(buildUrl(path), {
          headers: { Accept: 'text/event-stream', ...authHeader(auth) },
          signal: ctrl.signal,
        })
        if (!res.ok || !res.body) throw new Error(`SSE ${res.status}`)
        tentativa = 0
        onStatus?.('conectado')

        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
        let buf = ''
        for (;;) {
          const { value, done } = await reader.read()
          if (done) break
          buf += value
          let i: number
          while ((i = buf.indexOf('\n\n')) >= 0) {
            const bloco = buf.slice(0, i)
            buf = buf.slice(i + 2)
            let event = 'message'
            const data: string[] = []
            for (const linha of bloco.split('\n')) {
              if (linha.startsWith('event:')) event = linha.slice(6).trim()
              else if (linha.startsWith('data:')) data.push(linha.slice(5).trimStart())
            }
            if (data.length) onEvent({ event, data: data.join('\n') })
          }
        }
      } catch {
        if (ctrl.signal.aborted) return
      }
      tentativa += 1
      await new Promise((r) => setTimeout(r, Math.min(1000 * 2 ** tentativa, 15000)))
    }
  }
  void loop()
  return () => ctrl.abort()
}
