import { useState } from 'react'
import { Sparkles, TrendingDown, TrendingUp, Scale, CheckCircle2, X, Check, Cpu, CalendarDays, AlertOctagon, AlertTriangle, Info, ThumbsUp } from 'lucide-react'
import { useData } from '../context/DataContext.jsx'
import { dishRecommendations, insights, nextDayPlan } from '../data/recommendations.js'
import { summarizeDays } from '../data/analytics.js'
import { CATEGORY_BY_ID } from '../data/dishes.js'
import { PageHeader, Card, Badge, Segmented, ProgressBar } from '../components/ui.jsx'
import { fmtKg, fmtTl, fmtInt, fmtSigned } from '../utils/format.js'

const ACTIONS = {
  reduce: { label: 'Üretimi azalt', short: 'Azalt', tone: 'warning', icon: TrendingDown },
  increase: { label: 'Üretimi artır', short: 'Artır', tone: 'info', icon: TrendingUp },
  portion: { label: 'Porsiyonu düzenle', short: 'Porsiyon', tone: 'critical', icon: Scale },
  keep: { label: 'Mevcut planı koru', short: 'Koru', tone: 'good', icon: CheckCircle2 },
}
const FILTERS = [{ id: 'all', label: 'Tümü' }, ...Object.entries(ACTIONS).map(([id, a]) => ({ id, label: a.short }))]
const TONE_ICON = { critical: AlertOctagon, warning: AlertTriangle, info: Info, good: ThumbsUp }

function Hero({ recs, days, applied }) {
  const total = recs.reduce((s, r) => s + r.monthlySaving, 0)
  const appliedSaving = recs.filter((r) => applied[r.id] === 'applied').reduce((s, r) => s + r.monthlySaving, 0)
  const totals = summarizeDays(days)
  return (
    <section className="ai-hero">
      <div className="ai-hero-text">
        <Badge tone="ai"><Cpu size={13} /> Tahmin modeli v2.3 · son eğitim 27 Kasım</Badge>
        <h2>Bu ay {fmtTl(total)} tasarruf potansiyeli</h2>
        <p>Model; {totals.days} servis günü, {fmtInt(totals.trays)} tepsi görüntüsü, haftanın günü, menü kombinasyonu ve akademik takvim verileriyle eğitildi. Talep tahmini doğruluğu <strong>%92,4</strong>.</p>
      </div>
      <div className="ai-hero-stats">
        <div><span>Aktif öneri</span><strong>{recs.filter((r) => r.action !== 'keep').length}</strong></div>
        <div><span>Uygulanan</span><strong>{Object.values(applied).filter((v) => v === 'applied').length}</strong></div>
        <div><span>Sağlanan tasarruf</span><strong>{fmtTl(appliedSaving)}</strong></div>
      </div>
    </section>
  )
}

function InsightCards({ list }) {
  return (
    <div className="insight-grid">
      {list.map((i) => {
        const Icon = TONE_ICON[i.tone]
        return (
          <article key={i.id} className={`insight-card tone-${i.tone}`}>
            <div className="insight-top"><span className={`insight-icon tone-${i.tone}`}><Icon size={16} /></span><strong className="insight-metric">{i.metric}</strong></div>
            <h3>{i.title}</h3>
            <p>{i.body}</p>
          </article>
        )
      })}
    </div>
  )
}

