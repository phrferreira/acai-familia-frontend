import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '@/components/ui/PageHeader'
import { EmptyState } from '@/components/ui/EmptyState'
import { Spinner } from '@/components/ui/Spinner'
import { useToast } from '@/components/Toast'
import { Alert, Badge, Button, ErroConsulta, Painel, SelectField, Stat, TextField, Variacao } from '@/components/ui/kit'
import {
  diasEntre, formatarData, formatarMoeda, formatarPct, formatarQuantidade, hoje, primeiroDiaDoMes, ROTULO_FORMA, somarDias,
} from '@/lib/format'
import { BarChart, BarrasHorizontais } from './Charts'
import { dashboardApi, type Agrupamento, type TipoRelatorio } from './api'

const COR_A = '#6d28a8'
const COR_B = '#d99a28'
const n = Number

function Carga<T>({ q, children }: { q: { isPending: boolean; isError: boolean; error: unknown; data: T | undefined; refetch: () => unknown }; children: (d: T) => React.ReactNode }) {
  if (q.isPending) return <Spinner />
  if (q.isError) return <ErroConsulta erro={q.error} onRetry={() => void q.refetch()} />
  return <>{children(q.data as T)}</>
}

function Exportar({ relatorio, params }: { relatorio: TipoRelatorio; params: Parameters<typeof dashboardApi.exportar>[2] }) {
  const toast = useToast()
  const [busy, setBusy] = useState<string | null>(null)
  async function baixar(f: 'csv' | 'pdf') {
    setBusy(f)
    try { await dashboardApi.exportar(relatorio, f, params) } catch (e) { toast.erro(e) } finally { setBusy(null) }
  }
  return (
    <div className="row" style={{ gap: 6 }}>
      <Button size="sm" variant="secondary" icon="download" loading={busy === 'csv'} onClick={() => void baixar('csv')}>CSV</Button>
      <Button size="sm" variant="secondary" icon="download" loading={busy === 'pdf'} onClick={() => void baixar('pdf')}>PDF</Button>
    </div>
  )
}

const rotuloPonto = (inicio: string, fim: string, ag: Agrupamento) => {
  const d = formatarData(inicio).slice(0, 5)
  if (ag === 'dia') return d
  if (ag === 'mes') return `${inicio.slice(5, 7)}/${inicio.slice(2, 4)}`
  return `${d}–${formatarData(fim).slice(0, 5)}`
}

/* ---------- Visão geral (hoje) ---------- */
function VisaoGeral() {
  const q = useQuery({ queryKey: ['dashboard', 'visao'], queryFn: dashboardApi.visaoGeral, refetchInterval: 60_000 })
  return (
    <Carga q={q}>{(v) => {
      const h = v.vendas_hoje
      const atrasos = v.contas.qtd_atrasadas_pagar + v.contas.qtd_atrasadas_receber
      return (
        <div className="grid cols-4">
          <Stat label="Vendas de hoje" value={formatarMoeda(h.faturamento)}
            sub={<><Variacao pct={h.variacao_pct.faturamento} /> vs. {formatarData(h.mesmo_dia_semana_anterior.data)} ({formatarMoeda(h.mesmo_dia_semana_anterior.faturamento)})</>} />
          <Stat label="Comandas hoje" value={h.qtd_comandas} sub={`Ticket médio ${formatarMoeda(h.ticket_medio)}`} />
          <Stat label="Comandas abertas" value={v.comandas_abertas} />
          <Stat label="Caixa" value={v.caixa.aberto ? 'Aberto' : 'Fechado'} tone={v.caixa.aberto ? undefined : 'warn'}
            sub={v.caixa.aberto ? `Dinheiro na gaveta: ${formatarMoeda(v.caixa.saldo_dinheiro)}` : 'Abra o caixa para receber pagamentos'} />
          <Stat label="Estoque" value={v.estoque.total_zerados + v.estoque.total_criticos} tone={v.estoque.total_zerados > 0 ? 'bad' : v.estoque.total_criticos > 0 ? 'warn' : undefined}
            sub={`${v.estoque.total_zerados} zerado(s) · ${v.estoque.total_criticos} crítico(s)`} />
          <Stat label="Contas atrasadas" value={atrasos} tone={atrasos > 0 ? 'bad' : undefined}
            sub={`Pagar ${formatarMoeda(v.contas.valor_atrasado_pagar)} · Receber ${formatarMoeda(v.contas.valor_atrasado_receber)}`} />
          <Stat label="Vence hoje (a pagar)" value={formatarMoeda(v.contas.vence_hoje_pagar)} />
        </div>
      )
    }}</Carga>
  )
}

