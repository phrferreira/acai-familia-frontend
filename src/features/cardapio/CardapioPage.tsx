import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PageHeader } from '@/components/ui/PageHeader'
import { EmptyState } from '@/components/ui/EmptyState'
import { Spinner } from '@/components/ui/Spinner'
import { useToast } from '@/components/Toast'
import { Badge, Button, ErroConsulta, FormModal, MoneyField, Pager, Painel, SelectField, Tabs, TextField } from '@/components/ui/kit'
import { useAuth } from '@/features/auth/AuthContext'
import { dinheiroParaCampo, formatarMoeda, lerNumero, paraDinheiroApi } from '@/lib/format'
import { cardapioApi, type Adicional, type Categoria, type Produto, type Tamanho } from './api'

const LIM = 15
type Situacao = 'ativos' | 'inativos' | 'todos'
const ativoDe = (s: Situacao) => (s === 'ativos' ? true : s === 'inativos' ? false : undefined)

function FiltroSituacao({ value, onChange }: { value: Situacao; onChange: (s: Situacao) => void }) {
  return (
    <SelectField label="Situação" value={value} onChange={(e) => onChange(e.target.value as Situacao)}>
      <option value="ativos">Ativos</option><option value="inativos">Inativos</option><option value="todos">Todos</option>
    </SelectField>
  )
}

function StatusBadge({ ativo }: { ativo: boolean }) {
  return ativo ? <Badge tone="ok">Ativo</Badge> : <Badge tone="muted">Inativo</Badge>
}

/** Ativar/desativar genérico: item inativo some do atendimento, mas o histórico fica. */
function useAlternar<T extends { id: number; ativo: boolean }>(chave: string, ativar: (id: number) => Promise<unknown>, desativar: (id: number) => Promise<unknown>) {
  const qc = useQueryClient()
  const toast = useToast()
  return useMutation({
    mutationFn: (i: T) => (i.ativo ? desativar(i.id) : ativar(i.id)),
    onSuccess: (_r, i) => { void qc.invalidateQueries({ queryKey: ['cardapio', chave] }); toast.ok(i.ativo ? 'Desativado. Some do atendimento; o histórico continua.' : 'Reativado.') },
    onError: (e) => toast.erro(e),
  })
}

/* ---------- Produtos ---------- */
function ProdutoModal({ produto, categorias, onClose }: { produto?: Produto; categorias: Categoria[]; onClose: () => void }) {
  const qc = useQueryClient()
  const toast = useToast()
  const [nome, setNome] = useState(produto?.nome ?? '')
  const [cat, setCat] = useState(String(produto?.categoria_id ?? ''))
  const salvar = useMutation({
    mutationFn: () => (produto
      ? cardapioApi.produtos.atualizar(produto.id, { nome: nome.trim(), categoria_id: Number(cat) })
      : cardapioApi.produtos.criar({ nome: nome.trim(), categoria_id: Number(cat) })),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['cardapio'] }); toast.ok(produto ? 'Produto atualizado.' : 'Produto criado. Defina os preços por tamanho.'); onClose() },
  })
  return (
    <FormModal titulo={produto ? 'Editar produto' : 'Novo produto'} onClose={onClose} onSubmit={() => salvar.mutate()} enviando={salvar.isPending} erro={salvar.error}
      desabilitarEnviar={nome.trim().length < 2 || !cat}>
      <TextField label="Nome" required minLength={2} maxLength={120} value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Açaí tradicional" />
      <SelectField label="Categoria" required value={cat} onChange={(e) => setCat(e.target.value)}>
        <option value="">Selecione…</option>
        {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}{c.ativo ? '' : ' (inativa)'}</option>)}
      </SelectField>
    </FormModal>
  )
}

