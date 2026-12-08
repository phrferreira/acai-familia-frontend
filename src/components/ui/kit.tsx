import {
  useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode,
  type SelectHTMLAttributes, type TextareaHTMLAttributes,
} from 'react'
import { mensagemDeErro } from '@/lib/errors'
import { Icon, type IconName } from './Icon'

/* ---------- Botões ---------- */
interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  icon?: IconName
  loading?: boolean
  full?: boolean
}

export function Button({ variant = 'primary', size = 'md', icon, loading, full, children, disabled, className = '', type = 'button', ...rest }: BtnProps) {
  const cls = ['btn', variant, size === 'md' ? '' : size, full ? 'full' : '', className].filter(Boolean).join(' ')
  return (
    <button {...rest} type={type} className={cls} disabled={disabled || loading} aria-busy={loading || undefined}>
      {loading ? <span className="spinner-dot" aria-hidden="true" /> : icon ? <Icon name={icon} size={18} /> : null}
      {children}
    </button>
  )
}

export function IconButton({ icon, label, ...rest }: { icon: IconName; label: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className="icon-btn" aria-label={label} title={label} {...rest}><Icon name={icon} size={19} /></button>
}

/* ---------- Campos ---------- */
interface FieldWrapProps { label: string; hint?: string; error?: string | null; required?: boolean; id: string; children: ReactNode; className?: string }

export function FieldWrap({ label, hint, error, required, id, children, className = '' }: FieldWrapProps) {
  return (
    <div className={`field ${error ? 'error' : ''} ${className}`}>
      <label htmlFor={id}>{label}{required && <span className="req" aria-hidden="true"> *</span>}</label>
      {children}
      {error ? <span className="field-error" role="alert">{error}</span> : hint ? <span className="hint">{hint}</span> : null}
    </div>
  )
}

type Common = { label: string; hint?: string; error?: string | null; className?: string }

export function TextField({ label, hint, error, className, ...rest }: Common & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <FieldWrap id={id} label={label} hint={hint} error={error} required={rest.required} className={className}>
      <input id={id} className="input" aria-invalid={!!error || undefined} {...rest} />
    </FieldWrap>
  )
}

export function SelectField({ label, hint, error, className, children, ...rest }: Common & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId()
  return (
    <FieldWrap id={id} label={label} hint={hint} error={error} required={rest.required} className={className}>
      <select id={id} className="select" {...rest}>{children}</select>
    </FieldWrap>
  )
}

export function TextAreaField({ label, hint, error, className, ...rest }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId()
  return (
    <FieldWrap id={id} label={label} hint={hint} error={error} required={rest.required} className={className}>
      <textarea id={id} className="textarea" {...rest} />
    </FieldWrap>
  )
}

/** Campo de dinheiro/quantidade: aceita vírgula. O valor fica como texto digitado. */
export function MoneyField({ label, value, onChange, ...rest }: Common & { value: string; onChange: (v: string) => void; required?: boolean; autoFocus?: boolean; placeholder?: string; disabled?: boolean }) {
  return (
    <TextField label={label} inputMode="decimal" placeholder="0,00" value={value}
      onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ''))} {...rest} />
  )
}

export function Check({ label, ...rest }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return <label className="check"><input type="checkbox" {...rest} />{label}</label>
}

/* ---------- Badge / Alert / Stat ---------- */
export function Badge({ tone = 'muted', children }: { tone?: 'best' | 'ok' | 'warn' | 'bad' | 'info' | 'muted'; children: ReactNode }) {
  return <span className={`badge ${tone}`}>{children}</span>
}

