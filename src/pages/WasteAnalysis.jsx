import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis, LabelList } from 'recharts'
import { Trash2, Layers, User, AlertTriangle } from 'lucide-react'
import { useData, PERIODS } from '../context/DataContext.jsx'
import { byCategory, byDish, lastDays, summarizeDays, pctChange } from '../data/analytics.js'
import { CATEGORY_BY_ID } from '../data/dishes.js'
import { PageHeader, Card, StatCard, Segmented, Legend, ChartTooltip, Badge } from '../components/ui.jsx'
import { COLORS, AXIS, GRID } from '../components/chartTheme.js'
import { fmtKg, fmtInt, fmtPctValue, fmtTl, wasteLevel } from '../utils/format.js'

const TOP_DISHES = 10
const WEEK = 5

function CategoryWasteChart({ data }) {
  const sorted = [...data].sort((a, b) => b.wasteKg - a.wasteKg)
  return (
    <Card title="Kategoriye göre israf miktarı" subtitle="Toplam israf (kg) · oran etikette">
      <div className="chart-h-md">
        <ResponsiveContainer>
          <BarChart data={sorted} layout="vertical" margin={{ top: 4, right: 64, left: 8, bottom: 0 }} barCategoryGap="28%">
            <CartesianGrid {...GRID} horizontal={false} vertical />
            <XAxis type="number" {...AXIS} tickFormatter={fmtInt} />
            <YAxis type="category" dataKey="name" {...AXIS} width={112} />
            <Tooltip cursor={{ fill: 'rgba(15,23,42,0.04)' }} content={<ChartTooltip title={(d) => d.name} rows={[
              { key: 'wasteKg', label: 'İsraf', color: COLORS.waste, format: fmtKg },
              { key: 'wasteRatePct', label: 'İsraf oranı', color: 'transparent', format: fmtPctValue },
              { key: 'wasteCost', label: 'Maliyet', color: 'transparent', format: fmtTl },
            ]} />} />
            <Bar dataKey="wasteKg" radius={[0, 4, 4, 0]}>
              {sorted.map((c) => <Cell key={c.id} fill={c.color} />)}
              <LabelList fill="#475467" dataKey="wasteRatePct" position="right" formatter={(v) => fmtPctValue(v)} className="bar-label" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}

function WasteTypeChart({ data }) {
  return (
    <Card title="İsraf türü dağılımı" subtitle="Tabak artığı (kamera) ve dağıtılmayan servis fazlası · kg" actions={<Legend items={[{ label: 'Tabak artığı', color: COLORS.plate }, { label: 'Servis fazlası', color: COLORS.leftover }]} />}>
      <div className="chart-h-md">
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="30%">
            <CartesianGrid {...GRID} />
            <XAxis dataKey="short" {...AXIS} interval={0} />
            <YAxis {...AXIS} tickFormatter={fmtInt} width={48} />
            <Tooltip cursor={{ fill: 'rgba(15,23,42,0.04)' }} content={<ChartTooltip title={(d) => d.name} rows={[
              { key: 'plateWasteKg', label: 'Tabak artığı', color: COLORS.plate, format: fmtKg },
              { key: 'leftoverKg', label: 'Servis fazlası', color: COLORS.leftover, format: fmtKg },
            ]} />} />
            <Bar dataKey="plateWasteKg" stackId="w" fill={COLORS.plate} stroke="#fff" strokeWidth={1} />
            <Bar dataKey="leftoverKg" stackId="w" fill={COLORS.leftover} radius={[4, 4, 0, 0]} stroke="#fff" strokeWidth={1} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}

function WeekComparison({ current, previous }) {
  const prevById = Object.fromEntries(previous.map((c) => [c.id, c]))
  const data = current.map((c) => ({ name: c.name, short: c.short, current: c.wasteRatePct, previous: prevById[c.id]?.wasteRatePct ?? 0 }))
  return (
    <Card title="Bu hafta vs geçen hafta" subtitle="Kategori bazında israf oranı (%)" actions={<Legend items={[{ label: 'Geçen hafta', color: COLORS.previous }, { label: 'Bu hafta', color: COLORS.consumed }]} />}>
      <div className="chart-h-md">
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={2} barCategoryGap="24%">
            <CartesianGrid {...GRID} />
            <XAxis dataKey="short" {...AXIS} interval={0} />
            <YAxis {...AXIS} tickFormatter={(v) => `%${v}`} width={40} />
            <Tooltip cursor={{ fill: 'rgba(15,23,42,0.04)' }} content={<ChartTooltip title={(d) => d.name} rows={[
              { key: 'previous', label: 'Geçen hafta', color: COLORS.previous, format: fmtPctValue },
              { key: 'current', label: 'Bu hafta', color: COLORS.consumed, format: fmtPctValue },
            ]} />} />
            <Bar dataKey="previous" fill={COLORS.previous} radius={[4, 4, 0, 0]} />
            <Bar dataKey="current" fill={COLORS.consumed} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}

function TopDishes({ dishes }) {
  const top = dishes.slice(0, TOP_DISHES)
  const max = top[0]?.wasteKg ?? 1
  return (
    <Card title={`En çok israf edilen ${TOP_DISHES} yemek`} subtitle="Toplam israf miktarına göre sıralı" flush>
      <table className="table">
        <thead><tr><th>Yemek</th><th>İsraf (kg)</th><th className="num">Oran</th><th className="num">Maliyet</th><th>Durum</th></tr></thead>
        <tbody>
          {top.map((d) => {
            const level = wasteLevel(d.wasteRatePct)
            return (
              <tr key={d.id}>
                <td><span className="dish-cell"><span className="chip-dot" style={{ background: CATEGORY_BY_ID[d.category].color }} />{d.name}</span></td>
                <td>
                  <div className="inline-bar"><span style={{ transform: `scaleX(${d.wasteKg / max})`, background: COLORS.waste }} /><em>{fmtInt(d.wasteKg)}</em></div>
                </td>
                <td className="num">{fmtPctValue(d.wasteRatePct)}</td>
                <td className="num">{fmtTl(d.wasteCost)}</td>
                <td><Badge tone={level.tone}>{level.label}</Badge></td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </Card>
  )
}

export default function WasteAnalysis() {
  const { allDays } = useData()
  const [period, setPeriod] = useState(20)
  const days = lastDays(allDays, period)
  const totals = summarizeDays(days)
  const cats = byCategory(days)
  const dishes = byDish(days)
  const worst = [...cats].sort((a, b) => b.wasteRatePct - a.wasteRatePct)[0]
  const thisWeek = lastDays(allDays, WEEK)
  const prevWeek = allDays.slice(-WEEK * 2, -WEEK)
  const prevPeriod = allDays.slice(Math.max(0, allDays.length - period * 2), allDays.length - period)
  const prevTotals = prevPeriod.length ? summarizeDays(prevPeriod) : null

  return (
    <>
      <PageHeader
        eyebrow="Analiz"
        title="İsraf Analizi"
        description="Yemek türlerine göre israf miktarları, israfın kaynağı ve dönemsel karşılaştırmalar."
        actions={<Segmented label="Dönem" options={PERIODS} value={period} onChange={setPeriod} />}
      />
      <div className="kpi-grid kpi-4">
        <StatCard label="Toplam İsraf" value={fmtKg(totals.wasteKg)} icon={Trash2} accent="orange" delta={prevTotals ? pctChange(totals.wasteKg, prevTotals.wasteKg) : undefined} hint={`${totals.days} servis günü`} />
        <StatCard label="Tabak Artığı Payı" value={fmtPctValue((totals.plateWasteKg / totals.wasteKg) * 100)} icon={Layers} accent="amber" hint={`${fmtKg(totals.plateWasteKg)} kamerayla tespit edildi`} />
        <StatCard label="Öğrenci Başına İsraf" value={fmtInt(totals.wastePerDinerG)} unit="g" icon={User} accent="blue" delta={prevTotals ? pctChange(totals.wastePerDinerG, prevTotals.wastePerDinerG) : undefined} />
        <StatCard label="En Riskli Kategori" value={worst.name} icon={AlertTriangle} accent="red" hint={`İsraf oranı ${fmtPctValue(worst.wasteRatePct)}`} />
      </div>
      <div className="grid-2">
        <CategoryWasteChart data={cats} />
        <WasteTypeChart data={cats} />
      </div>
      <div className="grid-2-wide">
        <TopDishes dishes={dishes} />
        <WeekComparison current={byCategory(thisWeek)} previous={byCategory(prevWeek)} />
      </div>
    </>
  )
}
