import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PageHeader } from '@/components/ui/PageHeader'
import { EmptyState } from '@/components/ui/EmptyState'
import { Spinner } from '@/components/ui/Spinner'
import { useToast } from '@/components/Toast'
import {
  Alert, Badge, Button, Check, ErroConsulta, FormModal, Modal, MoneyField, Pager, Painel, SelectField, Tabs, TextAreaField, TextField,
} from '@/components/ui/kit'
import { cardapioApi } from '@/features/cardapio/api'
import { formatarDataHora, formatarMoeda, formatarQuantidade, lerNumero, paraQuantidadeApi, quantidadeParaCampo } from '@/lib/format'
import { estoqueApi, UNIDADES, type Insumo, type TipoMovimentacao, type Unidade } from './api'
import { FichaTecnicaModal, type AlvoFicha } from './FichaTecnicaModal'

const LIM = 15
const TIPOS: Record<TipoMovimentacao, string> = { entrada: 'Entrada', saida: 'Saída', ajuste: 'Ajuste de contagem' }

/* ---------- Insumo (criar / editar) ---------- */
function InsumoModal({ insumo, onClose }: { insumo?: Insumo; onClose: () => void }) {
  const qc = useQueryClient()
  const toast = useToast()
  const [nome, setNome] = useState(insumo?.nome ?? '')
  const [unidade, setUnidade] = useState<Unidade>(insumo?.unidade ?? 'g')
  const [minimo, setMinimo] = useState(insumo ? quantidadeParaCampo(insumo.estoque_minimo) : '')
  const salvar = useMutation({
    mutationFn: () => {
      const m = lerNumero(minimo || '0')
      if (insumo) return estoqueApi.atualizarInsumo(insumo.id, { nome: nome.trim(), estoque_minimo: m.toFixed(3) })
      return estoqueApi.criarInsumo({ nome: nome.trim(), unidade, estoque_minimo: m.toFixed(3) })
    },
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['estoque'] }); toast.ok(insumo ? 'Insumo atualizado.' : 'Insumo criado.'); onClose() },
  })
  return (
    <FormModal titulo={insumo ? 'Editar insumo' : 'Novo insumo'} onClose={onClose} onSubmit={() => salvar.mutate()}
      enviando={salvar.isPending} erro={salvar.error} desabilitarEnviar={nome.trim().length < 2 || Number.isNaN(lerNumero(minimo || '0'))}>
      <TextField label="Nome" required minLength={2} maxLength={120} value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Polpa de açaí" />
      <div className="grid cols-2">
        <SelectField label="Unidade" value={unidade} disabled={!!insumo} hint={insumo ? 'A unidade não pode ser alterada.' : undefined} onChange={(e) => setUnidade(e.target.value as Unidade)}>
          {UNIDADES.map((u) => <option key={u} value={u}>{u}</option>)}
        </SelectField>
        <MoneyField label="Estoque mínimo" value={minimo} onChange={setMinimo} placeholder="0" hint="Abaixo disso, gera alerta." />
      </div>
    </FormModal>
  )
}

/* ---------- Movimentar ---------- */
function MovimentarModal({ insumo, onClose }: { insumo: Insumo; onClose: () => void }) {
  const qc = useQueryClient()
  const toast = useToast()
  const [tipo, setTipo] = useState<TipoMovimentacao>('entrada')
  const [qtd, setQtd] = useState('')
  const [motivo, setMotivo] = useState('')
  const mov = useMutation({
    mutationFn: () => estoqueApi.movimentar(insumo.id, { tipo, quantidade: paraQuantidadeApi(qtd), motivo: motivo.trim() || undefined }),
    onSuccess: (m) => {
      void qc.invalidateQueries({ queryKey: ['estoque'] })
      toast.ok(`Saldo de ${insumo.nome}: ${formatarQuantidade(m.saldo_apos)} ${insumo.unidade}.`)
      onClose()
    },
  })
  const v = lerNumero(qtd)
  const valido = tipo === 'ajuste' ? v >= 0 : v > 0
  return (
    <FormModal titulo={`Movimentar · ${insumo.nome}`} enviar="Registrar" onClose={onClose} onSubmit={() => mov.mutate()}
      enviando={mov.isPending} erro={mov.error} desabilitarEnviar={!valido}>
      <p className="muted">Saldo atual: <b>{formatarQuantidade(insumo.estoque_atual)} {insumo.unidade}</b></p>
      <SelectField label="Tipo" value={tipo} onChange={(e) => setTipo(e.target.value as TipoMovimentacao)}>
        {(Object.keys(TIPOS) as TipoMovimentacao[]).map((t) => <option key={t} value={t}>{TIPOS[t]}</option>)}
      </SelectField>
      <MoneyField label={tipo === 'ajuste' ? `Quantidade contada (${insumo.unidade})` : `Quantidade (${insumo.unidade})`} value={qtd} onChange={setQtd} placeholder="0,000" required autoFocus
        hint={tipo === 'ajuste' ? 'O saldo passa a ser exatamente a quantidade contada.' : tipo === 'saida' ? 'Perda, consumo interno… Não pode passar do saldo.' : undefined} />
      <TextAreaField label="Motivo (opcional)" maxLength={255} value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={2} placeholder="Ex.: compra do fornecedor, contagem do dia" />
    </FormModal>
  )
}

