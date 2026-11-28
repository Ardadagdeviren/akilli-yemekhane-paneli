import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from 'recharts'
import { ArrowDownUp } from 'lucide-react'
import { useData } from '../context/DataContext.jsx'
import { byCategory, byDish } from '../data/analytics.js'
import { CATEGORIES, CATEGORY_BY_ID } from '../data/dishes.js'
import { PageHeader, Card, Legend, ChartTooltip, Badge, ProgressBar } from '../components/ui.jsx'
import { COLORS, AXIS, GRID } from '../components/chartTheme.js'
import { fmtKg, fmtPctValue, fmtDateShort, wasteLevel } from '../utils/format.js'

const SORTS = {
  wasteRatePct: { label: 'İsraf oranı' },
  consumptionRatePct: { label: 'Tüketim oranı' },
  servings: { label: 'Servis sayısı' },
}

function CategoryStrip({ cats, active, onSelect }) {
  return (
    <div className="cat-strip" role="tablist" aria-label="Kategori filtresi">
      <button type="button" role="tab" aria-selected={active === 'all'} className={`cat-tile ${active === 'all' ? 'active' : ''}`} onClick={() => onSelect('all')}>
        <span className="cat-name">Tüm yemekler</span>
        <span className="cat-metric">{cats.length} kategori</span>
      </button>
      {cats.map((c) => (
        <button key={c.id} type="button" role="tab" aria-selected={active === c.id} className={`cat-tile ${active === c.id ? 'active' : ''}`} onClick={() => onSelect(c.id)}>
          <span className="cat-name"><span className="chip-dot" style={{ background: c.color }} />{c.name}</span>
          <span className="cat-metric"><strong>{fmtPctValue(c.consumptionRatePct)}</strong> tüketim</span>
          <ProgressBar value={c.consumptionRatePct} tone="blue" label={`${c.name} tüketim oranı`} />
          <span className="cat-waste">İsraf {fmtPctValue(c.wasteRatePct)}</span>
        </button>
      ))}
    </div>
  )
}

function ConsumptionBreakdown({ dishes }) {
  const data = dishes.map((d) => {
    const consumed = d.consumptionRatePct
    const leftover = Math.round((d.leftoverKg / d.preparedKg) * 1000) / 10
    return { name: d.name, consumed, leftover, plate: Math.max(0, Math.round((100 - consumed - leftover) * 10) / 10) }
  })
  return (
    <Card title="Tüketim profili" subtitle="Hazırlanan miktarın yüzde dağılımı" actions={<Legend items={[{ label: 'Tüketilen', color: COLORS.consumed }, { label: 'Tabak artığı', color: COLORS.plate }, { label: 'Servis fazlası', color: COLORS.leftover }]} />}>
      <div style={{ height: Math.max(220, data.length * 30) }}>
        <ResponsiveContainer>
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }} barCategoryGap="22%">
            <CartesianGrid {...GRID} horizontal={false} vertical />
            <XAxis type="number" domain={[0, 100]} {...AXIS} tickFormatter={(v) => `%${v}`} />
            <YAxis type="category" dataKey="name" {...AXIS} width={150} />
            <Tooltip cursor={{ fill: 'rgba(15,23,42,0.04)' }} content={<ChartTooltip title={(d) => d.name} rows={[
              { key: 'consumed', label: 'Tüketilen', color: COLORS.consumed, format: fmtPctValue },
              { key: 'plate', label: 'Tabak artığı', color: COLORS.plate, format: fmtPctValue },
              { key: 'leftover', label: 'Servis fazlası', color: COLORS.leftover, format: fmtPctValue },
            ]} />} />
            <Bar dataKey="consumed" stackId="p" fill={COLORS.consumed} stroke="#fff" strokeWidth={1} />
            <Bar dataKey="plate" stackId="p" fill={COLORS.plate} stroke="#fff" strokeWidth={1} />
            <Bar dataKey="leftover" stackId="p" fill={COLORS.leftover} radius={[0, 4, 4, 0]} stroke="#fff" strokeWidth={1} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}