/* ---------- Vendas ---------- */
function Vendas({ p, ag }: { p: { de: string; ate: string }; ag: Agrupamento }) {
  const resumo = useQuery({ queryKey: ['dashboard', 'resumo', p], queryFn: () => dashboardApi.resumo(p) })
  const serie = useQuery({ queryKey: ['dashboard', 'serie', p, ag], queryFn: () => dashboardApi.serie({ ...p, agrupamento: ag }) })
  const [ordem, setOrdem] = useState<'quantidade' | 'receita'>('quantidade')
  const mais = useQuery({ queryKey: ['dashboard', 'mais', p, ordem], queryFn: () => dashboardApi.maisVendidos({ ...p, ordenar_por: ordem, limite: 10 }) })
  const forma = useQuery({ queryKey: ['dashboard', 'forma', p], queryFn: () => dashboardApi.porForma(p) })
  const hora = useQuery({ queryKey: ['dashboard', 'hora', p], queryFn: () => dashboardApi.porHora(p) })

  return (
    <>
      <Painel titulo="Vendas no período" acoes={<Exportar relatorio="vendas" params={{ ...p, agrupamento: ag }} />}>
        <Carga q={resumo}>{(r) => (
          <div className="grid cols-4">
            <Stat label="Faturamento" value={formatarMoeda(r.atual.faturamento)} sub={<><Variacao pct={r.variacao_pct.faturamento} /> vs. período anterior</>} />
            <Stat label="Comandas fechadas" value={r.atual.qtd_comandas} sub={<Variacao pct={r.variacao_pct.qtd_comandas} />} />
            <Stat label="Ticket médio" value={formatarMoeda(r.atual.ticket_medio)} sub={<Variacao pct={r.variacao_pct.ticket_medio} />} />
            <Stat label="Itens vendidos" value={r.atual.itens_vendidos} sub={`${r.atual.comandas_canceladas} comanda(s) cancelada(s)`} />
          </div>
        )}</Carga>
        <Carga q={serie}>{(s) => s.pontos.length === 0 || n(s.total_comandas) === 0 ? <EmptyState texto="Sem vendas no período" /> : (
          <>
            <h3>Faturamento por {ag === 'dia' ? 'dia' : ag === 'semana' ? 'semana' : 'mês'}</h3>
            <BarChart ariaLabel="Faturamento por período" rotulos={s.pontos.map((x) => rotuloPonto(x.inicio, x.fim, s.agrupamento))}
              series={[{ nome: 'Faturamento', cor: COR_A, valores: s.pontos.map((x) => n(x.faturamento)) }]} />
          </>
        )}</Carga>
      </Painel>

      <div className="grid cols-2">
        <Painel titulo="Mais vendidos" acoes={<><SelectField label="Ordenar por" value={ordem} onChange={(e) => setOrdem(e.target.value as 'quantidade' | 'receita')} className="">
          <option value="quantidade">Quantidade</option><option value="receita">Receita</option></SelectField>
          <Exportar relatorio="mais-vendidos" params={{ ...p, ordenar_por: ordem, limite: 10 }} /></>}>
          <Carga q={mais}>{(m) => m.itens.length === 0 ? <EmptyState texto="Sem vendas no período" /> : (
            <BarrasHorizontais itens={m.itens.map((i) => ({ rotulo: i.nome, valor: ordem === 'quantidade' ? i.quantidade : n(i.receita), texto: ordem === 'quantidade' ? `${i.quantidade} un.` : formatarMoeda(i.receita), sub: ordem === 'quantidade' ? formatarMoeda(i.receita) : `${i.quantidade} un.` }))} />
          )}</Carga>
        </Painel>
        <Painel titulo="Formas de pagamento" acoes={<Exportar relatorio="formas-pagamento" params={p} />}>
          <Carga q={forma}>{(f) => f.formas.length === 0 ? <EmptyState texto="Sem pagamentos no período" /> : (
            <>
              <p className="muted">Total recebido: <b>{formatarMoeda(f.total)}</b></p>
              <BarrasHorizontais itens={f.formas.map((x) => ({ rotulo: ROTULO_FORMA[x.forma], valor: n(x.valor), texto: formatarMoeda(x.valor), sub: formatarPct(x.participacao_pct) }))} />
            </>
          )}</Carga>
        </Painel>
      </div>

      <Painel titulo="Vendas por hora" acoes={<Exportar relatorio="vendas-por-hora" params={p} />}>
        <Carga q={hora}>{(h) => h.horas.every((x) => x.qtd_comandas === 0) ? <EmptyState texto="Sem vendas no período" /> : (
          <BarChart ariaLabel="Faturamento por hora do dia" rotulos={h.horas.map((x) => `${String(x.hora).padStart(2, '0')}h`)}
            series={[{ nome: 'Faturamento', cor: COR_A, valores: h.horas.map((x) => n(x.faturamento)) }]} />
        )}</Carga>
      </Painel>
    </>
  )
}

