export function Spinner({ texto = 'Carregando…' }: { texto?: string }) {
  return <p className="spinner" role="status">{texto}</p>
}
