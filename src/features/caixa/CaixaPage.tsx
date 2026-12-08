import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PageHeader } from '@/components/ui/PageHeader'
import { EmptyState } from '@/components/ui/EmptyState'
import { Spinner } from '@/components/ui/Spinner'
import { useToast } from '@/components/Toast'
import {
  Alert, Badge, Button, ErroConsulta, FormModal, Modal, MoneyField, Pager, Painel, Stat, Tabs, TextAreaField, TextField,
} from '@/components/ui/kit'
import { codigoDe, statusDe } from '@/lib/errors'
import {
  centavos, deCentavos, fimDoDia, formatarDataHora, formatarMoeda, inicioDoDia, lerNumero, paraDinheiroApi, ROTULO_FORMA,
} from '@/lib/format'
import { caixaApi, type SessaoDetalhe, type TipoMovimento } from './api'

/* ---------- Abrir ---------- */
function AbrirCaixa() {
  const qc = useQueryClient()
  const toast = useToast()
  const [valor, setValor] = useState('')
  const [obs, setObs] = useState('')
  const abrir = useMutation({
    mutationFn: () => caixaApi.abrir(paraDinheiroApi(valor), obs.trim() || undefined),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['caixa'] }); toast.ok('Caixa aberto.') },
  })
  return (
    <Painel titulo="Abrir caixa">
      <p className="muted">Não há caixa aberto. Sem caixa aberto, nenhuma comanda pode ser fechada. Informe o troco inicial (o dinheiro que já está na gaveta).</p>
      <form className="stack" style={{ maxWidth: 420 }} onSubmit={(e) => { e.preventDefault(); if (!(lerNumero(valor) >= 0)) return; abrir.mutate() }}>
        <MoneyField label="Troco inicial (R$)" value={valor} onChange={setValor} required autoFocus />
        <TextAreaField label="Observação (opcional)" maxLength={500} value={obs} onChange={(e) => setObs(e.target.value)} />
        {abrir.error && <Alert tone="error">{codigoDe(abrir.error) === 'caixa_ja_aberto' ? 'Já existe um caixa aberto. Atualize a página.' : (abrir.error as Error).message}</Alert>}
        <div><Button type="submit" icon="wallet" size="lg" loading={abrir.isPending} disabled={!(lerNumero(valor) >= 0)}>Abrir caixa</Button></div>
      </form>
    </Painel>
  )
}

/* ---------- Sangria / suprimento ---------- */
function MovimentoModal({ sessao, tipo, onClose }: { sessao: SessaoDetalhe; tipo: TipoMovimento; onClose: () => void }) {
  const qc = useQueryClient()
  const toast = useToast()
  const [valor, setValor] = useState('')
  const [motivo, setMotivo] = useState('')
  const mov = useMutation({
    mutationFn: () => caixaApi.movimentar(sessao.id, { tipo, valor: paraDinheiroApi(valor), motivo: motivo.trim() }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['caixa'] }); toast.ok(tipo === 'sangria' ? 'Sangria registrada.' : 'Suprimento registrado.'); onClose() },
  })
  const v = lerNumero(valor)
  return (
    <FormModal titulo={tipo === 'sangria' ? 'Sangria (retirada)' : 'Suprimento (reforço)'} enviar="Registrar" onClose={onClose}
      onSubmit={() => mov.mutate()} enviando={mov.isPending} erro={mov.error} desabilitarEnviar={!(v > 0) || !motivo.trim()}>
      <p className="muted">{tipo === 'sangria' ? `Retira dinheiro da gaveta. Saldo em dinheiro agora: ${formatarMoeda(sessao.saldo_dinheiro)}.` : 'Coloca dinheiro na gaveta (ex.: troco).'}</p>
      <MoneyField label="Valor (R$)" value={valor} onChange={setValor} required autoFocus />
      <TextField label="Motivo" required maxLength={255} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder={tipo === 'sangria' ? 'Ex.: pagamento de fornecedor' : 'Ex.: reforço de troco'} />
    </FormModal>
  )
}