function PrecosModal({ produto, tamanhos, onClose }: { produto: Produto; tamanhos: Tamanho[]; onClose: () => void }) {
  const qc = useQueryClient()
  const toast = useToast()
  const [valores, setValores] = useState<Record<number, string>>(() =>
    Object.fromEntries(produto.precos.map((p) => [p.tamanho_id, dinheiroParaCampo(p.preco)])))
  const salvar = useMutation({
    mutationFn: async () => {
      for (const t of tamanhos) {
        const novo = valores[t.id]
        if (novo === undefined || novo === '') continue
        const atual = produto.precos.find((p) => p.tamanho_id === t.id)
        if (atual && Number(atual.preco) === lerNumero(novo)) continue
        await cardapioApi.produtos.definirPreco(produto.id, t.id, paraDinheiroApi(novo))
      }
    },
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['cardapio'] }); toast.ok('Preços salvos.'); onClose() },
    onError: () => { void qc.invalidateQueries({ queryKey: ['cardapio'] }) },
  })
  const invalido = Object.values(valores).some((v) => v !== '' && Number.isNaN(lerNumero(v)))
  return (
    <FormModal titulo={`Preços · ${produto.nome}`} onClose={onClose} onSubmit={() => salvar.mutate()} enviando={salvar.isPending} erro={salvar.error} desabilitarEnviar={invalido}>
      <p className="muted">Um preço por tamanho. Deixe em branco os tamanhos que este produto não tem. Mudar o preço não altera comandas já lançadas.</p>
      {tamanhos.length === 0 ? <p className="muted">Cadastre os tamanhos primeiro.</p> : tamanhos.map((t) => (
        <MoneyField key={t.id} label={`${t.nome}${t.ativo ? '' : ' (inativo)'}`} value={valores[t.id] ?? ''} onChange={(v) => setValores((x) => ({ ...x, [t.id]: v }))} />
      ))}
    </FormModal>
  )
}

