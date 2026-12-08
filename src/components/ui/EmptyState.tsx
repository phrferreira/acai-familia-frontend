import type { ReactNode } from 'react'

export function EmptyState({ texto, detalhe, children }: { texto: string; detalhe?: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <b>{texto}</b>
      {detalhe && <span>{detalhe}</span>}
      {children}
    </div>
  )
}