function DishDetail({ dish }) {
  if (!dish) return null
  const level = wasteLevel(dish.wasteRatePct)
  const history = dish.history.map((h) => ({ ...h, label: fmtDateShort(h.date) }))
  return (
    <Card title={dish.name} subtitle={`${CATEGORY_BY_ID[dish.category].name} · ${dish.servings} kez servis edildi`} actions={<Badge tone={level.tone}>{level.label}</Badge>}>
      <dl className="detail-stats">
        <div><dt>Ort. hazırlanan</dt><dd>{fmtKg(dish.preparedKg / dish.servings)}</dd></div>
        <div><dt>Tüketim oranı</dt><dd>{fmtPctValue(dish.consumptionRatePct)}</dd></div>
        <div><dt>Tabak artığı</dt><dd>{fmtPctValue(dish.plateRatePct)}</dd></div>
        <div><dt>Erken tükenme</dt><dd>{dish.ranOutCount} gün</dd></div>
      </dl>
      <p className="mini-title">Servis bazında israf oranı</p>
      <div className="chart-h-sm">
        <ResponsiveContainer>
          <LineChart data={history} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid {...GRID} />
            <XAxis dataKey="label" {...AXIS} />
            <YAxis {...AXIS} tickFormatter={(v) => `%${v}`} width={40} />
            <ReferenceLine y={15} stroke={COLORS.saving} strokeDasharray="4 4" label={{ value: 'Hedef %15', fill: COLORS.ink, fontSize: 10, position: 'insideTopRight' }} />
            <Tooltip content={<ChartTooltip title={(d) => fmtDateShort(d.date)} rows={[
              { key: 'wasteRatePct', label: 'İsraf oranı', color: COLORS.waste, format: fmtPctValue },
              { key: 'wasteKg', label: 'İsraf', color: 'transparent', format: fmtKg },
            ]} />} />
            <Line type="monotone" dataKey="wasteRatePct" stroke={COLORS.waste} strokeWidth={2} dot={{ r: 4, fill: COLORS.waste, stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 6 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}

function DishTable({ dishes, selectedId, onSelect, sortKey, onSort }) {
  return (
    <Card title="Yemek bazında performans" subtitle="Detay için bir satıra tıklayın" flush actions={
      <label className="select-inline"><ArrowDownUp size={14} aria-hidden />
        <select value={sortKey} onChange={(e) => onSort(e.target.value)} aria-label="Sıralama">
          {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </label>
    }>
      <div className="table-scroll">
        <table className="table table-hover">
          <thead><tr><th>Yemek</th><th className="num">Servis</th><th>Tüketim</th><th className="num">İsraf</th><th>Durum</th></tr></thead>
          <tbody>
            {dishes.map((d) => {
              const level = wasteLevel(d.wasteRatePct)
              return (
                <tr key={d.id} className={selectedId === d.id ? 'selected' : ''} onClick={() => onSelect(d.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onSelect(d.id)}>
                  <td><span className="dish-cell"><span className="chip-dot" style={{ background: CATEGORY_BY_ID[d.category].color }} />{d.name}</span></td>
                  <td className="num">{d.servings}</td>
                  <td><div className="rate-cell"><ProgressBar value={d.consumptionRatePct} tone="blue" label={`${d.name} tüketim`} /><span>{fmtPctValue(d.consumptionRatePct)}</span></div></td>
                  <td className="num">{fmtPctValue(d.wasteRatePct)}</td>
                  <td><Badge tone={level.tone}>{level.label}</Badge></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

export default function DishPerformance() {
  const { allDays } = useData()
  const [category, setCategory] = useState('all')
  const [sortKey, setSortKey] = useState('wasteRatePct')
  const all = byDish(allDays)
  const filtered = all
    .filter((d) => category === 'all' || d.category === category)
    .sort((a, b) => b[sortKey] - a[sortKey])
  const [selectedId, setSelectedId] = useState(null)
  const selected = filtered.find((d) => d.id === selectedId) ?? filtered[0]
  const cats = byCategory(allDays).sort((a, b) => CATEGORIES.findIndex((c) => c.id === a.id) - CATEGORIES.findIndex((c) => c.id === b.id))

  return (
    <>
      <PageHeader eyebrow="Analiz" title="Yemek Performansı" description="Pilav, çorba, et, sebze ve diğer yemeklerin tüketim ve israf oranları — tüm dönem (44 servis günü)." />
      <CategoryStrip cats={cats} active={category} onSelect={setCategory} />
      <div className="grid-2-wide">
        <DishTable dishes={filtered} selectedId={selected?.id} onSelect={setSelectedId} sortKey={sortKey} onSort={setSortKey} />
        <DishDetail dish={selected} />
      </div>
      <ConsumptionBreakdown dishes={filtered} />
    </>
  )
}
