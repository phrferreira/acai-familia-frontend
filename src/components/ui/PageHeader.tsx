import type { ReactNode } from 'react'

export function PageHeader({ titulo, subtitulo, children }: { titulo: string; subtitulo?: string; children?: ReactNode }) {
  return (
    <header className="page-header">
      <div><h1>{titulo}</h1>{subtitulo && <p className="muted">{subtitulo}</p>}</div>
      {children && <div className="row">{children}</div>}
    </header>
  )
}