/* ---------- Histórico ---------- */
function HistoricoModal({ insumo, onClose }: { insumo: Insumo; onClose: () => void }) {
  const [tipo, setTipo] = useState<'' | TipoMovimentacao>('')
  const [offset, setOffset] = useState(0)
  const q = useQuery({
    queryKey: ['estoque', 'mov', insumo.id, tipo, offset],
    queryFn: () => estoqueApi.movimentacoes(insumo.id, { tipo: tipo || undefined, limit: LIM, offset }),
    placeholderData: (p) => p,
  })
  return (
    <Modal titulo={`Movimentações · ${insumo.nome}`} size="xl" onClose={onClose} footer={<Button onClick={onClose}>Fechar</Button>}>
      <SelectField label="Tipo" value={tipo} onChange={(e) => { setTipo(e.target.value as '' | TipoMovimentacao); setOffset(0) }} style={{ maxWidth: 240 }}>
        <option value="">Todos</option>
        {(Object.keys(TIPOS) as TipoMovimentacao[]).map((t) => <option key={t} value={t}>{TIPOS[t]}</option>)}
      </SelectField>
      {q.isPending ? <Spinner /> : q.isError ? <ErroConsulta erro={q.error} /> : q.data.itens.length === 0 ? <EmptyState texto="Sem movimentações" /> : (
        <div className="table-wrap"><table className="tbl">
          <thead><tr><th>Quando</th><th>Tipo</th><th className="right">Quantidade</th><th className="right">Saldo antes</th><th className="right">Saldo depois</th><th>Motivo</th></tr></thead>
          <tbody>{q.data.itens.map((m) => (
            <tr key={m.id}><td className="nowrap">{formatarDataHora(m.criado_em)}</td>
              <td><Badge tone={m.tipo === 'entrada' ? 'ok' : m.tipo === 'saida' ? 'warn' : 'info'}>{TIPOS[m.tipo]}</Badge></td>
              <td className="right num">{formatarQuantidade(m.quantidade)} {insumo.unidade}</td>
              <td className="right num">{formatarQuantidade(m.saldo_antes)}</td><td className="right num">{formatarQuantidade(m.saldo_apos)}</td>
              <td>{m.motivo ?? '—'}</td></tr>
          ))}</tbody>
        </table></div>
      )}
      {q.data && <Pager total={q.data.total} limit={LIM} offset={offset} onChange={setOffset} />}
    </Modal>
  )
}

/* ---------- Aba Insumos ---------- */
function NivelBadge({ i }: { i: Insumo }) {
  if (!i.ativo) return <Badge>Inativo</Badge>
  if (Number(i.estoque_atual) <= 0) return <Badge tone="bad">Zerado</Badge>
  if (i.abaixo_do_minimo) return <Badge tone="warn">Abaixo do mínimo</Badge>
  return <Badge tone="ok">Ok</Badge>
}

