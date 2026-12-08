import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Badge, Button, Modal, TextAreaField, TextField } from '@/components/ui/kit'
import { mensagemDeErro } from '@/lib/errors'
import { centavos, deCentavos, formatarMoeda } from '@/lib/format'
import { cardapioApi } from '@/features/cardapio/api'
import { comandasApi } from './api'

const MAX_ADICIONAIS = 20

/** Lança um item na comanda: produto, tamanho, quantidade, adicionais e observação. O preço vem do cardápio. */
export function LancarItemModal({ comandaId, onClose }: { comandaId: number; onClose: () => void }) {
  const qc = useQueryClient()
  const opts = { staleTime: 60_000 }
  const produtos = useQuery({ queryKey: ['cardapio', 'produtos', 'ativos'], queryFn: () => cardapioApi.produtos.todos(true), ...opts })
  const categorias = useQuery({ queryKey: ['cardapio', 'categorias', 'ativas'], queryFn: () => cardapioApi.categorias.todas(true), ...opts })
  const tamanhos = useQuery({ queryKey: ['cardapio', 'tamanhos', 'ativos'], queryFn: () => cardapioApi.tamanhos.todos(true), ...opts })
  const adicionais = useQuery({ queryKey: ['cardapio', 'adicionais', 'ativos'], queryFn: () => cardapioApi.adicionais.todos(true), ...opts })

  const [cat, setCat] = useState<number | null>(null)
  const [busca, setBusca] = useState('')
  const [produtoId, setProdutoId] = useState<number | null>(null)
  const [tamanhoId, setTamanhoId] = useState<number | null>(null)
  const [qtd, setQtd] = useState(1)
  const [extras, setExtras] = useState<Record<number, number>>({})
  const [obs, setObs] = useState('')
  const [lancados, setLancados] = useState(0)

  const produto = produtos.data?.find((p) => p.id === produtoId)
  const tamanhosDoProduto = useMemo(
    () => (tamanhos.data ?? []).filter((t) => produto?.precos.some((p) => p.tamanho_id === t.id)),
    [tamanhos.data, produto],
  )
  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase()
    return (produtos.data ?? []).filter((p) => (cat === null || p.categoria_id === cat) && (!q || p.nome.toLowerCase().includes(q)))
  }, [produtos.data, cat, busca])

  const preco = produto?.precos.find((p) => p.tamanho_id === tamanhoId)?.preco
  const subtotal = useMemo(() => {
    if (preco === undefined) return null
    const ad = Object.entries(extras).reduce((s, [id, q]) => s + centavos(adicionais.data?.find((a) => a.id === Number(id))?.preco ?? 0) * q, 0)
    return (centavos(preco) + ad) * qtd
  }, [preco, extras, qtd, adicionais.data])
  const qtdExtras = Object.values(extras).filter((q) => q > 0).length

  const lancar = useMutation({
    mutationFn: () => comandasApi.addItem(comandaId, {
      produto_id: produtoId!, tamanho_id: tamanhoId!, quantidade: qtd,
      adicionais: Object.entries(extras).filter(([, q]) => q > 0).map(([id, q]) => ({ adicional_id: Number(id), quantidade: q })),
      observacao: obs.trim() || undefined,
    }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['comandas'] }) },
  })

  function limpar() {
    setProdutoId(null); setTamanhoId(null); setQtd(1); setExtras({}); setObs('')
    lancar.reset()
  }

  async function enviar(fechar: boolean) {
    await lancar.mutateAsync()
    setLancados((n) => n + 1)
    if (fechar) onClose(); else limpar()
  }

  const carregando = produtos.isPending || tamanhos.isPending || adicionais.isPending || categorias.isPending
  const erroCarga = produtos.error ?? tamanhos.error ?? adicionais.error ?? categorias.error
  const pronto = produtoId !== null && tamanhoId !== null

  function setExtra(id: number, delta: number) {
    setExtras((e) => {
      const novo = Math.max(0, Math.min(99, (e[id] ?? 0) + delta))
      if (delta > 0 && !(e[id] > 0) && qtdExtras >= MAX_ADICIONAIS) return e
      return { ...e, [id]: novo }
    })
  }

  return (
    <Modal titulo="Lançar item" size="wide" onClose={onClose}
      footer={<>
        {lancados > 0 && <span className="muted small" style={{ marginRight: 'auto' }}>{lancados} item(ns) lançado(s)</span>}
        <Button variant="ghost" onClick={onClose}>{lancados > 0 ? 'Concluir' : 'Cancelar'}</Button>
        <Button variant="secondary" disabled={!pronto} loading={lancar.isPending} onClick={() => void enviar(false)}>Lançar e adicionar outro</Button>
        <Button disabled={!pronto} loading={lancar.isPending} icon="check" onClick={() => void enviar(true)}>Lançar item</Button>
      </>}>
      {lancar.error && <Alert tone="error">{mensagemDeErro(lancar.error)}</Alert>}
      {erroCarga && <Alert tone="error">{mensagemDeErro(erroCarga)}</Alert>}
      {carregando && !erroCarga && <p className="muted">Carregando cardápio…</p>}

      {!carregando && !erroCarga && (
        <>
          <div className="stack-sm">
            <span className="field-label">1. Produto</span>
            <div className="row">
              <div className="chips grow">
                <button type="button" className="chip" aria-pressed={cat === null} onClick={() => setCat(null)}>Todos</button>
                {categorias.data?.map((c) => <button key={c.id} type="button" className="chip" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.nome}</button>)}
              </div>
              <TextField label="Buscar" className="" placeholder="Nome do produto" value={busca} onChange={(e) => setBusca(e.target.value)} style={{ minWidth: 180 }} />
            </div>
            {lista.length === 0 ? <p className="muted">Nenhum produto ativo encontrado.</p> : (
              <div className="picker" role="group" aria-label="Produtos">
                {lista.map((p) => (
                  <button key={p.id} type="button" className="pick" aria-pressed={p.id === produtoId}
                    onClick={() => { setProdutoId(p.id); setTamanhoId(p.precos.length === 1 ? p.precos[0].tamanho_id : null) }}>
                    <b>{p.nome}</b>
                    <span className="muted small">{p.precos.length ? `a partir de ${formatarMoeda(Math.min(...p.precos.map((x) => Number(x.preco))))}` : 'sem preço definido'}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {produto && (
            <div className="stack-sm">
              <span className="field-label">2. Tamanho</span>
              {tamanhosDoProduto.length === 0 ? <Alert tone="warn">Este produto não tem preço definido para nenhum tamanho ativo. Defina em Cardápio.</Alert> : (
                <div className="chips" role="group" aria-label="Tamanhos">
                  {tamanhosDoProduto.map((t) => (
                    <button key={t.id} type="button" className="chip" aria-pressed={t.id === tamanhoId} onClick={() => setTamanhoId(t.id)}>
                      {t.nome} · {formatarMoeda(produto.precos.find((p) => p.tamanho_id === t.id)?.preco)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {pronto && (
            <>
              <div className="row between">
                <span className="field-label">3. Quantidade</span>
                <div className="stepper" role="group" aria-label="Quantidade">
                  <button type="button" aria-label="Diminuir" disabled={qtd <= 1} onClick={() => setQtd((q) => q - 1)}>−</button>
                  <span aria-live="polite">{qtd}</span>
                  <button type="button" aria-label="Aumentar" disabled={qtd >= 99} onClick={() => setQtd((q) => q + 1)}>+</button>
                </div>
              </div>

              {(adicionais.data?.length ?? 0) > 0 && (
                <div className="stack-sm">
                  <span className="field-label">4. Adicionais <span className="muted small">(opcional, até {MAX_ADICIONAIS} diferentes)</span></span>
                  {adicionais.data!.map((a) => {
                    const q = extras[a.id] ?? 0
                    return (
                      <div key={a.id} className="row between" style={{ borderBottom: '1px solid var(--gray-100)', paddingBottom: 6 }}>
                        <span>{a.nome} <span className="muted small">+{formatarMoeda(a.preco)}</span></span>
                        <div className="stepper" role="group" aria-label={`Quantidade de ${a.nome}`}>
                          <button type="button" aria-label={`Menos ${a.nome}`} disabled={q <= 0} onClick={() => setExtra(a.id, -1)}>−</button>
                          <span>{q}</span>
                          <button type="button" aria-label={`Mais ${a.nome}`} disabled={q >= 99 || (q === 0 && qtdExtras >= MAX_ADICIONAIS)} onClick={() => setExtra(a.id, 1)}>+</button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              <TextAreaField label="Observação" maxLength={500} placeholder="Ex.: sem granola" value={obs} onChange={(e) => setObs(e.target.value)} />
              <div className="total-line">
                <span>Subtotal do item <Badge tone="info">preço do cardápio, congelado ao lançar</Badge></span>
                <span className="price num" style={{ fontSize: 22 }}>{subtotal === null ? '—' : formatarMoeda(deCentavos(subtotal))}</span>
              </div>
            </>
          )}
        </>
      )}
    </Modal>
  )
}
