import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PageHeader } from '@/components/ui/PageHeader'
import { EmptyState } from '@/components/ui/EmptyState'
import { Spinner } from '@/components/ui/Spinner'
import { useToast } from '@/components/Toast'
import {
  Alert, Badge, Button, ErroConsulta, FormModal, IconButton, Pager, Painel, SelectField, Tabs, TextAreaField, TextField,
} from '@/components/ui/kit'
import { useAuth } from '@/features/auth/AuthContext'
import { fimDoDia, formatarDataHora, formatarHora, formatarMoeda, inicioDoDia, ROTULO_FORMA } from '@/lib/format'
import type { OrigemComanda, StatusComanda } from '@/types/common'
import { comandasApi, type ComandaDetalhe, type ComandaResumo, type ItemComanda } from './api'
import { FecharComandaModal } from './FecharComandaModal'
import { LancarItemModal } from './LancarItemModal'

const LIMITE = 15
const num = (id: number) => String(id).padStart(4, '0')
const ROTULO_ORIGEM: Record<OrigemComanda, string> = { balcao: 'Balcão', whatsapp: 'WhatsApp' }

/* ---------- Nova comanda ---------- */
function NovaComandaModal({ onClose, onCriada }: { onClose: () => void; onCriada: (c: ComandaDetalhe) => void }) {
  const qc = useQueryClient()
  const [nome, setNome] = useState('')
  const [contato, setContato] = useState('')
  const [origem, setOrigem] = useState<OrigemComanda>('balcao')
  const [obs, setObs] = useState('')
  const criar = useMutation({
    mutationFn: () => comandasApi.abrir({
      cliente_nome: nome.trim(), origem,
      cliente_contato: contato.trim() || undefined, observacao: obs.trim() || undefined,
    }),
    onSuccess: (c) => { void qc.invalidateQueries({ queryKey: ['comandas'] }); onCriada(c) },
  })
  return (
    <FormModal titulo="Nova comanda" enviar="Abrir comanda" onClose={onClose} onSubmit={() => criar.mutate()}
      enviando={criar.isPending} erro={criar.error} desabilitarEnviar={!nome.trim()}>
      <TextField label="Nome do cliente" required maxLength={120} value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Carla" />
      <div className="grid cols-2">
        <TextField label="Contato (opcional)" maxLength={60} value={contato} onChange={(e) => setContato(e.target.value)} placeholder="Telefone" />
        <SelectField label="Origem" value={origem} onChange={(e) => setOrigem(e.target.value as OrigemComanda)}>
          <option value="balcao">Balcão</option>
        </SelectField>
      </div>
      <TextAreaField label="Observação (opcional)" maxLength={500} value={obs} onChange={(e) => setObs(e.target.value)} />
    </FormModal>
  )
}

/* ---------- Editar item ---------- */
function EditarItemModal({ comandaId, item, onClose }: { comandaId: number; item: ItemComanda; onClose: () => void }) {
  const qc = useQueryClient()
  const [obs, setObs] = useState(item.observacao ?? '')
  const salvar = useMutation({
    mutationFn: () => comandasApi.editarItem(comandaId, item.id, { observacao: obs.trim() }), // "" limpa
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['comandas'] }); onClose() },
  })
  return (
    <FormModal titulo={`Observação · ${item.nome_produto}`} onClose={onClose} onSubmit={() => salvar.mutate()} enviando={salvar.isPending} erro={salvar.error}>
      <TextAreaField label="Observação do item" maxLength={500} value={obs} onChange={(e) => setObs(e.target.value)} hint="Deixe em branco para remover." />
    </FormModal>
  )
}