/* ---------- Estoque crítico ---------- */
function EstoqueCritico() {
  const q = useQuery({ queryKey: ['dashboard', 'estoque'], queryFn: () => dashboardApi.estoqueCritico({ limit: 50 }) })
  return (
    <Painel titulo="Estoque crítico" acoes={<Exportar relatorio="estoque-critico" params={{}} />}>
      <Carga q={q}>{(e) => e.itens.length === 0 ? <EmptyState texto="Nenhum insumo crítico" detalhe="Todos acima do mínimo." /> : (
        <>
          <p className="muted">{e.total_zerados} zerado(s) · {e.total_criticos} abaixo do mínimo</p>
          <div className="table-wrap"><table className="tbl">
            <thead><tr><th>Insumo</th><th className="right">Saldo</th><th className="right">Mínimo</th><th className="right">Falta</th><th className="right">Cobertura</th><th>Nível</th></tr></thead>
            <tbody>{e.itens.map((i) => (
              <tr key={i.insumo_id}><td><b>{i.nome}</b></td>
                <td className="right num">{formatarQuantidade(i.estoque_atual)} {i.unidade}</td><td className="right num">{formatarQuantidade(i.estoque_minimo)} {i.unidade}</td>
                <td className="right num">{formatarQuantidade(i.deficit)} {i.unidade}</td><td className="right num">{formatarPct(i.cobertura_pct, 0)}</td>
                <td><Badge tone={i.nivel === 'zerado' ? 'bad' : 'warn'}>{i.nivel === 'zerado' ? 'Zerado' : 'Crítico'}</Badge></td></tr>
            ))}</tbody>
          </table></div>
        </>
      )}</Carga>
    </Painel>
  )
}

/* ---------- Financeiro ---------- */
function Financeiro({ p, ag }: { p: { de: string; ate: string }; ag: Agrupamento }) {
  const [proj, setProj] = useState(false)
  const fluxo = useQuery({ queryKey: ['dashboard', 'fluxo', p, ag, proj], queryFn: () => dashboardApi.fluxoCaixa({ ...p, agrupamento: ag, incluir_projecao: proj || undefined }) })
  const contas = useQuery({ queryKey: ['dashboard', 'contas'], queryFn: dashboardApi.contas })

  return (
    <>
      <Painel titulo="Fluxo de caixa" acoes={<><label className="check"><input type="checkbox" checked={proj} onChange={(e) => setProj(e.target.checked)} />Incluir projeção</label>
        <Exportar relatorio="fluxo-caixa" params={{ ...p, agrupamento: ag, incluir_projecao: proj || undefined }} /></>}>
        <Carga q={fluxo}>{(f) => (
          <>
            <div className="grid cols-4">
              <Stat label="Entradas de vendas" value={formatarMoeda(f.resultado.entradas_vendas)} />
              <Stat label="Outras entradas" value={formatarMoeda(f.resultado.entradas_outras)} />
              <Stat label="Saídas" value={formatarMoeda(f.resultado.saidas)} />
              <Stat label="Resultado" value={formatarMoeda(f.resultado.resultado)} tone={n(f.resultado.resultado) < 0 ? 'bad' : undefined} />
            </div>
            {f.realizado.length > 0 && (
              <BarChart ariaLabel="Entradas e saídas por período" rotulos={f.realizado.map((x) => rotuloPonto(x.inicio, x.fim, f.agrupamento))}
                series={[{ nome: 'Entradas', cor: COR_A, valores: f.realizado.map((x) => n(x.entradas_vendas) + n(x.entradas_outras)) }, { nome: 'Saídas', cor: COR_B, valores: f.realizado.map((x) => n(x.saidas)) }]} />
            )}
            {f.saidas_por_categoria.length > 0 && (
              <div className="stack-sm"><h3>Saídas por categoria</h3>
                <BarrasHorizontais itens={f.saidas_por_categoria.map((c) => ({ rotulo: c.categoria, valor: n(c.valor), texto: formatarMoeda(c.valor), sub: formatarPct(c.participacao_pct) }))} /></div>
            )}
            {f.projecao && (
              <div className="stack-sm"><h3>Projeção (contas pendentes por vencimento)</h3>
                {f.projecao.length === 0 ? <p className="muted">Nada pendente no horizonte.</p> : (
                  <div className="table-wrap"><table className="tbl" style={{ minWidth: 0 }}>
                    <thead><tr><th>Período</th><th className="right">A receber</th><th className="right">A pagar</th></tr></thead>
                    <tbody>{f.projecao.map((x) => <tr key={x.inicio}><td>{rotuloPonto(x.inicio, x.fim, f.agrupamento)}</td><td className="right num">{formatarMoeda(x.a_receber)}</td><td className="right num">{formatarMoeda(x.a_pagar)}</td></tr>)}</tbody>
                  </table></div>
                )}
              </div>
            )}
          </>
        )}</Carga>
      </Painel>

      <Painel titulo="Contas a pagar e a receber">
        <Carga q={contas}>{(c) => (
          <>
            <div className="grid cols-2">
              {(['pagar', 'receber'] as const).map((t) => (
                <div key={t} className="stack-sm">
                  <h3>{t === 'pagar' ? 'A pagar' : 'A receber'}</h3>
                  <div className="grid cols-2">
                    <Stat label="Pendente" value={formatarMoeda(c[t].total_pendente)} sub={`${c[t].qtd_pendente} conta(s)`} />
                    <Stat label="Atrasado" value={formatarMoeda(c[t].total_atrasado)} tone={c[t].qtd_atrasado > 0 ? 'bad' : undefined} sub={`${c[t].qtd_atrasado} conta(s)`} />
                    <Stat label="Vence hoje" value={formatarMoeda(c[t].vence_hoje.valor)} sub={`${c[t].vence_hoje.qtd} conta(s)`} />
                    <Stat label="Próximos 7 dias" value={formatarMoeda(c[t].vence_em_7_dias.valor)} sub={`${c[t].vence_em_7_dias.qtd} conta(s)`} />
                  </div>
                </div>
              ))}
            </div>
            <h3>Próximos vencimentos</h3>
            {c.proximos_vencimentos.length === 0 ? <p className="muted">Nada a vencer.</p> : (
              <div className="table-wrap"><table className="tbl" style={{ minWidth: 0 }}>
                <tbody>{c.proximos_vencimentos.map((v) => (
                  <tr key={v.id}><td className="nowrap">{formatarData(v.vencimento)}</td><td>{v.descricao}</td>
                    <td><Badge tone={v.tipo === 'pagar' ? 'info' : 'ok'}>{v.tipo === 'pagar' ? 'Pagar' : 'Receber'}</Badge> {v.atrasado && <Badge tone="bad">Atrasado</Badge>}</td>
                    <td className="right num">{formatarMoeda(v.valor)}</td></tr>
                ))}</tbody>
              </table></div>
            )}
          </>
        )}</Carga>
      </Painel>
    </>
  )
}

