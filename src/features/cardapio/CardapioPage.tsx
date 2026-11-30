import { PageHeader } from '@/components/ui/PageHeader'
import { EmptyState } from '@/components/ui/EmptyState'

export default function CardapioPage() {
  return (
    <>
      <PageHeader titulo="Cardápio" subtitulo="Categorias, tamanhos, adicionais e produtos" />
      <EmptyState texto="TODO: abas Categorias / Tamanhos / Adicionais / Produtos usando cardapioApi." />
    </>
  )
}