function AbaProdutos({ podeEditar }: { podeEditar: boolean }) {
  const [busca, setBusca] = useState('')
  const [cat, setCat] = useState('')
  const [sit, setSit] = useState<Situacao>(podeEditar ? 'todos' : 'ativos')
  const [offset, setOffset] = useState(0)
  const [modal, setModal] = useState<{ tipo: 'novo' | 'editar' | 'precos'; produto?: Produto } | null>(null)
  const categorias = useQuery({ queryKey: ['cardapio', 'categorias', 'todas'], queryFn: () => cardapioApi.categorias.todas() })
  const tamanhos = useQuery({ queryKey: ['cardapio', 'tamanhos', 'todos'], queryFn: () => cardapioApi.tamanhos.todos() })
  const filtro = { q: busca.trim() || undefined, categoria_id: cat ? Number(cat) : undefined, ativo: ativoDe(sit), limit: LIM, offset }
  const q = useQuery({ queryKey: ['cardapio', 'produtos', filtro], queryFn: () => cardapioApi.produtos.listar(filtro), placeholderData: (p) => p })
  const alternar = useAlternar<Produto>('produtos', cardapioApi.produtos.ativar, cardapioApi.produtos.desativar)
  const nomeCat = (id: number) => categorias.data?.find((c) => c.id === id)?.nome ?? '—'
  const nomeTam = (id: number) => tamanhos.data?.find((t) => t.id === id)?.nome ?? `#${id}`

  return (
    <Painel titulo="Produtos" acoes={podeEditar && <Button icon="plus" onClick={() => setModal({ tipo: 'novo' })} disabled={!categorias.data?.length}>Novo produto</Button>}>
      <div className="filters">
        <TextField label="Buscar" placeholder="Nome do produto" value={busca} onChange={(e) => { setBusca(e.target.value); setOffset(0) }} />
        <SelectField label="Categoria" value={cat} onChange={(e) => { setCat(e.target.value); setOffset(0) }}>
          <option value="">Todas</option>{categorias.data?.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </SelectField>
        {podeEditar && <FiltroSituacao value={sit} onChange={(s) => { setSit(s); setOffset(0) }} />}
      </div>
      {podeEditar && categorias.data?.length === 0 && <p className="muted">Crie ao menos uma categoria antes de cadastrar produtos.</p>}
      {q.isPending ? <Spinner /> : q.isError ? <ErroConsulta erro={q.error} onRetry={() => void q.refetch()} /> : q.data.itens.length === 0 ? <EmptyState texto="Nenhum produto encontrado" /> : (
        <div className="table-wrap"><table className="tbl">
          <thead><tr><th>Produto</th><th>Categoria</th><th>Preços</th><th>Situação</th>{podeEditar && <th />}</tr></thead>
          <tbody>{q.data.itens.map((p) => (
            <tr key={p.id} className={p.ativo ? '' : 'off'}>
              <td><b>{p.nome}</b></td><td>{nomeCat(p.categoria_id)}</td>
              <td>{p.precos.length === 0 ? <span className="muted">sem preço</span> : p.precos.map((x) => <div key={x.tamanho_id} className="small"><span className="muted">{nomeTam(x.tamanho_id)}:</span> <b className="num">{formatarMoeda(x.preco)}</b></div>)}</td>
              <td><StatusBadge ativo={p.ativo} /></td>
              {podeEditar && <td><div className="actions">
                <Button size="sm" variant="secondary" onClick={() => setModal({ tipo: 'precos', produto: p })}>Preços</Button>
                <Button size="sm" variant="ghost" onClick={() => setModal({ tipo: 'editar', produto: p })}>Editar</Button>
                <Button size="sm" variant="ghost" loading={alternar.isPending && alternar.variables?.id === p.id} onClick={() => alternar.mutate(p)}>{p.ativo ? 'Desativar' : 'Reativar'}</Button>
              </div></td>}
            </tr>
          ))}</tbody>
        </table></div>
      )}
      {q.data && <Pager total={q.data.total} limit={LIM} offset={offset} onChange={setOffset} />}
      {modal?.tipo === 'novo' && <ProdutoModal categorias={(categorias.data ?? []).filter((c) => c.ativo)} onClose={() => setModal(null)} />}
      {modal?.tipo === 'editar' && <ProdutoModal produto={modal.produto} categorias={categorias.data ?? []} onClose={() => setModal(null)} />}
      {modal?.tipo === 'precos' && <PrecosModal produto={modal.produto!} tamanhos={(tamanhos.data ?? []).filter((t) => t.ativo || modal.produto!.precos.some((p) => p.tamanho_id === t.id))} onClose={() => setModal(null)} />}
    </Painel>
  )
}

/* ---------- Categorias / Tamanhos / Adicionais ---------- */
type Simples = Categoria | Tamanho | Adicional
type Tipo = 'categorias' | 'tamanhos' | 'adicionais'

const ROTULOS: Record<Tipo, { plural: string; singular: string; artigo: string }> = {
  categorias: { plural: 'Categorias', singular: 'categoria', artigo: 'a' },
  tamanhos: { plural: 'Tamanhos', singular: 'tamanho', artigo: 'o' },
  adicionais: { plural: 'Adicionais', singular: 'adicional', artigo: 'o' },
}

function SimplesModal({ tipo, item, onClose }: { tipo: Tipo; item?: Simples; onClose: () => void }) {
  const qc = useQueryClient()
  const toast = useToast()
  const [nome, setNome] = useState(item?.nome ?? '')
  const [preco, setPreco] = useState(item && 'preco' in item ? dinheiroParaCampo(item.preco) : '')
  const r = ROTULOS[tipo]
  const salvar = useMutation({
    mutationFn: () => {
      const n = nome.trim()
      if (tipo === 'categorias') return item ? cardapioApi.categorias.atualizar(item.id, n) : cardapioApi.categorias.criar(n)
      if (tipo === 'tamanhos') return item ? cardapioApi.tamanhos.atualizar(item.id, n) : cardapioApi.tamanhos.criar(n)
      const b = { nome: n, preco: paraDinheiroApi(preco) }
      return item ? cardapioApi.adicionais.atualizar(item.id, b) : cardapioApi.adicionais.criar(b)
    },
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['cardapio'] }); toast.ok('Salvo.'); onClose() },
  })
  return (
    <FormModal titulo={`${item ? 'Editar' : 'Novo'} ${r.singular}`} onClose={onClose} onSubmit={() => salvar.mutate()} enviando={salvar.isPending} erro={salvar.error}
      desabilitarEnviar={nome.trim().length < (tipo === 'tamanhos' ? 1 : 2) || (tipo === 'adicionais' && !(lerNumero(preco) >= 0))}>
      <TextField label="Nome" required maxLength={tipo === 'tamanhos' ? 60 : 80} value={nome} onChange={(e) => setNome(e.target.value)}
        placeholder={tipo === 'tamanhos' ? 'Ex.: 500 ml' : tipo === 'categorias' ? 'Ex.: Açaís' : 'Ex.: Leite ninho'} />
      {tipo === 'adicionais' && <MoneyField label="Preço (R$)" required value={preco} onChange={setPreco} />}
    </FormModal>
  )
}

