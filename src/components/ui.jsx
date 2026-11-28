import { TrendingDown, TrendingUp, Minus } from 'lucide-react'
import { fmtSigned } from '../utils/format.js'

export function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <header className="page-header">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="page-desc">{description}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  )
}

export function Card({ title, subtitle, actions, children, className = '', flush = false }) {
  return (
    <section className={`card ${flush ? 'card-flush' : ''} ${className}`}>
      {(title || actions) && (
        <div className="card-head">
          <div>
            {title && <h2 className="card-title">{title}</h2>}
            {subtitle && <p className="card-sub">{subtitle}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  )
}

/**
 * Değişim göstergesi. `goodWhen` = 'down' ise düşüş yeşil gösterilir (israf gibi metrikler için).
 */
export function Delta({ value, goodWhen = 'down', suffix = 'önceki dönem' }) {
  const flat = Math.abs(value) < 0.5
  const isGood = flat ? null : goodWhen === 'down' ? value < 0 : value > 0
  const Icon = flat ? Minus : value < 0 ? TrendingDown : TrendingUp
  const tone = flat ? 'neutral' : isGood ? 'good' : 'critical'
  return (
    <span className={`delta delta-${tone}`}>
      <Icon size={14} aria-hidden />
      <strong>{fmtSigned(value)}</strong>
      {suffix && <span className="delta-suffix">{suffix}</span>}
    </span>
  )
}

export function StatCard({ label, value, unit, icon: Icon, delta, goodWhen, deltaSuffix, accent = 'navy', hint, children }) {
  return (
    <article className={`stat-card stat-${accent}`}>
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        {Icon && (
          <span className="stat-icon" aria-hidden>
            <Icon size={18} />
          </span>
        )}
      </div>
      <div className="stat-value">
        {value}
        {unit && <span className="stat-unit">{unit}</span>}
      </div>
      {delta !== undefined && <Delta value={delta} goodWhen={goodWhen} suffix={deltaSuffix} />}
      {hint && <p className="stat-hint">{hint}</p>}
      {children}
    </article>
  )
}

export function Badge({ tone = 'neutral', children }) {
  return <span className={`badge badge-${tone}`}>{children}</span>
}

export function Segmented({ options, value, onChange, label }) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          className={value === o.id ? 'active' : ''}
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Legend({ items }) {
  return (
    <ul className="legend">
      {items.map((i) => (
        <li key={i.label}>
          <span className={`legend-swatch ${i.line ? 'line' : ''}`} style={{ background: i.color }} />
          {i.label}
        </li>
      ))}
    </ul>
  )
}

/** Recharts için ortak tooltip. `rows`: [{ key, label, color, format }] */
export function ChartTooltip({ active, payload, label, rows, title }) {
  if (!active || !payload?.length) return null
  const datum = payload[0].payload
  return (
    <div className="chart-tooltip">
      <p className="tt-title">{title ? title(datum) : label}</p>
      {rows.map((r) => (
        <p key={r.key} className="tt-row">
          <span className="tt-swatch" style={{ background: r.color }} />
          <span className="tt-label">{r.label}</span>
          <strong>{r.format(datum[r.key], datum)}</strong>
        </p>
      ))}
    </div>
  )
}

export function ProgressBar({ value, tone = 'navy', label }) {
  return (
    <div className="progress" role="meter" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <span className={`progress-fill fill-${tone}`} style={{ transform: `scaleX(${Math.min(100, value) / 100})` }} />
    </div>
  )
}
