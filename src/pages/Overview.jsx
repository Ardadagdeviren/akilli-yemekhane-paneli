import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from 'recharts'
import { ChefHat, Utensils, Trash2, Percent, Wallet, ArrowRight, Sparkles, Users } from 'lucide-react'
import { useData } from '../context/DataContext.jsx'
import { summarizeItems, dailySeries, lastDays, pctChange, summarizeDays } from '../data/analytics.js'
import { DISH_BY_ID, CATEGORY_BY_ID } from '../data/dishes.js'
import { PILOT_START } from '../data/generator.js'
import { insights } from '../data/recommendations.js'
import { PageHeader, Card, StatCard, Legend, ChartTooltip, ProgressBar, Badge, Delta } from '../components/ui.jsx'
import LiveCamera from '../components/LiveCamera.jsx'
import { fmtKg, fmtTl, fmtPctValue, fmtInt, fmtDateLong, fmtDateShort, wasteLevel } from '../utils/format.js'
import { COLORS, AXIS, GRID } from '../components/chartTheme.js'

const TREND_DAYS = 20

function KpiRow({ today, previous }) {
  const t = summarizeItems(today.items)
  const p = summarizeItems(previous.items)
  return (
    <div className="kpi-grid">
      <StatCard deltaSuffix="geçen hafta" label="Hazırlanan Yemek" value={fmtInt(t.preparedKg)} unit="kg" icon={ChefHat} delta={pctChange(t.preparedKg, p.preparedKg)} goodWhen="down" accent="navy" />
      <StatCard deltaSuffix="geçen hafta" label="Tüketilen Yemek" value={fmtInt(t.consumedKg)} unit="kg" icon={Utensils} delta={pctChange(t.consumedKg, p.consumedKg)} goodWhen="up" accent="blue" />
      <StatCard deltaSuffix="geçen hafta" label="Toplam İsraf" value={fmtInt(t.wasteKg)} unit="kg" icon={Trash2} delta={pctChange(t.wasteKg, p.wasteKg)} accent="orange" hint={`${fmtInt(t.plateWasteKg)} kg tabak · ${fmtInt(t.leftoverKg)} kg servis fazlası`} />
      <StatCard deltaSuffix="geçen hafta" label="İsraf Oranı" value={fmtPctValue(t.wasteRate * 100)} icon={Percent} delta={pctChange(t.wasteRate, p.wasteRate)} accent="amber">
        <ProgressBar value={t.wasteRate * 100 * 2.5} tone="amber" label="İsraf oranı (hedef %15)" />
        <p className="stat-hint">Hedef: %15 altı</p>
      </StatCard>
      <StatCard deltaSuffix="geçen hafta" label="Tahmini Maddi Kayıp" value={fmtTl(t.wasteCost)} icon={Wallet} delta={pctChange(t.wasteCost, p.wasteCost)} accent="red" hint={`Hazırlanan değerin ${fmtPctValue((t.wasteCost / t.preparedCost) * 100)}'i`} />
    </div>
  )
}

