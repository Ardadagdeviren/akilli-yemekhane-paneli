import { useState } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip, Line, LineChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { Wallet, CalendarRange, TrendingUp, PiggyBank, Leaf, Droplets, UtensilsCrossed } from 'lucide-react'
import { useData } from '../context/DataContext.jsx'
import { byCategory, summarizeDays, weeklySeries, summarizeItems } from '../data/analytics.js'
import { dishRecommendations } from '../data/recommendations.js'
import { PageHeader, Card, StatCard, ChartTooltip } from '../components/ui.jsx'
import { COLORS, AXIS, GRID } from '../components/chartTheme.js'
import { fmtTl, fmtTlShort, fmtPctValue, fmtInt, fmtKg } from '../utils/format.js'

const SERVICE_DAYS_PER_YEAR = 220
const SERVICE_DAYS_PER_MONTH = 21
const CO2_PER_KG = 2.5 // kg CO2e / kg gıda israfı
const WATER_PER_KG = 1000 // litre / kg (ortalama su ayak izi)
const PLATE_PREVENTABLE = 0.4

function CostShare({ cats, total }) {
  const data = [...cats].sort((a, b) => b.wasteCost - a.wasteCost)
  return (
    <Card title="İsraf maliyetinin dağılımı" subtitle="Kategori bazında, tüm dönem">
      <div className="donut-wrap">
        <div className="donut">
          <ResponsiveContainer>
            <PieChart>
              <Pie data={data} dataKey="wasteCost" nameKey="name" innerRadius="62%" outerRadius="92%" paddingAngle={1.5} stroke="#fff" strokeWidth={2}>
                {data.map((c) => <Cell key={c.id} fill={c.color} />)}
              </Pie>
              <Tooltip content={<ChartTooltip title={(d) => d.name} rows={[{ key: 'wasteCost', label: 'Maliyet', color: 'transparent', format: fmtTl }, { key: 'wasteKg', label: 'Miktar', color: 'transparent', format: fmtKg }]} />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="donut-center"><span>Toplam</span><strong>{fmtTlShort(total)}</strong></div>
        </div>
        <ul className="share-list">
          {data.map((c) => (
            <li key={c.id}>
              <span className="chip-dot" style={{ background: c.color }} />
              <span className="share-name">{c.name}</span>
              <span className="share-pct">{fmtPctValue((c.wasteCost / total) * 100)}</span>
              <strong>{fmtTl(c.wasteCost)}</strong>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  )
}

function WeeklyCost({ weeks }) {
  return (
    <Card title="Haftalık israf maliyeti" subtitle="₺ · servis günü başına ortalama">
      <div className="chart-h-md">
        <ResponsiveContainer>
          <LineChart data={weeks.map((w) => ({ ...w, perDay: Math.round(w.wasteCost / w.days) }))} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid {...GRID} />
            <XAxis dataKey="shortLabel" {...AXIS} />
            <YAxis {...AXIS} tickFormatter={(v) => `${Math.round(v / 1000)}B`} width={44} />
            <Tooltip content={<ChartTooltip title={(d) => `${d.shortLabel} haftası`} rows={[{ key: 'perDay', label: 'Günlük ort.', color: COLORS.waste, format: fmtTl }, { key: 'wasteCost', label: 'Haftalık toplam', color: 'transparent', format: fmtTl }]} />} />
            <Line type="monotone" dataKey="perDay" stroke={COLORS.waste} strokeWidth={2} dot={{ r: 4, fill: COLORS.waste, stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 6 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}

function Preventable({ totals }) {
  const leftoverCost = totals.wasteCost * (totals.leftoverKg / totals.wasteKg)
  const plateCost = totals.wasteCost - leftoverCost
  const rows = [
    { label: 'Servis fazlası (planlama ile tamamen önlenebilir)', value: leftoverCost, share: 1, color: COLORS.leftover },
    { label: 'Tabak artığı (porsiyon/tarif ile kısmen önlenebilir)', value: plateCost, share: PLATE_PREVENTABLE, color: COLORS.plate },
  ]
  const preventable = leftoverCost + plateCost * PLATE_PREVENTABLE
  return (
    <Card title="Önlenebilir maliyet" subtitle="Tüm dönem israf maliyetinin kaynağına göre ayrımı">
      <div className="preventable-total"><span>Önlenebilir toplam</span><strong>{fmtTl(preventable)}</strong><em>{fmtPctValue((preventable / totals.wasteCost) * 100)} toplam kaybın</em></div>
      <ul className="preventable-list">
        {rows.map((r) => (
          <li key={r.label}>
            <div className="prev-head"><span className="chip-dot" style={{ background: r.color }} />{r.label}<strong>{fmtTl(r.value)}</strong></div>
            <div className="split-bar">
              <span style={{ width: `${r.share * 100}%`, background: r.color }} />
              <span style={{ width: `${(1 - r.share) * 100}%` }} className="rest" />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}

function Simulator({ dailyCost, dailyKg, mealCost, aiPct }) {
  const [target, setTarget] = useState(Math.round(aiPct))
  const monthly = dailyCost * SERVICE_DAYS_PER_MONTH * (target / 100)
  const yearly = dailyCost * SERVICE_DAYS_PER_YEAR * (target / 100)
  const yearlyKg = dailyKg * SERVICE_DAYS_PER_YEAR * (target / 100)
  return (
    <Card title="Tasarruf simülatörü" subtitle="İsrafı ne kadar azaltırsak ne kazanırız?" className="simulator">
      <div className="sim-control">
        <label htmlFor="target">İsraf azaltma hedefi <strong>%{target}</strong></label>
        <input id="target" type="range" min={0} max={60} step={1} value={target} onChange={(e) => setTarget(Number(e.target.value))} style={{ '--fill': `${(target / 60) * 100}%` }} />
        <div className="sim-presets">
          {[10, 25, 40].map((p) => <button key={p} type="button" className={`chip-btn ${target === p ? 'active' : ''}`} onClick={() => setTarget(p)}>%{p}</button>)}
          <button type="button" className={`chip-btn ai ${target === Math.round(aiPct) ? 'active' : ''}`} onClick={() => setTarget(Math.round(aiPct))}>AI önerileri (%{Math.round(aiPct)})</button>
        </div>
      </div>
      <div className="sim-results">
        <div className="sim-big"><span>Yıllık tasarruf</span><strong>{fmtTl(yearly)}</strong><em>Aylık {fmtTl(monthly)}</em></div>
        <div className="sim-eq">
          <div><UtensilsCrossed size={16} /><strong>{fmtInt(yearly / mealCost)}</strong><span>öğrenci öğünü finanse edilir</span></div>
          <div><Leaf size={16} /><strong>{fmtInt((yearlyKg * CO2_PER_KG) / 1000)} ton</strong><span>CO₂e emisyon önlenir</span></div>
          <div><Droplets size={16} /><strong>{fmtInt((yearlyKg * WATER_PER_KG) / 1_000_000)} milyon L</strong><span>su ayak izi korunur</span></div>
        </div>
      </div>
    </Card>
  )
}

export default function CostSavings() {
  const { allDays, today } = useData()
  const totals = summarizeDays(allDays)
  const november = summarizeDays(allDays.filter((d) => d.date.startsWith('2026-11')))
  const pre = summarizeDays(allDays.filter((d) => !d.isPilot))
  const pilotDays = allDays.filter((d) => d.isPilot)
  const pilot = summarizeDays(pilotDays)
  const pilotSaving = (pre.wasteCost / pre.days - pilot.wasteCost / pilot.days) * pilot.days
  const dailyCost = totals.wasteCost / totals.days
  const dailyKg = totals.wasteKg / totals.days
  const mealCost = summarizeItems(today.items).preparedCost / today.diners
  const recs = dishRecommendations(allDays)
  const aiMonthly = recs.reduce((s, r) => s + r.monthlySaving, 0)
  const aiPct = Math.min(60, (aiMonthly / (dailyCost * SERVICE_DAYS_PER_MONTH)) * 100)

  return (
    <>
      <PageHeader eyebrow="Finans" title="Maliyet ve Tasarruf" description="İsraf edilen yemeklerin tahmini ekonomik karşılığı ve önlenebilecek maliyetler. Maliyetler 2026 Kasım birim fiyatlarıyla hesaplanmıştır." />
      <div className="kpi-grid kpi-4">
        <StatCard label="Kasım Ayı İsraf Maliyeti" value={fmtTl(november.wasteCost)} icon={Wallet} accent="red" hint={`${november.days} servis günü`} />
        <StatCard label="Günlük Ortalama Kayıp" value={fmtTl(dailyCost)} icon={CalendarRange} accent="orange" hint={`Öğrenci başına ${fmtTl(totals.wasteCost / totals.diners)}`} />
        <StatCard label="Yıllık Projeksiyon" value={fmtTlShort(dailyCost * SERVICE_DAYS_PER_YEAR)} icon={TrendingUp} accent="amber" hint={`${SERVICE_DAYS_PER_YEAR} servis günü varsayımıyla`} />
        <StatCard label="Pilot ile Sağlanan Tasarruf" value={fmtTl(pilotSaving)} icon={PiggyBank} accent="green" hint={`${pilot.days} günde, pilot öncesine göre`} />
      </div>
      <Simulator dailyCost={dailyCost} dailyKg={dailyKg} mealCost={mealCost} aiPct={aiPct} />
      <div className="grid-2">
        <CostShare cats={byCategory(allDays)} total={totals.wasteCost} />
        <div className="stack">
          <Preventable totals={totals} />
          <WeeklyCost weeks={weeklySeries(allDays)} />
        </div>
      </div>
    </>
  )
}
