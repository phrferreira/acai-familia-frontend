import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return <main className="login"><h1>404</h1><p>Página não encontrada.</p><Link to="/">Voltar</Link></main>
}
