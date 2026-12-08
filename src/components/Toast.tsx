import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { mensagemDeErro } from '@/lib/errors'

interface T { id: number; tipo: 'ok' | 'error'; texto: string }
interface Api { ok: (texto: string) => void; erro: (e: unknown) => void }

const Ctx = createContext<Api>({ ok: () => {}, erro: () => {} })
let seq = 0

export function ToastProvider({ children }: { children: ReactNode }) {
  const [itens, setItens] = useState<T[]>([])
  const push = useCallback((tipo: T['tipo'], texto: string) => {
    const id = ++seq
    setItens((l) => [...l, { id, tipo, texto }])
    setTimeout(() => setItens((l) => l.filter((x) => x.id !== id)), 5000)
  }, [])
  const api = useMemo<Api>(() => ({ ok: (t) => push('ok', t), erro: (e) => push('error', mensagemDeErro(e)) }), [push])
  return (
    <Ctx.Provider value={api}>
      {children}
      <div className="toasts" aria-live="polite">
        {itens.map((t) => <div key={t.id} className={`toast ${t.tipo === 'ok' ? 'success' : 'error'}`}>{t.texto}</div>)}
      </div>
    </Ctx.Provider>
  )
}

export const useToast = () => useContext(Ctx)