function AbaSimples({ tipo, podeEditar }: { tipo: Tipo; podeEditar: boolean }) {
  const [sit, setSit] = useState<Situacao>(podeEditar ? 'todos' : 'ativos')
  const [offset, setOffset] = useState(0)
  const [modal, setModal] = useState<{ item?: Simples } | null>(null)
  const api = cardapioApi[tipo]
  const q = useQuery({
    queryKey: ['cardapio', tipo, sit, offset],
    queryFn: () => (api.listar as (q: { ativo?: boolean; limit: number; offset: number }) => Promise<{ itens: Simples[]; total: number }>)({ ativo: ativoDe(sit), limit: LIM, offset }),
    placeholderData: (p) => p,
  })
  const alternar = useAlternar<Simples>(tipo, api.ativar, api.desativar)
  const r = ROTULOS[tipo]

  return (
    <Painel titulo={r.plural} acoes={podeEditar && <Button icon="plus" onClick={() => setModal({})}>Nov{r.artigo} {r.singular}</Button>}>
      {podeEditar && <div className="filters" style={{ maxWidth: 260 }}><FiltroSituacao value={sit} onChange={(s) => { setSit(s); setOffset(0) }} /></div>}
      {q.isPending ? <Spinner /> : q.isError ? <ErroConsulta erro={q.error} onRetry={() => void q.refetch()} /> : q.data.itens.length === 0 ? <EmptyState texto={`Nenhum${r.artigo === 'a' ? 'a' : ''} ${r.singular} encontrad${r.artigo}`} /> : (
        <div className="table-wrap"><table className="tbl" style={{ minWidth: 0 }}>
          <thead><tr><th>Nome</th>{tipo === 'adicionais' && <th className="right">Preço</th>}<th>Situação</th>{podeEditar && <th />}</tr></thead>
          <tbody>{q.data.itens.map((i) => (
            <tr key={i.id} className={i.ativo ? '' : 'off'}>
              <td><b>{i.nome}</b></td>
              {tipo === 'adicionais' && <td className="right num">{formatarMoeda((i as Adicional).preco)}</td>}
              <td><StatusBadge ativo={i.ativo} /></td>
              {podeEditar && <td><div className="actions">
                <Button size="sm" variant="ghost" onClick={() => setModal({ item: i })}>Editar</Button>
                <Button size="sm" variant="ghost" loading={alternar.isPending && alternar.variables?.id === i.id} onClick={() => alternar.mutate(i)}>{i.ativo ? 'Desativar' : 'Reativar'}</Button>
              </div></td>}
            </tr>
          ))}</tbody>
        </table></div>
      )}
      {q.data && <Pager total={q.data.total} limit={LIM} offset={offset} onChange={setOffset} />}
      {modal && <SimplesModal tipo={tipo} item={modal.item} onClose={() => setModal(null)} />}
    </Painel>
  )
}

export default function CardapioPage() {
  const { temPapel } = useAuth()
  const podeEditar = temPapel('admin', 'gerente')
  const [aba, setAba] = useState<'produtos' | Tipo>('produtos')
  return (
    <>
      <PageHeader titulo="Cardápio" subtitulo={podeEditar ? 'Categorias, tamanhos, adicionais e produtos. Item inativo some do atendimento, mas o histórico fica.' : 'Consulta do cardápio. Alterações são feitas por gerente ou administrador.'} />
      <Tabs value={aba} onChange={setAba} itens={[
        { id: 'produtos', label: 'Produtos' }, { id: 'categorias', label: 'Categorias' }, { id: 'tamanhos', label: 'Tamanhos' }, { id: 'adicionais', label: 'Adicionais' },
      ]} />
      {aba === 'produtos' ? <AbaProdutos podeEditar={podeEditar} /> : <AbaSimples key={aba} tipo={aba} podeEditar={podeEditar} />}
    </>
  )
}