function NextDayPlan({ plan }) {
  const [isApproved, setIsApproved] = useState(false)
  const totalSaving = plan.rows.reduce((s, r) => s + r.saving, 0)
  return (
    <Card title="Yarınki servis için üretim planı" subtitle={`${plan.label} · beklenen ${fmtInt(plan.expectedDiners)} öğrenci`} flush actions={
      <button type="button" className={`btn ${isApproved ? 'btn-success' : 'btn-primary'}`} onClick={() => setIsApproved((v) => !v)}>
        {isApproved ? <><Check size={15} /> Mutfağa gönderildi</> : <><CalendarDays size={15} /> Planı onayla</>}
      </button>
    }>
      <table className="table">
        <thead><tr><th>Yemek</th><th className="num">Standart</th><th className="num">AI önerisi</th><th className="num">Fark</th><th className="num">Porsiyon</th><th className="num">Tasarruf</th></tr></thead>
        <tbody>
          {plan.rows.map((r) => (
            <tr key={r.id}>
              <td><span className="dish-cell"><span className="chip-dot" style={{ background: CATEGORY_BY_ID[r.category].color }} />{r.name}</span></td>
              <td className="num muted">{fmtKg(r.standardKg)}</td>
              <td className="num"><strong>{fmtKg(r.suggestedKg)}</strong></td>
              <td className={`num ${r.diffKg < 0 ? 'text-good' : 'text-warn'}`}>{r.diffKg > 0 ? '+' : ''}{r.diffKg} kg</td>
              <td className="num">{fmtInt(r.portions)}</td>
              <td className="num">{fmtTl(r.saving)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><td colSpan={5}>Tahmini günlük tasarruf</td><td className="num"><strong>{fmtTl(totalSaving)}</strong></td></tr></tfoot>
      </table>
    </Card>
  )
}

function RecCard({ rec, status, onApply, onDismiss }) {
  const action = ACTIONS[rec.action]
  const Icon = action.icon
  return (
    <article className={`rec-card ${status ?? ''}`}>
      <header>
        <span className="dish-cell"><span className="chip-dot" style={{ background: CATEGORY_BY_ID[rec.category].color }} /><strong>{rec.name}</strong></span>
        <Badge tone={action.tone}><Icon size={12} /> {action.label}</Badge>
      </header>
      <div className="rec-numbers">
        <div><span>Mevcut</span><strong>{fmtKg(rec.currentKg)}</strong></div>
        <span className="rec-arrow">→</span>
        <div><span>Önerilen</span><strong>{fmtKg(rec.suggestedKg)}</strong></div>
        <div className={rec.changePct < 0 ? 'text-good' : 'text-warn'}><span>Değişim</span><strong>{fmtSigned(rec.changePct)}</strong></div>
      </div>
      <p className="rec-reason">{rec.reason}</p>
      <div className="rec-conf"><span>Güven skoru %{rec.confidence}</span><ProgressBar value={rec.confidence} tone="ai" label="Güven skoru" /></div>
      <footer>
        <span className="rec-saving">{rec.monthlySaving > 0 ? <>Aylık tasarruf <strong>{fmtTl(rec.monthlySaving)}</strong></> : 'Stok yetersizliği önlenir'}</span>
        {status === 'applied' && <Badge tone="good"><Check size={12} /> Uygulandı</Badge>}
        {status === 'dismissed' && <Badge tone="neutral">Yoksayıldı</Badge>}
        {!status && (
          <div className="rec-actions">
            <button type="button" className="btn btn-ghost" onClick={onDismiss} aria-label={`${rec.name} önerisini yoksay`}><X size={14} /></button>
            <button type="button" className="btn btn-primary btn-sm" onClick={onApply}>Uygula</button>
          </div>
        )}
      </footer>
    </article>
  )
}

export default function AiRecommendations() {
  const { allDays, cafeteria } = useData()
  const [filter, setFilter] = useState('all')
  const [statuses, setStatuses] = useState({})
  const recs = dishRecommendations(allDays)
  const visible = recs.filter((r) => filter === 'all' || r.action === filter)
  const setStatus = (id, value) => setStatuses((s) => ({ ...s, [id]: value }))

  return (
    <>
      <PageHeader eyebrow="Yapay Zekâ" title="AI Önerileri" description="Geçmiş tüketim verilerine göre hangi yemeklerin üretiminin azaltılması veya artırılması gerektiğine dair öneriler." />
      <Hero recs={recs} days={allDays} applied={statuses} />
      <InsightCards list={insights(allDays)} />
      <NextDayPlan plan={nextDayPlan(allDays, cafeteria)} />
      <div className="section-head">
        <h2><Sparkles size={18} aria-hidden /> Yemek bazında öneriler</h2>
        <Segmented label="Öneri türü" options={FILTERS} value={filter} onChange={setFilter} />
      </div>
      <div className="rec-grid">
        {visible.map((r) => (
          <RecCard key={r.id} rec={r} status={statuses[r.id]} onApply={() => setStatus(r.id, 'applied')} onDismiss={() => setStatus(r.id, 'dismissed')} />
        ))}
      </div>
    </>
  )
}
