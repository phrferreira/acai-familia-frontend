import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, FormModal, IconButton, MoneyField, SelectField } from '@/components/ui/kit'
import { Spinner } from '@/components/ui/Spinner'
import { useToast } from '@/components/Toast'
import { lerNumero, paraQuantidadeApi, quantidadeParaCampo } from '@/lib/format'
import { estoqueApi, type ItemFicha } from './api'

export type AlvoFicha =
  | { tipo: 'produto'; produtoId: number; tamanhoId: number; titulo: string }
  | { tipo: 'adicional'; adicionalId: number; titulo: string }

interface Linha { insumoId: string; qtd: string }

/** Ficha técnica (receita): quanto de cada insumo sai do estoque ao fechar a comanda. */
export function FichaTecnicaModal({ alvo, onClose }: { alvo: AlvoFicha; onClose: () => void }) {
  const qc = useQueryClient()
  const toast = useToast()
  const chave = alvo.tipo === 'produto' ? ['ficha', 'produto', alvo.produtoId, alvo.tamanhoId] : ['ficha', 'adicional', alvo.adicionalId]
  const ficha = useQuery({
    queryKey: chave,
    queryFn: () => (alvo.tipo === 'produto' ? estoqueApi.fichaProduto(alvo.produtoId, alvo.tamanhoId) : estoqueApi.fichaAdicional(alvo.adicionalId)),
  })
  const insumos = useQuery({ queryKey: ['estoque', 'insumos', 'todos-ativos'], queryFn: () => estoqueApi.todosInsumos(true) })
  const [linhas, setLinhas] = useState<Linha[] | null>(null)

  useEffect(() => {
    if (ficha.data && linhas === null) setLinhas(ficha.data.itens.map((i) => ({ insumoId: String(i.insumo_id), qtd: quantidadeParaCampo(i.quantidade) })))
  }, [ficha.data, linhas])

  const salvar = useMutation({
    mutationFn: () => {
      const itens: ItemFicha[] = (linhas ?? []).map((l) => ({ insumo_id: Number(l.insumoId), quantidade: paraQuantidadeApi(l.qtd) }))
      return alvo.tipo === 'produto' ? estoqueApi.salvarFichaProduto(alvo.produtoId, alvo.tamanhoId, itens) : estoqueApi.salvarFichaAdicional(alvo.adicionalId, itens)
    },
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['ficha'] }); toast.ok('Ficha técnica salva.'); onClose() },
  })

  const usados = new Set((linhas ?? []).map((l) => l.insumoId))
  const invalida = (linhas ?? []).some((l) => !l.insumoId || !(lerNumero(l.qtd) > 0))
  const mapa = new Map((insumos.data ?? []).map((i) => [String(i.id), i]))
  const set = (i: number, p: Partial<Linha>) => setLinhas((l) => (l ?? []).map((x, j) => (j === i ? { ...x, ...p } : x)))

  return (
    <FormModal titulo={`Ficha técnica · ${alvo.titulo}`} size="wide" onClose={onClose} onSubmit={() => salvar.mutate()} enviando={salvar.isPending} erro={salvar.error}
      desabilitarEnviar={linhas === null || invalida}>
      {ficha.isPending || insumos.isPending || linhas === null ? <Spinner /> : (
        <>
          <p className="muted">Informe quanto de cada insumo é usado em <b>1 unidade</b>. Ao fechar a comanda o estoque baixa sozinho. Sem ficha, o item fecha sem baixar estoque.</p>
          {linhas.length === 0 && <Alert tone="warn">Esta ficha está vazia: este item não baixa nenhum insumo.</Alert>}
          {linhas.map((l, i) => {
            const ins = mapa.get(l.insumoId)
            return (
              <div key={i} className="row" style={{ alignItems: 'flex-end', flexWrap: 'nowrap' }}>
                <SelectField className="grow" label="Insumo" value={l.insumoId} onChange={(e) => set(i, { insumoId: e.target.value })}>
                  <option value="">Selecione…</option>
                  {(insumos.data ?? []).filter((x) => x.id === Number(l.insumoId) || !usados.has(String(x.id))).map((x) => <option key={x.id} value={x.id}>{x.nome} ({x.unidade})</option>)}
                </SelectField>
                <MoneyField label={`Quantidade${ins ? ` (${ins.unidade})` : ''}`} value={l.qtd} onChange={(v) => set(i, { qtd: v })} placeholder="0,000" />
                <IconButton icon="trash" label="Remover insumo" onClick={() => setLinhas((x) => (x ?? []).filter((_, j) => j !== i))} />
              </div>
            )
          })}
          <div><Button variant="secondary" size="sm" icon="plus" onClick={() => setLinhas((l) => [...(l ?? []), { insumoId: '', qtd: '' }])}>Adicionar insumo</Button></div>
        </>
      )}
    </FormModal>
  )
}
