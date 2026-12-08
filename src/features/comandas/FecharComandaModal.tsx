import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, IconButton, Modal, MoneyField, SelectField } from '@/components/ui/kit'
import { codigoDe, mensagemDeErro } from '@/lib/errors'
import { centavos, deCentavos, dinheiroParaCampo, formatarMoeda, lerNumero, paraDinheiroApi } from '@/lib/format'
import { FORMAS, type FormaPagamento } from '@/types/common'
import { comandasApi, type ComandaDetalhe, type Fechamento } from './api'

interface Linha { forma: FormaPagamento; valor: string; recebido: string }

/** Fechamento: até 4 formas de pagamento (sem repetir), somando exatamente o total. */
export function FecharComandaModal({ comanda, onClose, podeVerCaixa }: { comanda: ComandaDetalhe; onClose: () => void; podeVerCaixa: boolean }) {
  const qc = useQueryClient()
  const total = centavos(comanda.total)
  const [linhas, setLinhas] = useState<Linha[]>([{ forma: 'dinheiro', valor: dinheiroParaCampo(comanda.total), recebido: '' }])
  const [resultado, setResultado] = useState<Fechamento | null>(null)

  const calc = useMemo(() => {
    const valores = linhas.map((l) => lerNumero(l.valor))
    const invalidas = valores.some((v) => !(v > 0))
    const pago = valores.reduce((s, v) => s + (v > 0 ? Math.round(v * 100) : 0), 0)
    let troco = 0
    let recebidoInvalido = false
    linhas.forEach((l, i) => {
      if (l.forma !== 'dinheiro' || !l.recebido.trim()) return
      const r = lerNumero(l.recebido)
      if (Number.isNaN(r) || Math.round(r * 100) < Math.round(valores[i] * 100)) recebidoInvalido = true
      else troco += Math.round(r * 100) - Math.round(valores[i] * 100)
    })
    return { invalidas, pago, restante: total - pago, troco, recebidoInvalido }
  }, [linhas, total])

  const usadas = new Set(linhas.map((l) => l.forma))
  const podeAdicionar = linhas.length < 4 && usadas.size < FORMAS.length
  const ok = !calc.invalidas && calc.restante === 0 && !calc.recebidoInvalido && linhas.length > 0

  const fechar = useMutation({
    mutationFn: () => comandasApi.fechar(comanda.id, linhas.map((l) => ({
      forma: l.forma,
      valor: paraDinheiroApi(l.valor),
      ...(l.forma === 'dinheiro' && l.recebido.trim() ? { valor_recebido: paraDinheiroApi(l.recebido) } : {}),
    }))),
    onSuccess: (r) => { setResultado(r); void qc.invalidateQueries({ queryKey: ['comandas'] }); void qc.invalidateQueries({ queryKey: ['caixa'] }); void qc.invalidateQueries({ queryKey: ['estoque'] }) },
  })

  function atualizar(i: number, p: Partial<Linha>) { setLinhas((l) => l.map((x, j) => (j === i ? { ...x, ...p } : x))) }
  function adicionar() {
    const livre = FORMAS.find((f) => !usadas.has(f.id))!.id
    setLinhas((l) => [...l, { forma: livre, valor: calc.restante > 0 ? dinheiroParaCampo(deCentavos(calc.restante)) : '', recebido: '' }])
  }

  if (resultado) {
    const semFicha = resultado.itens_sem_ficha.map((id) => resultado.itens.find((i) => i.id === id)?.nome_produto ?? `item ${id}`)
    return (
      <Modal titulo={`Comanda ${String(resultado.id).padStart(4, '0')} fechada`} onClose={onClose}
        footer={<Button onClick={onClose}>Concluir</Button>}>
        <Alert tone="success">Pagamento registrado: <b>{formatarMoeda(resultado.total)}</b>{resultado.sessao_caixa_id && ` · caixa #${resultado.sessao_caixa_id}`}.</Alert>
        {Number(resultado.troco) > 0 && (
          <div className="summary"><div className="big"><span>Troco a devolver</span><span className="num">{formatarMoeda(resultado.troco)}</span></div></div>
        )}
        {semFicha.length > 0 && (
          <Alert tone="warn">
            Sem ficha técnica, então o estoque <b>não foi baixado</b> para: {semFicha.join(', ')}. Cadastre a ficha em Estoque.
          </Alert>
        )}
        {resultado.consumo.length > 0 && <p className="muted small">Estoque baixado automaticamente em {resultado.consumo.length} insumo(s).</p>}
      </Modal>
    )
  }

  const caixaFechado = codigoDe(fechar.error) === 'caixa_fechado'

  return (
    <Modal titulo={`Fechar comanda ${String(comanda.id).padStart(4, '0')}`} size="wide" onClose={onClose}
      footer={<>
        <Button variant="ghost" onClick={onClose}>Voltar</Button>
        <Button icon="check" disabled={!ok} loading={fechar.isPending} onClick={() => fechar.mutate()}>Confirmar pagamento</Button>
      </>}>
      {fechar.error && (
        <Alert tone="error" action={caixaFechado && podeVerCaixa ? <Link className="btn secondary sm" to="/caixa">Abrir caixa</Link> : undefined}>
          {mensagemDeErro(fechar.error)}
          {codigoDe(fechar.error) === 'estoque_insuficiente' && <div className="small muted">Reponha o insumo em Estoque ou ajuste os itens da comanda e tente de novo.</div>}
        </Alert>
      )}
      <div className="total-line" style={{ borderTop: 0, paddingTop: 0 }}>
        <span>Total a pagar</span><span className="total-big num">{formatarMoeda(comanda.total)}</span>
      </div>

      <div className="stack-sm">
        {linhas.map((l, i) => {
          const livres = FORMAS.filter((f) => f.id === l.forma || !usadas.has(f.id))
          return (
            <div key={i} className="pay-row">
              <SelectField label={i === 0 ? 'Forma' : 'Outra forma'} value={l.forma} onChange={(e) => atualizar(i, { forma: e.target.value as FormaPagamento, recebido: '' })}>
                {livres.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
              </SelectField>
              <MoneyField label="Valor" value={l.valor} onChange={(v) => atualizar(i, { valor: v })} />
              {l.forma === 'dinheiro'
                ? <MoneyField label="Recebido (opcional)" value={l.recebido} onChange={(v) => atualizar(i, { recebido: v })} hint="Para calcular o troco" />
                : <div />}
              <div className="row" style={{ gap: 0 }}>
                {calc.restante !== 0 && <Button size="sm" variant="ghost" onClick={() => atualizar(i, { valor: dinheiroParaCampo(deCentavos(Math.max(0, (lerNumero(l.valor) > 0 ? Math.round(lerNumero(l.valor) * 100) : 0) + calc.restante))) })}>Restante</Button>}
                {linhas.length > 1 && <IconButton icon="trash" label="Remover forma" onClick={() => setLinhas((x) => x.filter((_, j) => j !== i))} />}
              </div>
            </div>
          )
        })}
        <div><Button size="sm" variant="secondary" icon="plus" disabled={!podeAdicionar} onClick={adicionar}>Dividir em outra forma</Button></div>
      </div>

      <div className="summary" aria-live="polite">
        <div><span>Total da comanda</span><span className="num">{formatarMoeda(comanda.total)}</span></div>
        <div><span>Informado</span><span className="num">{formatarMoeda(deCentavos(calc.pago))}</span></div>
        <div className="big" style={calc.restante === 0 ? { color: 'var(--success)' } : { color: 'var(--error)' }}>
          <span>{calc.restante > 0 ? 'Falta' : calc.restante < 0 ? 'Excede em' : 'Confere'}</span>
          <span className="num">{calc.restante === 0 ? '✓' : formatarMoeda(deCentavos(Math.abs(calc.restante)))}</span>
        </div>
        {calc.troco > 0 && <div><span>Troco</span><span className="num">{formatarMoeda(deCentavos(calc.troco))}</span></div>}
      </div>
      {calc.recebidoInvalido && <Alert tone="warn">O valor recebido em dinheiro não pode ser menor que o valor pago em dinheiro.</Alert>}
      <p className="muted small">Os pagamentos precisam somar exatamente o total. Só o caixa aberto recebe pagamentos; o estoque é baixado ao confirmar.</p>
    </Modal>
  )
}