/* ---------- Página ---------- */
type Preset = '7' | '30' | 'mes' | 'custom'

export default function DashboardPage() {
  const [preset, setPreset] = useState<Preset>('30')
  const [deC, setDeC] = useState(somarDias(hoje(), -29))
  const [ateC, setAteC] = useState(hoje())
  const [agSel, setAgSel] = useState<Agrupamento>('dia')

  const p = useMemo(() => {
    const ate = preset === 'custom' ? ateC : hoje()
    const de = preset === '7' ? somarDias(ate, -6) : preset === '30' ? somarDias(ate, -29) : preset === 'mes' ? primeiroDiaDoMes(ate) : deC
    return { de, ate }
  }, [preset, deC, ateC])
  const dias = diasEntre(p.de, p.ate)
  const invalido = dias < 1 || dias > 366
  const ag: Agrupamento = agSel === 'dia' && dias > 92 ? 'semana' : agSel // a API só aceita agrupar por dia até 92 dias

  return (
    <>
      <PageHeader titulo="Dashboard" subtitulo="Visão do negócio: vendas, estoque e financeiro." />
      <VisaoGeral />

      <Painel tight>
        <div className="filters">
          <SelectField label="Período" value={preset} onChange={(e) => setPreset(e.target.value as Preset)}>
            <option value="7">Últimos 7 dias</option><option value="30">Últimos 30 dias</option><option value="mes">Este mês</option><option value="custom">Personalizado</option>
          </SelectField>
          {preset === 'custom' && (
            <>
              <TextField label="De" type="date" max={ateC} value={deC} onChange={(e) => setDeC(e.target.value)} />
              <TextField label="Até" type="date" max={hoje()} value={ateC} onChange={(e) => setAteC(e.target.value)} />
            </>
          )}
          <SelectField label="Agrupar por" value={ag} onChange={(e) => setAgSel(e.target.value as Agrupamento)}>
            <option value="dia" disabled={dias > 92}>Dia</option><option value="semana">Semana</option><option value="mes">Mês</option>
          </SelectField>
          <div className="muted small" style={{ alignSelf: 'center' }}>{formatarData(p.de)} a {formatarData(p.ate)} · {dias} dia(s)</div>
        </div>
        {invalido && <Alert tone="error">Período inválido: a data inicial deve ser anterior à final e o intervalo não pode passar de 366 dias.</Alert>}
      </Painel>

      {!invalido && (
        <>
          <Vendas p={p} ag={ag} />
          <EstoqueCritico />
          <Financeiro p={p} ag={ag} />
        </>
      )}
    </>
  )
}
