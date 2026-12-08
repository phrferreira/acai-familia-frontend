import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PageHeader } from '@/components/ui/PageHeader'
import { EmptyState } from '@/components/ui/EmptyState'
import { Spinner } from '@/components/ui/Spinner'
import { useToast } from '@/components/Toast'
import {
  Alert, Badge, Button, Check, ErroConsulta, FormModal, MoneyField, Pager, Painel, SelectField, Tabs, TextAreaField, TextField,
} from '@/components/ui/kit'
import { dinheiroParaCampo, formatarData, formatarMoeda, hoje, lerNumero, paraDinheiroApi, ROTULO_FORMA } from '@/lib/format'
import { FORMAS, type FormaPagamento } from '@/types/common'
import {
  financeiroApi, type CategoriaFinanceira, type Lancamento, type StatusLancamento, type TipoCategoria, type TipoLancamento,
} from './api'

const LIM = 15
const ROTULO_STATUS: Record<StatusLancamento, string> = { pendente: 'Pendente', pago: 'Pago', cancelado: 'Cancelado' }
const tipoDaCategoria = (t: TipoLancamento): TipoCategoria => (t === 'pagar' ? 'despesa' : 'receita')

function useCategorias(ativo?: boolean) {
  return useQuery({ queryKey: ['financeiro', 'categorias', ativo], queryFn: () => financeiroApi.categorias({ ativo }), staleTime: 30_000 })
}