/* ---------- Cancelar ---------- */
function CancelarModal({ comanda, onClose }: { comanda: ComandaDetalhe; onClose: () => void }) {
  const qc = useQueryClient()
  const toast = useToast()
  const [motivo, setMotivo] = useState('')
  const cancelar = useMutation({
    mutationFn: () => comandasApi.cancelar(comanda.id, motivo.trim() || undefined),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['comandas'] }); toast.ok(`Comanda ${num(comanda.id)} cancelada.`); onClose() },
  })
  return (
    <FormModal titulo={`Cancelar comanda ${num(comanda.id)}`} enviar="Cancelar comanda" onClose={onClose}
      onSubmit={() => cancelar.mutate()} enviando={cancelar.isPending} erro={cancelar.error}>
      <p>Os itens não serão cobrados e o estoque <b>não</b> é alterado (a baixa só acontece no fechamento).</p>
      <TextAreaField label="Motivo" maxLength={255} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: cliente desistiu" autoFocus />
    </FormModal>
  )
}

/* ---------- Detalhe ---------- */
function Detalhe({ id, onNova }: { id: number; onNova: () => void }) {
  const qc = useQueryClient()
  const toast = useToast()
  const { temPapel } = useAuth()
  const q = useQuery({ queryKey: ['comandas', 'detalhe', id], queryFn: () => comandasApi.obter(id) })
  const [modal, setModal] = useState<'item' | 'fechar' | 'cancelar' | null>(null)
  const [editando, setEditando] = useState<ItemComanda | null>(null)

  const mudarQtd = useMutation({
    mutationFn: ({ item, quantidade }: { item: ItemComanda; quantidade: number }) => comandasApi.editarItem(id, item.id, { quantidade }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['comandas'] }),
    onError: (e) => toast.erro(e),
  })
  const remover = useMutation({
    mutationFn: (item: ItemComanda) => comandasApi.removerItem(id, item.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['comandas'] }),
    onError: (e) => toast.erro(e),
  })

  if (q.isPending) return <Painel><Spinner /></Painel>
  if (q.isError) return <Painel><ErroConsulta erro={q.error} onRetry={() => void q.refetch()} /></Painel>
  const c = q.data
  const aberta = c.status === 'aberta'
  const podeFechar = temPapel('admin', 'gerente', 'caixa')

  return (
    <Painel>
      <div className="panel-head">
        <div className="stack-sm">
          <h2>Comanda {num(c.id)} · {c.cliente_nome}</h2>
          <div className="row">
            <Badge tone={aberta ? 'ok' : c.status === 'fechada' ? 'best' : 'muted'}>{c.status === 'aberta' ? 'Aberta' : c.status === 'fechada' ? 'Fechada' : 'Cancelada'}</Badge>
            <span className="muted">Origem: {ROTULO_ORIGEM[c.origem]} · aberta {formatarDataHora(c.aberta_em)}{c.fechada_em && ` · encerrada ${formatarDataHora(c.fechada_em)}`}</span>
          </div>
          {(c.cliente_contato || c.observacao) && (
            <p className="muted">{c.cliente_contato && <>Contato: {c.cliente_contato}. </>}{c.observacao && <>Obs.: {c.observacao}</>}</p>
          )}
        </div>
      </div>

      {aberta && <Alert>O preço vem do cardápio e fica congelado no item. O atendente não digita valores.</Alert>}

      {c.itens.length === 0 ? (
        <EmptyState texto="Comanda sem itens" detalhe={aberta ? 'Lance o primeiro item para começar.' : undefined}>
          {aberta && <Button icon="plus" onClick={() => setModal('item')}>Lançar item</Button>}
        </EmptyState>
      ) : (
        <div className="table-wrap">
          <table className="tbl">
            <thead><tr><th>Item</th><th>Tamanho</th><th>Adicionais / observação</th><th className="right">Qtd</th><th className="right">Preço un.</th><th className="right">Subtotal</th>{aberta && <th />}</tr></thead>
            <tbody>
              {c.itens.map((i) => (
                <tr key={i.id}>
                  <td><b>{i.nome_produto}</b></td>
                  <td>{i.nome_tamanho}</td>
                  <td>
                    {i.adicionais.length === 0 && !i.observacao && '—'}
                    {i.adicionais.map((a) => `${a.quantidade > 1 ? `${a.quantidade}× ` : ''}${a.nome} (+${formatarMoeda(a.preco_unitario)})`).join(' · ')}
                    {i.observacao && <div className="muted small">“{i.observacao}”</div>}
                  </td>
                  <td className="right">
                    {aberta ? (
                      <div className="stepper" role="group" aria-label={`Quantidade de ${i.nome_produto}`}>
                        <button type="button" aria-label="Diminuir" disabled={i.quantidade <= 1 || mudarQtd.isPending} onClick={() => mudarQtd.mutate({ item: i, quantidade: i.quantidade - 1 })}>−</button>
                        <span>{i.quantidade}</span>
                        <button type="button" aria-label="Aumentar" disabled={i.quantidade >= 99 || mudarQtd.isPending} onClick={() => mudarQtd.mutate({ item: i, quantidade: i.quantidade + 1 })}>+</button>
                      </div>
                    ) : i.quantidade}
                  </td>
                  <td className="right num">{formatarMoeda(i.preco_unitario)}</td>
                  <td className="right num">{formatarMoeda(i.subtotal)}</td>
                  {aberta && (
                    <td><div className="actions">
                      <IconButton icon="edit" label={`Editar observação de ${i.nome_produto}`} onClick={() => setEditando(i)} />
                      <IconButton icon="trash" label={`Remover ${i.nome_produto}`} disabled={remover.isPending} onClick={() => remover.mutate(i)} />
                    </div></td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="total-line">
        <span>Total da comanda</span><span className="total-big num">{formatarMoeda(c.total)}</span>
      </div>

      {c.status === 'fechada' && c.pagamentos && c.pagamentos.length > 0 && (
        <div className="stack-sm">
          <h3>Pagamentos</h3>
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>Forma</th><th className="right">Valor</th><th className="right">Recebido</th><th className="right">Troco</th></tr></thead>
              <tbody>{c.pagamentos.map((p) => (
                <tr key={p.id}><td>{ROTULO_FORMA[p.forma]}</td><td className="right num">{formatarMoeda(p.valor)}</td><td className="right num">{formatarMoeda(p.valor_recebido)}</td><td className="right num">{formatarMoeda(p.troco)}</td></tr>
              ))}</tbody>
            </table>
          </div>
          {Number(c.troco) > 0 && <p className="muted">Troco devolvido: <b>{formatarMoeda(c.troco)}</b></p>}
        </div>
      )}

      {aberta && (
        <>
          {!podeFechar && <p className="muted small">Você lança os itens; o fechamento e o pagamento são feitos pelo caixa, gerente ou administrador.</p>}
          <div className="row end">
            <Button variant="ghost" icon="x" onClick={() => setModal('cancelar')}>Cancelar comanda</Button>
            <Button variant="secondary" icon="plus" onClick={() => setModal('item')}>Lançar item</Button>
            {podeFechar && <Button icon="check" disabled={c.itens.length === 0} onClick={() => setModal('fechar')}>Fechar comanda</Button>}
          </div>
        </>
      )}
      {!aberta && <div className="row end"><Button variant="secondary" icon="plus" onClick={onNova}>Nova comanda</Button></div>}

      {modal === 'item' && <LancarItemModal comandaId={c.id} onClose={() => setModal(null)} />}
      {modal === 'fechar' && <FecharComandaModal comanda={c} podeVerCaixa={true} onClose={() => setModal(null)} />}
      {modal === 'cancelar' && <CancelarModal comanda={c} onClose={() => setModal(null)} />}
      {editando && <EditarItemModal comandaId={c.id} item={editando} onClose={() => setEditando(null)} />}
    </Painel>
  )
}

/* ---------- Página ---------- */
export default function ComandasPage() {
  const [params, setParams] = useSearchParams()
  const selecionado = Number(params.get('id')) || null
  const [aba, setAba] = useState<StatusComanda>('aberta')
  const [busca, setBusca] = useState('')
  const [origem, setOrigem] = useState<'' | OrigemComanda>('')
  const [de, setDe] = useState('')
  const [ate, setAte] = useState('')
  const [offset, setOffset] = useState(0)
  const [nova, setNova] = useState(false)

  const filtros = {
    status: aba, origem: origem || undefined, cliente: busca.trim() || undefined,
    de: de ? inicioDoDia(de) : undefined, ate: ate ? fimDoDia(ate) : undefined, limit: LIMITE, offset,
  }
  const lista = useQuery({ queryKey: ['comandas', 'lista', filtros], queryFn: () => comandasApi.listar(filtros), placeholderData: (p) => p })
  const totais = useQuery({
    queryKey: ['comandas', 'total-abertas'],
    queryFn: () => comandasApi.listar({ status: 'aberta', limit: 1 }),
  })

  const selecionar = (id: number | null) => setParams(id ? { id: String(id) } : {}, { replace: true })
  const filtrar = <T,>(set: (v: T) => void) => (v: T) => { set(v); setOffset(0) }

  return (
    <>
      <PageHeader titulo="Comandas" subtitulo="Abra a comanda, lance os itens e feche com a forma de pagamento.">
        <Button icon="plus" onClick={() => setNova(true)}>Nova comanda</Button>
      </PageHeader>

      <div className="split">
        <section className="panel side">
          <h2>Comandas</h2>
          <Tabs value={aba} onChange={filtrar(setAba)} label="Situação"
            itens={[{ id: 'aberta', label: 'Abertas', count: totais.data?.total }, { id: 'fechada', label: 'Fechadas' }, { id: 'cancelada', label: 'Canceladas' }]} />
          <div className="filters">
            <TextField label="Buscar por cliente" placeholder="Ex.: Carla" value={busca} onChange={(e) => filtrar(setBusca)(e.target.value)} />
            <SelectField label="Origem" value={origem} onChange={(e) => filtrar(setOrigem)(e.target.value as '' | OrigemComanda)}>
              <option value="">Todas</option><option value="balcao">Balcão</option>
            </SelectField>
            <TextField label="De" type="date" value={de} onChange={(e) => filtrar(setDe)(e.target.value)} />
            <TextField label="Até" type="date" value={ate} onChange={(e) => filtrar(setAte)(e.target.value)} />
          </div>

          {lista.isPending ? <Spinner /> : lista.isError ? <ErroConsulta erro={lista.error} onRetry={() => void lista.refetch()} /> : lista.data.itens.length === 0 ? (
            <EmptyState texto={aba === 'aberta' ? 'Nenhuma comanda aberta' : 'Nenhuma comanda encontrada'} detalhe={aba === 'aberta' ? 'Abra uma nova comanda.' : 'Ajuste os filtros.'} />
          ) : (
            <div className="stack-sm">
              {lista.data.itens.map((c: ComandaResumo) => (
                <button key={c.id} type="button" className={`comanda-card${c.id === selecionado ? ' selected' : ''}`} onClick={() => selecionar(c.id)} aria-pressed={c.id === selecionado}>
                  <div className="row between" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                    <div><b style={{ color: 'var(--gray-900)' }}>{c.cliente_nome}</b><div className="muted small">Comanda {num(c.id)} · {ROTULO_ORIGEM[c.origem]} · {formatarHora(c.aberta_em)}</div></div>
                  </div>
                  <div className="row between" style={{ fontSize: 14 }}>
                    <span className="muted">{c.quantidade_itens} {c.quantidade_itens === 1 ? 'item' : 'itens'}</span>
                    <span className="price num">{formatarMoeda(c.total)}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
          {lista.data && <Pager total={lista.data.total} limit={LIMITE} offset={offset} onChange={setOffset} />}
        </section>

        <div className="main">
          {selecionado ? <Detalhe id={selecionado} onNova={() => setNova(true)} /> : (
            <Painel><EmptyState texto="Selecione uma comanda" detalhe="Escolha uma da lista ou abra uma nova para lançar itens.">
              <Button icon="plus" onClick={() => setNova(true)}>Nova comanda</Button>
            </EmptyState></Painel>
          )}
        </div>
      </div>

      {nova && <NovaComandaModal onClose={() => setNova(false)} onCriada={(c) => { setNova(false); setAba('aberta'); setOffset(0); selecionar(c.id) }} />}
    </>
  )
}