/* ---------- Fechar ---------- */
function FecharCaixaModal({ sessao, onClose }: { sessao: SessaoDetalhe; onClose: () => void }) {
  const qc = useQueryClient()
  const [contado, setContado] = useState('')
  const [obs, setObs] = useState('')
  const [fechada, setFechada] = useState<SessaoDetalhe | null>(null)
  const fechar = useMutation({
    mutationFn: () => caixaApi.fechar(sessao.id, paraDinheiroApi(contado), obs.trim() || undefined),
    onSuccess: (s) => { setFechada(s); void qc.invalidateQueries({ queryKey: ['caixa'] }) },
  })
  const v = lerNumero(contado)
  const esperado = centavos(sessao.saldo_dinheiro) + 0
  const dif = v >= 0 ? Math.round(v * 100) - esperado : null
  const precisaJustificar = codigoDe(fechar.error) === 'justificativa_obrigatoria'

  if (fechada) {
    const d = Number(fechada.diferenca ?? 0)
    return (
      <Modal titulo="Caixa fechado" onClose={onClose} footer={<Button onClick={onClose}>Concluir</Button>}>
        <div className="summary">
          <div><span>Valor esperado</span><span className="num">{formatarMoeda(fechada.valor_esperado)}</span></div>
          <div><span>Valor contado</span><span className="num">{formatarMoeda(fechada.valor_contado)}</span></div>
          <div className="big" style={{ color: d === 0 ? 'var(--success)' : 'var(--error)' }}>
            <span>{d === 0 ? 'Sem diferença' : d > 0 ? 'Sobra' : 'Falta'}</span><span className="num">{formatarMoeda(Math.abs(d))}</span>
          </div>
        </div>
        {fechada.observacao && <p className="muted">Observação: {fechada.observacao}</p>}
      </Modal>
    )
  }

  return (
    <FormModal titulo="Fechar caixa" enviar="Fechar caixa" onClose={onClose} onSubmit={() => fechar.mutate()}
      enviando={fechar.isPending} erro={fechar.error} desabilitarEnviar={!(v >= 0)}>
      <p className="muted">Conte o dinheiro da gaveta e informe o total. Depois de fechado, o caixa não recebe mais pagamentos.</p>
      <MoneyField label="Dinheiro contado (R$)" value={contado} onChange={setContado} required autoFocus />
      {dif !== null && (
        <div className="summary" aria-live="polite">
          <div><span>Esperado em dinheiro</span><span className="num">{formatarMoeda(sessao.saldo_dinheiro)}</span></div>
          <div className="big" style={{ color: dif === 0 ? 'var(--success)' : 'var(--warning)' }}>
            <span>{dif === 0 ? 'Confere' : dif > 0 ? 'Sobra' : 'Falta'}</span><span className="num">{formatarMoeda(deCentavos(Math.abs(dif)))}</span>
          </div>
        </div>
      )}
      <TextAreaField label={dif !== null && dif !== 0 ? 'Justificativa da diferença' : 'Observação (opcional)'} required={precisaJustificar || (dif !== null && dif !== 0)}
        error={precisaJustificar ? 'Explique a diferença entre o contado e o esperado.' : null} maxLength={500} value={obs} onChange={(e) => setObs(e.target.value)} />
    </FormModal>
  )
}

/* ---------- Detalhe da sessão (resumo) ---------- */
function ResumoSessao({ s }: { s: SessaoDetalhe }) {
  const formas = Object.entries(s.resumo_por_forma)
  const totalVendas = formas.reduce((acc, [, v]) => acc + centavos(v ?? 0), 0)
  return (
    <>
      <div className="grid cols-4">
        <Stat label="Troco inicial" value={formatarMoeda(s.valor_abertura)} />
        <Stat label="Saldo em dinheiro" value={formatarMoeda(s.saldo_dinheiro)} sub="gaveta, agora" />
        <Stat label="Suprimentos" value={formatarMoeda(s.total_suprimentos)} />
        <Stat label="Sangrias" value={formatarMoeda(s.total_sangrias)} />
      </div>
      <div className="grid cols-2">
        <div className="stack-sm">
          <h3>Recebido por forma de pagamento</h3>
          {formas.length === 0 ? <p className="muted">Nenhum pagamento ainda.</p> : (
            <div className="table-wrap"><table className="tbl" style={{ minWidth: 0 }}>
              <tbody>
                {formas.map(([f, v]) => <tr key={f}><td>{ROTULO_FORMA[f]}</td><td className="right num">{formatarMoeda(v)}</td></tr>)}
                <tr><td><b>Total</b></td><td className="right num"><b>{formatarMoeda(deCentavos(totalVendas))}</b></td></tr>
              </tbody>
            </table></div>
          )}
        </div>
        <div className="stack-sm">
          <h3>Movimentos de gaveta</h3>
          {s.movimentos.length === 0 ? <p className="muted">Nenhuma sangria ou suprimento.</p> : (
            <div className="table-wrap"><table className="tbl" style={{ minWidth: 0 }}>
              <thead><tr><th>Quando</th><th>Tipo</th><th>Motivo</th><th className="right">Valor</th></tr></thead>
              <tbody>{s.movimentos.map((m) => (
                <tr key={m.id}><td className="nowrap">{formatarDataHora(m.criado_em)}</td>
                  <td><Badge tone={m.tipo === 'sangria' ? 'warn' : 'ok'}>{m.tipo === 'sangria' ? 'Sangria' : 'Suprimento'}</Badge></td>
                  <td>{m.motivo}</td><td className="right num">{formatarMoeda(m.valor)}</td></tr>
              ))}</tbody>
            </table></div>
          )}
        </div>
      </div>
    </>
  )
}