function AbaInsumos({ somenteAlertas }: { somenteAlertas?: boolean }) {
  const qc = useQueryClient()
  const toast = useToast()
  const [busca, setBusca] = useState('')
  const [abaixo, setAbaixo] = useState(false)
  const [inativos, setInativos] = useState(false)
  const [offset, setOffset] = useState(0)
  const [modal, setModal] = useState<{ tipo: 'novo' | 'editar' | 'mov' | 'hist'; insumo?: Insumo } | null>(null)

  const q = useQuery({
    queryKey: ['estoque', 'insumos', somenteAlertas, busca, abaixo, inativos, offset],
    queryFn: () => somenteAlertas
      ? estoqueApi.alertas({ limit: 100, offset })
      : estoqueApi.insumos({ q: busca.trim() || undefined, abaixo_do_minimo: abaixo || undefined, ativo: inativos ? undefined : true, limit: LIM, offset }),
    placeholderData: (p) => p,
  })
  const alternar = useMutation({
    mutationFn: (i: Insumo) => (i.ativo ? estoqueApi.desativarInsumo(i.id) : estoqueApi.ativarInsumo(i.id)),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['estoque'] }) },
    onError: (e) => toast.erro(e),
  })
  const lim = somenteAlertas ? 100 : LIM

  return (
    <Painel titulo={somenteAlertas ? 'Alertas de estoque baixo' : 'Insumos'} acoes={!somenteAlertas && <Button icon="plus" onClick={() => setModal({ tipo: 'novo' })}>Novo insumo</Button>}>
      {!somenteAlertas && (
        <div className="filters">
          <TextField label="Buscar" placeholder="Nome do insumo" value={busca} onChange={(e) => { setBusca(e.target.value); setOffset(0) }} />
          <div className="row" style={{ alignSelf: 'flex-end' }}>
            <Check label="Só abaixo do mínimo" checked={abaixo} onChange={(e) => { setAbaixo(e.target.checked); setOffset(0) }} />
            <Check label="Mostrar inativos" checked={inativos} onChange={(e) => { setInativos(e.target.checked); setOffset(0) }} />
          </div>
        </div>
      )}
      {somenteAlertas && <p className="muted">Insumos ativos cujo saldo está abaixo do estoque mínimo. Registre uma entrada quando repor.</p>}
      {q.isPending ? <Spinner /> : q.isError ? <ErroConsulta erro={q.error} onRetry={() => void q.refetch()} /> : q.data.itens.length === 0 ? (
        <EmptyState texto={somenteAlertas ? 'Nenhum alerta 🎉' : 'Nenhum insumo encontrado'} detalhe={somenteAlertas ? 'Todos os insumos estão acima do mínimo.' : 'Cadastre os insumos para controlar o estoque.'} />
      ) : (
        <div className="table-wrap"><table className="tbl">
          <thead><tr><th>Insumo</th><th className="right">Saldo</th><th className="right">Mínimo</th><th>Situação</th><th /></tr></thead>
          <tbody>{q.data.itens.map((i) => (
            <tr key={i.id} className={i.ativo ? '' : 'off'}>
              <td><b>{i.nome}</b></td>
              <td className="right num">{formatarQuantidade(i.estoque_atual)} {i.unidade}</td>
              <td className="right num">{formatarQuantidade(i.estoque_minimo)} {i.unidade}</td>
              <td><NivelBadge i={i} /></td>
              <td><div className="actions">
                <Button size="sm" variant="secondary" disabled={!i.ativo} onClick={() => setModal({ tipo: 'mov', insumo: i })}>Movimentar</Button>
                <Button size="sm" variant="ghost" onClick={() => setModal({ tipo: 'hist', insumo: i })}>Histórico</Button>
                {!somenteAlertas && <Button size="sm" variant="ghost" onClick={() => setModal({ tipo: 'editar', insumo: i })}>Editar</Button>}
                {!somenteAlertas && <Button size="sm" variant="ghost" loading={alternar.isPending && alternar.variables?.id === i.id} onClick={() => alternar.mutate(i)}>{i.ativo ? 'Desativar' : 'Reativar'}</Button>}
              </div></td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      {q.data && <Pager total={q.data.total} limit={lim} offset={offset} onChange={setOffset} />}
      {modal?.tipo === 'novo' && <InsumoModal onClose={() => setModal(null)} />}
      {modal?.tipo === 'editar' && <InsumoModal insumo={modal.insumo} onClose={() => setModal(null)} />}
      {modal?.tipo === 'mov' && <MovimentarModal insumo={modal.insumo!} onClose={() => setModal(null)} />}
      {modal?.tipo === 'hist' && <HistoricoModal insumo={modal.insumo!} onClose={() => setModal(null)} />}
    </Painel>
  )
}

/* ---------- Aba Fichas técnicas ---------- */
function AbaFichas() {
  const [produtoId, setProdutoId] = useState('')
  const [alvo, setAlvo] = useState<AlvoFicha | null>(null)
  const produtos = useQuery({ queryKey: ['cardapio', 'produtos', 'todos'], queryFn: () => cardapioApi.produtos.todos() })
  const tamanhos = useQuery({ queryKey: ['cardapio', 'tamanhos', 'todos'], queryFn: () => cardapioApi.tamanhos.todos() })
  const adicionais = useQuery({ queryKey: ['cardapio', 'adicionais', 'todos'], queryFn: () => cardapioApi.adicionais.todos() })
  const produto = produtos.data?.find((p) => String(p.id) === produtoId)

  return (
    <div className="grid cols-2">
      <Painel titulo="Produtos">
        <p className="muted">A ficha é por produto <b>e tamanho</b>: um açaí 500 ml gasta mais polpa que um de 300 ml.</p>
        {produtos.isPending ? <Spinner /> : produtos.isError ? <ErroConsulta erro={produtos.error} /> : (
          <>
            <SelectField label="Produto" value={produtoId} onChange={(e) => setProdutoId(e.target.value)}>
              <option value="">Selecione…</option>
              {produtos.data.map((p) => <option key={p.id} value={p.id}>{p.nome}{p.ativo ? '' : ' (inativo)'}</option>)}
            </SelectField>
            {produto && (produto.precos.length === 0 ? <Alert tone="warn">Este produto ainda não tem preço por tamanho. Defina em Cardápio.</Alert> : (
              <div className="table-wrap"><table className="tbl" style={{ minWidth: 0 }}>
                <thead><tr><th>Tamanho</th><th className="right">Preço</th><th /></tr></thead>
                <tbody>{produto.precos.map((pr) => {
                  const t = tamanhos.data?.find((x) => x.id === pr.tamanho_id)
                  return <tr key={pr.tamanho_id}><td>{t?.nome ?? `#${pr.tamanho_id}`}</td><td className="right num">{formatarMoeda(pr.preco)}</td>
                    <td className="right"><Button size="sm" variant="secondary" icon="flask" onClick={() => setAlvo({ tipo: 'produto', produtoId: produto.id, tamanhoId: pr.tamanho_id, titulo: `${produto.nome} ${t?.nome ?? ''}` })}>Ficha</Button></td></tr>
                })}</tbody>
              </table></div>
            ))}
          </>
        )}
      </Painel>
      <Painel titulo="Adicionais">
        {adicionais.isPending ? <Spinner /> : adicionais.isError ? <ErroConsulta erro={adicionais.error} /> : adicionais.data.length === 0 ? <EmptyState texto="Nenhum adicional cadastrado" /> : (
          <div className="table-wrap"><table className="tbl" style={{ minWidth: 0 }}>
            <tbody>{adicionais.data.map((a) => (
              <tr key={a.id} className={a.ativo ? '' : 'off'}><td><b>{a.nome}</b> <span className="muted small">+{formatarMoeda(a.preco)}</span></td>
                <td className="right"><Button size="sm" variant="secondary" icon="flask" onClick={() => setAlvo({ tipo: 'adicional', adicionalId: a.id, titulo: a.nome })}>Ficha</Button></td></tr>
            ))}</tbody>
          </table></div>
        )}
      </Painel>
      {alvo && <FichaTecnicaModal alvo={alvo} onClose={() => setAlvo(null)} />}
    </div>
  )
}

export default function EstoquePage() {
  const [aba, setAba] = useState<'insumos' | 'alertas' | 'fichas'>('insumos')
  const alertas = useQuery({ queryKey: ['estoque', 'alertas-total'], queryFn: () => estoqueApi.alertas({ limit: 1 }) })
  return (
    <>
      <PageHeader titulo="Estoque" subtitulo="Insumos, entradas e saídas, alertas de reposição e fichas técnicas." />
      <Tabs value={aba} onChange={setAba} itens={[
        { id: 'insumos', label: 'Insumos' },
        { id: 'alertas', label: 'Alertas', count: alertas.data?.total },
        { id: 'fichas', label: 'Fichas técnicas' },
      ]} />
      {aba === 'insumos' && <AbaInsumos />}
      {aba === 'alertas' && <AbaInsumos somenteAlertas />}
      {aba === 'fichas' && <AbaFichas />}
    </>
  )
}
