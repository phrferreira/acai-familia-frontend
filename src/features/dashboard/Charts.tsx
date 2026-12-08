import { formatarMoeda } from '@/lib/format'

export interface Serie { nome: string; cor: string; valores: number[] }

const W = 640
const H = 220
const M = { t: 12, r: 8, b: 28, l: 56 }

const compacto = (v: number) =>
  Math.abs(v) >= 1000 ? `${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : v.toLocaleString('pt-BR', { maximumFractionDigits: 0 })

function escala(max: number): { teto: number; ticks: number[] } {
  if (max <= 0) return { teto: 1, ticks: [0, 1] }
  const pot = 10 ** Math.floor(Math.log10(max))
  const passo = [1, 2, 2.5, 5, 10].map((m) => m * pot).find((p) => max / p <= 4) ?? pot * 10
  const n = Math.ceil(max / passo)
  return { teto: n * passo, ticks: Array.from({ length: n + 1 }, (_, i) => i * passo) }
}

/** Barras agrupadas (1 ou mais séries). Valores em reais; o título de cada barra traz o valor exato. */
export function BarChart({ rotulos, series, moeda = true, ariaLabel }: { rotulos: string[]; series: Serie[]; moeda?: boolean; ariaLabel: string }) {
  const max = Math.max(0, ...series.flatMap((s) => s.valores))
  const { teto, ticks } = escala(max)
  const iw = W - M.l - M.r
  const ih = H - M.t - M.b
  const n = rotulos.length
  const grupo = iw / Math.max(n, 1)
  const larg = Math.min(34, (grupo * 0.78) / series.length)
  const passoRotulo = Math.ceil(n / 12)
  const y = (v: number) => M.t + ih - (v / teto) * ih
  const fmt = (v: number) => (moeda ? formatarMoeda(v) : v.toLocaleString('pt-BR'))

  return (
    <div>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} stroke="var(--gray-200)" strokeWidth="1" />
            <text x={M.l - 8} y={y(t) + 4} textAnchor="end">{moeda ? `R$ ${compacto(t)}` : compacto(t)}</text>
          </g>
        ))}
        {rotulos.map((r, i) => {
          const x0 = M.l + i * grupo + (grupo - larg * series.length) / 2
          return (
            <g key={i}>
              {series.map((s, k) => {
                const v = s.valores[i] ?? 0
                const h = (v / teto) * ih
                return (
                  <rect key={k} x={x0 + k * larg} y={M.t + ih - h} width={Math.max(larg - 2, 1)} height={Math.max(h, v > 0 ? 1 : 0)} rx="3" fill={s.cor}>
                    <title>{`${r} · ${s.nome}: ${fmt(v)}`}</title>
                  </rect>
                )
              })}
              {i % passoRotulo === 0 && <text x={M.l + i * grupo + grupo / 2} y={H - 8} textAnchor="middle">{r}</text>}
            </g>
          )
        })}
      </svg>
      {series.length > 1 && (
        <div className="legend">{series.map((s) => <span key={s.nome}><i style={{ background: s.cor }} />{s.nome}</span>)}</div>
      )}
    </div>
  )
}

/** Lista de barras horizontais (ranking / participação). */
export function BarrasHorizontais({ itens }: { itens: { rotulo: string; valor: number; texto: string; sub?: string }[] }) {
  const max = Math.max(1, ...itens.map((i) => i.valor))
  return (
    <div className="bars">
      {itens.map((i) => (
        <div key={i.rotulo} className="bar-row">
          <span title={i.rotulo} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{i.rotulo}</span>
          <div className="bar-track" role="presentation"><div className="bar-fill" style={{ width: `${(i.valor / max) * 100}%` }} /></div>
          <span className="num" style={{ textAlign: 'right' }}>{i.texto}{i.sub && <span className="muted small"> · {i.sub}</span>}</span>
        </div>
      ))}
    </div>
  )
}