/* ---------- Lançamento (criar / editar) ---------- */
function LancamentoModal({ lanc, onClose }: { lanc?: Lancamento; onClose: () => void }) {
  const qc = useQueryClient()
  const toast = useToast()
  const cats = useCategorias(true)
  const [tipo, setTipo] = useState<TipoLancamento>(lanc?.tipo ?? 'pagar')
  const [descricao, setDescricao] = useState(lanc?.descricao ?? '')
  const [valor, setValor] = useState(lanc ? dinheiroParaCampo(lanc.valor) : '')
  const [venc, setVenc] = useState(lanc?.vencimento ?? hoje())
  const [cat, setCat] = useState(lanc ? String(lanc.categoria_id) : '')
  const [contraparte, setContraparte] = useState(lanc?.contraparte ?? '')
  const [obs, setObs] = useState(lanc?.observacao ?? '')
  const [pago, setPago] = useState(false)
  const [dataPg, setDataPg] = useState(hoje())
  const [forma, setForma] = useState<FormaPagamento>('dinheiro')

  const doTipo = (cats.data ?? []).filter((c) => c.tipo === tipoDaCategoria(tipo))
  const salvar = useMutation({
    mutationFn: () => {
      if (lanc) {
        return financeiroApi.atualizarLancamento(lanc.id, {
          descricao: descricao.trim(), valor: paraDinheiroApi(valor), vencimento: venc, categoria_id: Number(cat),
          contraparte: contraparte.trim(), observacao: obs.trim(), // "" limpa
        })
      }
      return financeiroApi.criarLancamento({
        tipo, descricao: descricao.trim(), valor: paraDinheiroApi(valor), vencimento: venc, categoria_id: Number(cat),
        contraparte: contraparte.trim() || undefined, observacao: obs.trim() || undefined,
        baixa: pago ? { data_pagamento: dataPg, forma } : undefined,
      })
    },
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['financeiro'] }); void qc.invalidateQueries({ queryKey: ['dashboard'] }); toast.ok(lanc ? 'Lançamento atualizado.' : 'Lançamento criado.'); onClose() },
  })

  return (
    <FormModal titulo={lanc ? 'Editar lançamento' : 'Novo lançamento'} size="wide" onClose={onClose} onSubmit={() => salvar.mutate()} enviando={salvar.isPending} erro={salvar.error}
      desabilitarEnviar={!descricao.trim() || !(lerNumero(valor) > 0) || !venc || !cat}>
      {!lanc && (
        <SelectField label="Tipo" value={tipo} onChange={(e) => { setTipo(e.target.value as TipoLancamento); setCat('') }}>
          <option value="pagar">A pagar (despesa)</option><option value="receber">A receber (receita)</option>
        </SelectField>
      )}
      <TextField label="Descrição" required maxLength={160} value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder={tipo === 'pagar' ? 'Ex.: Conta de luz' : 'Ex.: Encomenda de evento'} />
      <div className="grid cols-3">
        <MoneyField label="Valor (R$)" required value={valor} onChange={setValor} />
        <TextField label="Vencimento" type="date" required value={venc} onChange={(e) => setVenc(e.target.value)} />
        <SelectField label="Categoria" required value={cat} onChange={(e) => setCat(e.target.value)}
          hint={doTipo.length === 0 ? `Crie uma categoria de ${tipoDaCategoria(tipo)}.` : undefined}>
          <option value="">Selecione…</option>
          {(lanc ? (cats.data ?? []).filter((c) => c.tipo === tipoDaCategoria(lanc.tipo)) : doTipo).map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </SelectField>
      </div>
      <TextField label={tipo === 'pagar' ? 'Fornecedor / contraparte' : 'Cliente / contraparte'} maxLength={120} value={contraparte} onChange={(e) => setContraparte(e.target.value)} />
      <TextAreaField label="Observação" maxLength={500} rows={2} value={obs} onChange={(e) => setObs(e.target.value)} />
      {!lanc && (
        <>
          <Check label={tipo === 'pagar' ? 'Já foi pago (despesa à vista)' : 'Já foi recebido'} checked={pago} onChange={(e) => setPago(e.target.checked)} />
          {pago && (
            <div className="grid cols-2">
              <TextField label="Data do pagamento" type="date" value={dataPg} onChange={(e) => setDataPg(e.target.value)} />
              <SelectField label="Forma" value={forma} onChange={(e) => setForma(e.target.value as FormaPagamento)}>
                {FORMAS.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
              </SelectField>
            </div>
          )}
        </>
      )}
    </FormModal>
  )
}

/* ---------- Baixar ---------- */
function BaixarModal({ lanc, onClose }: { lanc: Lancamento; onClose: () => void }) {
  const qc = useQueryClient()
  const toast = useToast()
  const [data, setData] = useState(hoje())
  const [forma, setForma] = useState<FormaPagamento>('pix')
  const baixar = useMutation({
    mutationFn: () => financeiroApi.baixar(lanc.id, { data_pagamento: data, forma }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['financeiro'] }); void qc.invalidateQueries({ queryKey: ['dashboard'] }); toast.ok(lanc.tipo === 'pagar' ? 'Pagamento registrado.' : 'Recebimento registrado.'); onClose() },
  })
  return (
    <FormModal titulo={lanc.tipo === 'pagar' ? 'Pagar' : 'Receber'} enviar={lanc.tipo === 'pagar' ? 'Confirmar pagamento' : 'Confirmar recebimento'} onClose={onClose}
      onSubmit={() => baixar.mutate()} enviando={baixar.isPending} erro={baixar.error}>
      <p><b>{lanc.descricao}</b> · {formatarMoeda(lanc.valor)} · vence {formatarData(lanc.vencimento)}</p>
      <TextField label="Data do pagamento" type="date" required value={data} onChange={(e) => setData(e.target.value)} />
      <SelectField label="Forma" value={forma} onChange={(e) => setForma(e.target.value as FormaPagamento)}>
        {FORMAS.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
      </SelectField>
    </FormModal>
  )
}