export function Alert({ tone = 'info', children, action }: { tone?: 'info' | 'error' | 'warn' | 'success'; children: ReactNode; action?: ReactNode }) {
  const icon: IconName = tone === 'error' || tone === 'warn' ? 'alert' : tone === 'success' ? 'check' : 'info'
  return (
    <div className={`alert ${tone === 'info' ? '' : tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon name={icon} className="alert-icon" />
      <div className="grow">{children}</div>
      {action}
    </div>
  )
}

export function ErroConsulta({ erro, onRetry }: { erro: unknown; onRetry?: () => void }) {
  return (
    <Alert tone="error" action={onRetry && <Button size="sm" variant="secondary" onClick={onRetry}>Tentar de novo</Button>}>
      {mensagemDeErro(erro)}
    </Alert>
  )
}

export function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'warn' | 'bad' }) {
  return (
    <div className={`stat ${tone ?? ''}`}>
      <span className="stat-label">{label}</span>
      <span className="stat-value num">{value}</span>
      {sub && <span className="stat-sub">{sub}</span>}
    </div>
  )
}

/** Variação percentual com seta e cor. `null` = sem base de comparação. */
export function Variacao({ pct }: { pct: number | null | undefined }) {
  if (pct === null || pct === undefined) return <span className="muted small">sem comparação</span>
  const up = pct >= 0
  return <span className={up ? 'trend-up' : 'trend-down'}>{up ? '▲' : '▼'} {Math.abs(pct).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%</span>
}

/* ---------- Abas ---------- */
export function Tabs<T extends string>({ value, onChange, itens, label }: { value: T; onChange: (v: T) => void; itens: { id: T; label: string; count?: number }[]; label?: string }) {
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {itens.map((i) => (
        <button key={i.id} role="tab" type="button" className="tab" aria-selected={i.id === value} onClick={() => onChange(i.id)}>
          {i.label}{i.count !== undefined && <span className="count">({i.count})</span>}
        </button>
      ))}
    </div>
  )
}

/* ---------- Paginação ---------- */
export function Pager({ total, limit, offset, onChange }: { total: number; limit: number; offset: number; onChange: (offset: number) => void }) {
  if (total === 0) return null
  const ini = offset + 1
  const fim = Math.min(offset + limit, total)
  return (
    <div className="pager">
      <span>Mostrando {ini}–{fim} de {total}</span>
      <div className="btns">
        <Button size="sm" variant="secondary" disabled={offset === 0} onClick={() => onChange(Math.max(0, offset - limit))}>Anterior</Button>
        <Button size="sm" variant="secondary" disabled={offset + limit >= total} onClick={() => onChange(offset + limit)}>Próxima</Button>
      </div>
    </div>
  )
}

/* ---------- Modal ---------- */
export function Modal({ titulo, onClose, children, footer, size }: { titulo: string; onClose: () => void; children: ReactNode; footer?: ReactNode; size?: 'wide' | 'xl' }) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const fechar = useRef(onClose)
  fechar.current = onClose
  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null
    const alvo = ref.current?.querySelector<HTMLElement>('input:not([type=hidden]),select,textarea') ?? ref.current
    alvo?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') fechar.current() }
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; anterior?.focus?.() }
  }, [])
  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className={`modal ${size ?? ''}`} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} ref={ref}>
        <div className="modal-head">
          <h2 id={titleId}>{titulo}</h2>
          <IconButton icon="x" label="Fechar" onClick={onClose} />
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  )
}

/** Formulário em modal: Enter envia, erro de API aparece no topo. */
export function FormModal({ titulo, onClose, onSubmit, enviando, erro, enviar = 'Salvar', children, size, desabilitarEnviar }: {
  titulo: string; onClose: () => void; onSubmit: () => void; enviando?: boolean; erro?: unknown
  enviar?: string; children: ReactNode; size?: 'wide' | 'xl'; desabilitarEnviar?: boolean
}) {
  return (
    <Modal titulo={titulo} onClose={onClose} size={size}
      footer={<>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button loading={enviando} disabled={desabilitarEnviar} onClick={onSubmit}>{enviar}</Button>
      </>}>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); if (!enviando && !desabilitarEnviar) onSubmit() }}>
        {erro ? <Alert tone="error">{mensagemDeErro(erro)}</Alert> : null}
        {children}
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}

export function ConfirmModal({ titulo, texto, confirmar = 'Confirmar', perigo, onConfirm, onClose, enviando, erro }: {
  titulo: string; texto: ReactNode; confirmar?: string; perigo?: boolean; onConfirm: () => void; onClose: () => void; enviando?: boolean; erro?: unknown
}) {
  return (
    <Modal titulo={titulo} onClose={onClose}
      footer={<>
        <Button variant="ghost" onClick={onClose}>Voltar</Button>
        <Button variant={perigo ? 'danger' : 'primary'} loading={enviando} onClick={onConfirm}>{confirmar}</Button>
      </>}>
      {erro ? <Alert tone="error">{mensagemDeErro(erro)}</Alert> : null}
      <div>{texto}</div>
    </Modal>
  )
}

export function Painel({ titulo, acoes, children, tight }: { titulo?: string; acoes?: ReactNode; children: ReactNode; tight?: boolean }) {
  return (
    <section className={`panel ${tight ? 'tight' : ''}`}>
      {(titulo || acoes) && (
        <div className="panel-head">
          {titulo && <h2>{titulo}</h2>}
          {acoes && <div className="row">{acoes}</div>}
        </div>
      )}
      {children}
    </section>
  )
}