function TrendChart({ series }) {
  const pilotLabel = series.find((d) => d.date >= PILOT_START)?.label
  return (
    <Card title="Üretim, tüketim ve israf" subtitle={`Son ${TREND_DAYS} servis günü · kg`} actions={<Legend items={[{ label: 'Tüketilen', color: COLORS.consumed }, { label: 'İsraf', color: COLORS.waste }]} />}>
      <div className="chart-h-lg">
        <ResponsiveContainer>
          <BarChart data={series} margin={{ top: 16, right: 8, left: 0, bottom: 0 }} barCategoryGap="22%">
            <CartesianGrid {...GRID} />
            <XAxis dataKey="label" {...AXIS} interval={1} />
            <YAxis {...AXIS} tickFormatter={(v) => fmtInt(v)} width={48} />
            <Tooltip cursor={{ fill: 'rgba(15,23,42,0.04)' }} content={<ChartTooltip title={(d) => fmtDateLong(d.date)} rows={[
              { key: 'preparedKg', label: 'Hazırlanan', color: COLORS.muted, format: fmtKg },
              { key: 'consumedKg', label: 'Tüketilen', color: COLORS.consumed, format: fmtKg },
              { key: 'wasteKg', label: 'İsraf', color: COLORS.waste, format: fmtKg },
              { key: 'wasteRatePct', label: 'İsraf oranı', color: 'transparent', format: fmtPctValue },
            ]} />} />
            {pilotLabel && <ReferenceLine x={pilotLabel} stroke={COLORS.ink} strokeDasharray="4 4" label={{ value: 'Kamera pilotu', position: 'insideTopLeft', fill: COLORS.ink, fontSize: 11 }} />}
            <Bar dataKey="consumedKg" stackId="a" fill={COLORS.consumed} stroke="#fff" strokeWidth={1} />
            <Bar dataKey="wasteKg" stackId="a" fill={COLORS.waste} radius={[4, 4, 0, 0]} stroke="#fff" strokeWidth={1} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}

function MenuTable({ today }) {
  return (
    <Card title="Bugünün menüsü" subtitle={`${fmtDateShort(today.date)} · yemek bazında israf`} flush>
      <table className="table">
        <thead>
          <tr><th>Yemek</th><th className="num">Hazırlanan</th><th className="num">Tüketilen</th><th>İsraf oranı</th></tr>
        </thead>
        <tbody>
          {today.items.map((i) => {
            const dish = DISH_BY_ID[i.dishId]
            const rate = (i.wasteKg / i.preparedKg) * 100
            const level = wasteLevel(rate)
            return (
              <tr key={i.dishId}>
                <td>
                  <span className="dish-cell"><span className="chip-dot" style={{ background: CATEGORY_BY_ID[dish.category].color }} />{dish.name}</span>
                </td>
                <td className="num">{fmtKg(i.preparedKg)}</td>
                <td className="num">{fmtKg(i.consumedKg)}</td>
                <td>
                  <div className="rate-cell"><ProgressBar value={rate * 2} tone={level.tone} label={`${dish.name} israf oranı`} /><span>{fmtPctValue(rate)}</span></div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </Card>
  )
}

function PilotImpact({ days }) {
  const before = summarizeDays(days.filter((d) => !d.isPilot))
  const after = summarizeDays(lastDays(days, 5))
  const change = pctChange(after.wasteRate, before.wasteRate)
  return (
    <Card title="Kamera pilotunun etkisi" subtitle={`${fmtDateShort(PILOT_START)}'dan bu yana`}>
      <div className="compare">
        <div>
          <span className="compare-label">Pilot öncesi</span>
          <strong>{fmtPctValue(before.wasteRate * 100)}</strong>
          <span className="compare-sub">{fmtInt(before.wastePerDinerG)} g / öğrenci</span>
        </div>
        <ArrowRight size={18} aria-hidden className="compare-arrow" />
        <div>
          <span className="compare-label">Son hafta</span>
          <strong className="text-good">{fmtPctValue(after.wasteRate * 100)}</strong>
          <span className="compare-sub">{fmtInt(after.wastePerDinerG)} g / öğrenci</span>
        </div>
      </div>
      <Delta value={change} suffix="israf oranında değişim" />
    </Card>
  )
}

function InsightPreview({ days }) {
  const list = insights(days).slice(0, 2)
  return (
    <Card title="AI'dan öne çıkanlar" actions={<Link to="/oneriler" className="link-btn">Tüm öneriler <ArrowRight size={14} /></Link>}>
      <ul className="insight-mini">
        {list.map((i) => (
          <li key={i.id}>
            <span className={`insight-icon tone-${i.tone}`}><Sparkles size={14} /></span>
            <div><strong>{i.title}</strong><p>{i.body}</p></div>
          </li>
        ))}
      </ul>
    </Card>
  )
}

export default function Overview() {
  const { allDays, today, cafeteria } = useData()
  const sameDayLastWeek = allDays[allDays.length - 6] ?? allDays[0]
  const series = dailySeries(lastDays(allDays, TREND_DAYS))
  return (
    <>
      <PageHeader
        eyebrow={cafeteria.name}
        title="Genel Bakış"
        description={`${fmtDateLong(today.date)} servisinin özeti. Değişimler geçen haftanın aynı günüyle karşılaştırılır.`}
        actions={<Badge tone="neutral"><Users size={13} /> {fmtInt(today.diners)} öğrenci · {fmtInt(today.trays)} tepsi analiz edildi</Badge>}
      />
      <KpiRow today={today} previous={sameDayLastWeek} />
      <div className="grid-main">
        <TrendChart series={series} />
        <Card title="Canlı tepsi analizi" subtitle="İade bandı kamerası · simülasyon">
          <LiveCamera menu={today.items.map((i) => i.dishId)} />
        </Card>
      </div>
      <div className="grid-2-wide">
        <MenuTable today={today} />
        <div className="stack">
          <PilotImpact days={allDays} />
          <InsightPreview days={allDays} />
        </div>
      </div>
    </>
  )
}