function CancelarModal({ lanc, onClose }: { lanc: Lancamento; onClose: () => void }) {
  const qc = useQueryClient()
  const toast = useToast()
  const [motivo, setMotivo] = useState('')
  const cancelar = useMutation({
    mutationFn: () => financeiroApi.cancelar(lanc.id, motivo.trim() || undefined),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['financeiro'] }); void qc.invalidateQueries({ queryKey: ['dashboard'] }); toast.ok('Lançamento cancelado.'); onClose() },
  })
  return (
    <FormModal titulo="Cancelar lançamento" enviar="Cancelar lançamento" onClose={onClose} onSubmit={() => cancelar.mutate()} enviando={cancelar.isPending} erro={cancelar.error}>
      <p>Cancelar <b>{lanc.descricao}</b> ({formatarMoeda(lanc.valor)})? Só lançamentos pendentes podem ser cancelados.</p>
      <TextAreaField label="Motivo (opcional)" maxLength={255} rows={2} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
    </FormModal>
  )
}

/* ---------- Aba lançamentos ---------- */
function AbaLancamentos() {
  const cats = useCategorias()
  const [tipo, setTipo] = useState<'' | TipoLancamento>('')
  const [status, setStatus] = useState<'' | StatusLancamento>('pendente')
  const [cat, setCat] = useState('')
  const [atrasados, setAtrasados] = useState(false)
  const [de, setDe] = useState('')
  const [ate, setAte] = useState('')
  const [contra, setContra] = useState('')
  const [offset, setOffset] = useState(0)
  const [modal, setModal] = useState<{ tipo: 'novo' | 'editar' | 'baixar' | 'cancelar'; lanc?: Lancamento } | null>(null)
  const r = <T,>(set: (v: T) => void) => (v: T) => { set(v); setOffset(0) }

  const f = {
    tipo: tipo || undefined, status: status || undefined, categoria_id: cat ? Number(cat) : undefined, atrasados: atrasados || undefined,
    vencimento_de: de || undefined, vencimento_ate: ate || undefined, contraparte: contra.trim() || undefined, limit: LIM, offset,
  }
  const q = useQuery({ queryKey: ['financeiro', 'lancamentos', f], queryFn: () => financeiroApi.lancamentos(f), placeholderData: (p) => p })
  const nomeCat = (id: number) => cats.data?.find((c) => c.id === id)?.nome ?? '—'

  return (
    <Painel titulo="Contas a pagar e a receber" acoes={<Button icon="plus" onClick={() => setModal({ tipo: 'novo' })}>Novo lançamento</Button>}>
      <div className="filters">
        <SelectField label="Tipo" value={tipo} onChange={(e) => r(setTipo)(e.target.value as '' | TipoLancamento)}>
          <option value="">Todos</option><option value="pagar">A pagar</option><option value="receber">A receber</option>
        </SelectField>
        <SelectField label="Situação" value={status} onChange={(e) => r(setStatus)(e.target.value as '' | StatusLancamento)}>
          <option value="">Todas</option>{(Object.keys(ROTULO_STATUS) as StatusLancamento[]).map((s) => <option key={s} value={s}>{ROTULO_STATUS[s]}</option>)}
        </SelectField>
        <SelectField label="Categoria" value={cat} onChange={(e) => r(setCat)(e.target.value)}>
          <option value="">Todas</option>{cats.data?.map((c) => <option key={c.id} value={c.id}>{c.nome} ({c.tipo})</option>)}
        </SelectField>
        <TextField label="Vencimento de" type="date" value={de} onChange={(e) => r(setDe)(e.target.value)} />
        <TextField label="Vencimento até" type="date" value={ate} onChange={(e) => r(setAte)(e.target.value)} />
        <TextField label="Contraparte" placeholder="Fornecedor ou cliente" value={contra} onChange={(e) => r(setContra)(e.target.value)} />
        <Check label="Só atrasados" checked={atrasados} onChange={(e) => r(setAtrasados)(e.target.checked)} />
      </div>
      {q.isPending ? <Spinner /> : q.isError ? <ErroConsulta erro={q.error} onRetry={() => void q.refetch()} /> : q.data.itens.length === 0 ? <EmptyState texto="Nenhum lançamento encontrado" detalhe="Ajuste os filtros ou crie um novo lançamento." /> : (
        <div className="table-wrap"><table className="tbl">
          <thead><tr><th>Vencimento</th><th>Descrição</th><th>Categoria</th><th className="right">Valor</th><th>Situação</th><th /></tr></thead>
          <tbody>{q.data.itens.map((l) => (
            <tr key={l.id} className={l.status === 'cancelado' ? 'off' : ''}>
              <td className="nowrap">{formatarData(l.vencimento)}</td>
              <td><b>{l.descricao}</b><div className="muted small">{l.tipo === 'pagar' ? 'A pagar' : 'A receber'}{l.contraparte && ` · ${l.contraparte}`}</div></td>
              <td>{nomeCat(l.categoria_id)}</td>
              <td className="right num" style={{ color: l.tipo === 'pagar' ? 'var(--gray-900)' : 'var(--success)' }}>{l.tipo === 'pagar' ? '−' : '+'} {formatarMoeda(l.valor)}</td>
              <td>
                {l.status === 'pendente' ? (l.atrasado ? <Badge tone="bad">Atrasado</Badge> : <Badge tone="warn">Pendente</Badge>)
                  : l.status === 'pago' ? <Badge tone="ok">{l.tipo === 'pagar' ? 'Pago' : 'Recebido'}</Badge> : <Badge>Cancelado</Badge>}
                {l.status === 'pago' && <div className="muted small">{formatarData(l.data_pagamento)} · {l.forma_pagamento && ROTULO_FORMA[l.forma_pagamento]}</div>}
              </td>
              <td>{l.status === 'pendente' && (
                <div className="actions">
                  <Button size="sm" variant="secondary" onClick={() => setModal({ tipo: 'baixar', lanc: l })}>{l.tipo === 'pagar' ? 'Pagar' : 'Receber'}</Button>
                  <Button size="sm" variant="ghost" onClick={() => setModal({ tipo: 'editar', lanc: l })}>Editar</Button>
                  <Button size="sm" variant="ghost" onClick={() => setModal({ tipo: 'cancelar', lanc: l })}>Cancelar</Button>
                </div>
              )}</td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      {q.data && <Pager total={q.data.total} limit={LIM} offset={offset} onChange={setOffset} />}
      {modal?.tipo === 'novo' && <LancamentoModal onClose={() => setModal(null)} />}
      {modal?.tipo === 'editar' && <LancamentoModal lanc={modal.lanc} onClose={() => setModal(null)} />}
      {modal?.tipo === 'baixar' && <BaixarModal lanc={modal.lanc!} onClose={() => setModal(null)} />}
      {modal?.tipo === 'cancelar' && <CancelarModal lanc={modal.lanc!} onClose={() => setModal(null)} />}
    </Painel>
  )
}

/* ---------- Aba categorias ---------- */
function CategoriaModal({ cat, onClose }: { cat?: CategoriaFinanceira; onClose: () => void }) {
  const qc = useQueryClient()
  const toast = useToast()
  const [nome, setNome] = useState(cat?.nome ?? '')
  const [tipo, setTipo] = useState<TipoCategoria>(cat?.tipo ?? 'despesa')
  const salvar = useMutation({
    mutationFn: () => (cat ? financeiroApi.atualizarCategoria(cat.id, { nome: nome.trim() }) : financeiroApi.criarCategoria({ nome: nome.trim(), tipo })),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['financeiro', 'categorias'] }); toast.ok('Categoria salva.'); onClose() },
  })
  return (
    <FormModal titulo={cat ? 'Renomear categoria' : 'Nova categoria'} onClose={onClose} onSubmit={() => salvar.mutate()} enviando={salvar.isPending} erro={salvar.error} desabilitarEnviar={!nome.trim()}>
      <TextField label="Nome" required maxLength={80} value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Energia elétrica" />
      <SelectField label="Tipo" value={tipo} disabled={!!cat} hint={cat ? 'O tipo não pode ser alterado.' : 'Despesa vale para contas a pagar; receita, para contas a receber.'} onChange={(e) => setTipo(e.target.value as TipoCategoria)}>
        <option value="despesa">Despesa</option><option value="receita">Receita</option>
      </SelectField>
    </FormModal>
  )
}

function AbaCategorias() {
  const qc = useQueryClient()
  const toast = useToast()
  const [tipo, setTipo] = useState<'' | TipoCategoria>('')
  const [modal, setModal] = useState<{ cat?: CategoriaFinanceira } | null>(null)
  const q = useQuery({ queryKey: ['financeiro', 'categorias', 'lista', tipo], queryFn: () => financeiroApi.categorias({ tipo: tipo || undefined }) })
  const alternar = useMutation({
    mutationFn: (c: CategoriaFinanceira) => financeiroApi.atualizarCategoria(c.id, { ativo: !c.ativo }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['financeiro', 'categorias'] }) },
    onError: (e) => toast.erro(e),
  })
  return (
    <Painel titulo="Categorias financeiras" acoes={<Button icon="plus" onClick={() => setModal({})}>Nova categoria</Button>}>
      <div className="filters" style={{ maxWidth: 260 }}>
        <SelectField label="Tipo" value={tipo} onChange={(e) => setTipo(e.target.value as '' | TipoCategoria)}>
          <option value="">Todos</option><option value="despesa">Despesa</option><option value="receita">Receita</option>
        </SelectField>
      </div>
      {q.isPending ? <Spinner /> : q.isError ? <ErroConsulta erro={q.error} onRetry={() => void q.refetch()} /> : q.data.length === 0 ? <EmptyState texto="Nenhuma categoria" detalhe="Crie categorias para classificar contas a pagar e a receber." /> : (
        <div className="table-wrap"><table className="tbl" style={{ minWidth: 0 }}>
          <thead><tr><th>Nome</th><th>Tipo</th><th>Situação</th><th /></tr></thead>
          <tbody>{q.data.map((c) => (
            <tr key={c.id} className={c.ativo ? '' : 'off'}>
              <td><b>{c.nome}</b></td><td><Badge tone={c.tipo === 'receita' ? 'ok' : 'info'}>{c.tipo === 'receita' ? 'Receita' : 'Despesa'}</Badge></td>
              <td>{c.ativo ? <Badge tone="ok">Ativa</Badge> : <Badge>Inativa</Badge>}</td>
              <td><div className="actions">
                <Button size="sm" variant="ghost" onClick={() => setModal({ cat: c })}>Renomear</Button>
                <Button size="sm" variant="ghost" loading={alternar.isPending && alternar.variables?.id === c.id} onClick={() => alternar.mutate(c)}>{c.ativo ? 'Desativar' : 'Reativar'}</Button>
              </div></td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      {modal && <CategoriaModal cat={modal.cat} onClose={() => setModal(null)} />}
    </Painel>
  )
}

export default function FinanceiroPage() {
  const [aba, setAba] = useState<'lancamentos' | 'categorias'>('lancamentos')
  const cats = useCategorias(true)
  return (
    <>
      <PageHeader titulo="Financeiro" subtitulo="Contas a pagar e a receber, com baixa e cancelamento." />
      {cats.data && cats.data.length === 0 && aba === 'lancamentos' && (
        <Alert tone="warn" action={<Button size="sm" variant="secondary" onClick={() => setAba('categorias')}>Criar categorias</Button>}>
          Antes de lançar contas, crie ao menos uma categoria de despesa ou receita.
        </Alert>
      )}
      <Tabs value={aba} onChange={setAba} itens={[{ id: 'lancamentos', label: 'Lançamentos' }, { id: 'categorias', label: 'Categorias' }]} />
      {aba === 'lancamentos' ? <AbaLancamentos /> : <AbaCategorias />}
    </>
  )
}