/* ---------- Histórico ---------- */
function Historico() {
  const [de, setDe] = useState('')
  const [ate, setAte] = useState('')
  const [offset, setOffset] = useState(0)
  const [aberta, setAberta] = useState<number | null>(null)
  const f = { de: de ? inicioDoDia(de) : undefined, ate: ate ? fimDoDia(ate) : undefined, limit: 15, offset }
  const q = useQuery({ queryKey: ['caixa', 'sessoes', f], queryFn: () => caixaApi.listar(f), placeholderData: (p) => p })
  const det = useQuery({ queryKey: ['caixa', 'sessao', aberta], queryFn: () => caixaApi.obter(aberta!), enabled: aberta !== null })

  return (
    <Painel titulo="Histórico de sessões">
      <div className="filters">
        <TextField label="De" type="date" value={de} onChange={(e) => { setDe(e.target.value); setOffset(0) }} />
        <TextField label="Até" type="date" value={ate} onChange={(e) => { setAte(e.target.value); setOffset(0) }} />
      </div>
      {q.isPending ? <Spinner /> : q.isError ? <ErroConsulta erro={q.error} onRetry={() => void q.refetch()} /> : q.data.itens.length === 0 ? <EmptyState texto="Nenhuma sessão encontrada" /> : (
        <div className="table-wrap"><table className="tbl">
          <thead><tr><th>#</th><th>Aberta em</th><th>Fechada em</th><th className="right">Esperado</th><th className="right">Contado</th><th className="right">Diferença</th><th>Situação</th></tr></thead>
          <tbody>{q.data.itens.map((s) => (
            <tr key={s.id} className="clickable" onClick={() => setAberta(s.id)} tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') setAberta(s.id) }}>
              <td>{s.id}</td><td>{formatarDataHora(s.aberta_em)}</td><td>{formatarDataHora(s.fechada_em)}</td>
              <td className="right num">{formatarMoeda(s.valor_esperado)}</td><td className="right num">{formatarMoeda(s.valor_contado)}</td>
              <td className="right num" style={{ color: Number(s.diferenca ?? 0) !== 0 ? 'var(--error)' : undefined }}>{formatarMoeda(s.diferenca)}</td>
              <td><Badge tone={s.status === 'aberta' ? 'ok' : 'muted'}>{s.status === 'aberta' ? 'Aberta' : 'Fechada'}</Badge></td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      {q.data && <Pager total={q.data.total} limit={15} offset={offset} onChange={setOffset} />}
      {aberta !== null && (
        <Modal titulo={`Sessão de caixa #${aberta}`} size="xl" onClose={() => setAberta(null)} footer={<Button onClick={() => setAberta(null)}>Fechar</Button>}>
          {det.isPending ? <Spinner /> : det.isError ? <ErroConsulta erro={det.error} /> : (
            <>
              <p className="muted">Aberta {formatarDataHora(det.data.aberta_em)}{det.data.fechada_em && ` · fechada ${formatarDataHora(det.data.fechada_em)}`}{det.data.observacao && ` · ${det.data.observacao}`}</p>
              <ResumoSessao s={det.data} />
            </>
          )}
        </Modal>
      )}
    </Painel>
  )
}

/* ---------- Página ---------- */
export default function CaixaPage() {
  const [aba, setAba] = useState<'atual' | 'historico'>('atual')
  const [modal, setModal] = useState<'sangria' | 'suprimento' | 'fechar' | null>(null)
  const atual = useQuery({
    queryKey: ['caixa', 'atual'],
    queryFn: async () => {
      try { return await caixaApi.atual() }
      catch (e) { if (statusDe(e) === 404 || codigoDe(e) === 'nenhuma_sessao_aberta') return null; throw e }
    },
  })
  const s = atual.data

  return (
    <>
      <PageHeader titulo="Caixa" subtitulo="Abertura com troco inicial, sangria, suprimento e fechamento com conferência.">
        {s && aba === 'atual' && (
          <>
            <Button variant="secondary" icon="arrowup" onClick={() => setModal('suprimento')}>Suprimento</Button>
            <Button variant="secondary" icon="arrowdown" onClick={() => setModal('sangria')}>Sangria</Button>
            <Button icon="power" onClick={() => setModal('fechar')}>Fechar caixa</Button>
          </>
        )}
      </PageHeader>
      <Tabs value={aba} onChange={setAba} itens={[{ id: 'atual', label: 'Sessão atual' }, { id: 'historico', label: 'Histórico' }]} />

      {aba === 'historico' ? <Historico /> : atual.isPending ? <Spinner /> : atual.isError ? <ErroConsulta erro={atual.error} onRetry={() => void atual.refetch()} /> : !s ? <AbrirCaixa /> : (
        <Painel titulo={`Caixa aberto · sessão #${s.id}`} acoes={<Badge tone="ok">Aberto desde {formatarDataHora(s.aberta_em)}</Badge>}>
          <ResumoSessao s={s} />
        </Painel>
      )}

      {s && modal && modal !== 'fechar' && <MovimentoModal sessao={s} tipo={modal} onClose={() => setModal(null)} />}
      {s && modal === 'fechar' && <FecharCaixaModal sessao={s} onClose={() => setModal(null)} />}
    </>
  )
}
