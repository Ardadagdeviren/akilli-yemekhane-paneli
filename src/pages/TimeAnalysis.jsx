import { useState } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, LabelList } from 'recharts'
import { CalendarX, CalendarCheck, TrendingDown, Activity } from 'lucide-react'
import { useData } from '../context/DataContext.jsx'
import { dailySeries, weeklySeries, weekdayAverages, heatmap, WEEKDAY_SHORT, WEEKDAY_NAMES } from '../data/analytics.js'
import { PILOT_START } from '../data/generator.js'
import { PageHeader, Card, StatCard, Segmented, ChartTooltip } from '../components/ui.jsx'
import { COLORS, AXIS, GRID, heatColor, HEAT_RAMP } from '../components/chartTheme.js'
import { fmtKg, fmtInt, fmtPctValue, fmtTl, fmtDateLong, fmtDateShort } from '../utils/format.js'

const METRICS = [
  { id: 'wasteKg', label: 'İsraf (kg)', format: fmtKg, axis: fmtInt },
  { id: 'wasteRatePct', label: 'İsraf oranı', format: fmtPctValue, axis: (v) => `%${v}` },
  { id: 'wasteCost', label: 'Maliyet', format: fmtTl, axis: (v) => `${Math.round(v / 1000)}B` },
]

function DailyTrend({ series, metric }) {
  const m = METRICS.find((x) => x.id === metric)
  const avg = series.reduce((s, d) => s + d[metric], 0) / series.length
  const pilotLabel = series.find((d) => d.date >= PILOT_START)?.label
  return (
    <Card title="Günlük israf değişimi" subtitle={`${series.length} servis günü · kesikli çizgi dönem ortalaması`}>
      <div className="chart-h-lg">
        <ResponsiveContainer>
          <AreaChart data={series} margin={{ top: 16, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="wasteFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={COLORS.waste} stopOpacity={0.28} />
                <stop offset="100%" stopColor={COLORS.waste} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid {...GRID} />
            <XAxis dataKey="label" {...AXIS} interval={3} />
            <YAxis {...AXIS} tickFormatter={m.axis} width={48} />
            <Tooltip content={<ChartTooltip title={(d) => fmtDateLong(d.date)} rows={[
              { key: metric, label: m.label, color: COLORS.waste, format: m.format },
              { key: 'diners', label: 'Öğrenci', color: 'transparent', format: fmtInt },
            ]} />} />
            <ReferenceLine y={avg} stroke={COLORS.muted} strokeDasharray="4 4" />
            {pilotLabel && <ReferenceLine x={pilotLabel} stroke={COLORS.ink} strokeDasharray="4 4" label={{ value: 'Pilot başlangıcı', position: 'insideTopLeft', fill: COLORS.ink, fontSize: 11 }} />}
            <Area type="monotone" dataKey={metric} stroke={COLORS.waste} strokeWidth={2} fill="url(#wasteFill)" dot={false} activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}

function WeeklyBars({ weeks }) {
  return (
    <Card title="Haftalık toplam israf" subtitle="kg · koyu çubuklar kamera pilotu dönemini gösterir">
      <div className="chart-h-md">
        <ResponsiveContainer>
          <BarChart data={weeks} margin={{ top: 20, right: 8, left: 0, bottom: 0 }} barCategoryGap="26%">
            <CartesianGrid {...GRID} />
            <XAxis dataKey="shortLabel" {...AXIS} />
            <YAxis {...AXIS} tickFormatter={fmtInt} width={48} />
            <Tooltip cursor={{ fill: 'rgba(15,23,42,0.04)' }} content={<ChartTooltip title={(d) => `${d.shortLabel} haftası`} rows={[
              { key: 'wasteKg', label: 'İsraf', color: COLORS.waste, format: fmtKg },
              { key: 'wasteRatePct', label: 'Oran', color: 'transparent', format: fmtPctValue },
              { key: 'days', label: 'Servis günü', color: 'transparent', format: String },
            ]} />} />
            <Bar dataKey="wasteKg" radius={[4, 4, 0, 0]}>
              {weeks.map((w) => <Cell key={w.week} fill={w.isPilot ? COLORS.waste : '#f6c3a6'} />)}
              <LabelList fill="#475467" dataKey="wasteRatePct" position="top" formatter={fmtPctValue} className="bar-label" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}

function WeekdayBars({ data }) {
  const max = Math.max(...data.map((d) => d.wasteRatePct))
  return (
    <Card title="Haftanın günlerine göre" subtitle="Ortalama israf oranı · en kötü gün vurgulu">
      <div className="chart-h-md">
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 20, right: 8, left: 0, bottom: 0 }} barCategoryGap="30%">
            <CartesianGrid {...GRID} />
            <XAxis dataKey="name" {...AXIS} />
            <YAxis {...AXIS} tickFormatter={(v) => `%${v}`} width={40} />
            <Tooltip cursor={{ fill: 'rgba(15,23,42,0.04)' }} content={<ChartTooltip title={(d) => d.name} rows={[
              { key: 'wasteRatePct', label: 'İsraf oranı', color: COLORS.waste, format: fmtPctValue },
              { key: 'avgWasteKg', label: 'Ort. israf', color: 'transparent', format: fmtKg },
              { key: 'avgDiners', label: 'Ort. öğrenci', color: 'transparent', format: fmtInt },
            ]} />} />
            <Bar dataKey="wasteRatePct" radius={[4, 4, 0, 0]}>
              {data.map((d) => <Cell key={d.weekday} fill={d.wasteRatePct === max ? COLORS.waste : '#b7c2d3'} />)}
              <LabelList fill="#475467" dataKey="wasteRatePct" position="top" formatter={fmtPctValue} className="bar-label" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}

function Heatmap({ rows }) {
  const values = rows.flatMap((r) => r.cells.filter((c) => !c.empty).map((c) => c.wasteRatePct))
  const min = Math.min(...values)
  const max = Math.max(...values)
  return (
    <Card title="İsraf ısı haritası" subtitle="Hafta × gün · israf oranı (%)">
      <div className="heatmap" role="table" aria-label="Haftalık israf ısı haritası">
        <div className="hm-row hm-head" role="row">
          <span role="columnheader">Hafta</span>
          {[1, 2, 3, 4, 5].map((wd) => <span key={wd} role="columnheader">{WEEKDAY_SHORT[wd]}</span>)}
        </div>
        {rows.map((r) => (
          <div key={r.week} className="hm-row" role="row">
            <span role="rowheader" className="hm-label">{r.label}</span>
            {r.cells.map((c) => c.empty
              ? <span key={c.weekday} role="cell" className="hm-cell empty" title="Servis yok">—</span>
              : (
                <span key={c.weekday} role="cell" className={`hm-cell ${c.wasteRatePct > (min + max) / 2 + 4 ? 'dark' : ''}`} style={{ background: heatColor(c.wasteRatePct, min, max) }} title={`${fmtDateLong(c.date)}: ${fmtPctValue(c.wasteRatePct)} · ${fmtKg(c.wasteKg)}`}>
                  {Math.round(c.wasteRatePct)}
                </span>
              ))}
          </div>
        ))}
      </div>
      <div className="hm-scale"><span>%{Math.round(min)}</span>{HEAT_RAMP.map((c) => <i key={c} style={{ background: c }} />)}<span>%{Math.round(max)}</span></div>
    </Card>
  )
}

export default function TimeAnalysis() {
  const { allDays } = useData()
  const [metric, setMetric] = useState('wasteKg')
  const series = dailySeries(allDays)
  const weeks = weeklySeries(allDays)
  const weekdays = weekdayAverages(allDays)
  const worstDay = [...series].sort((a, b) => b.wasteKg - a.wasteKg)[0]
  const worstWeekday = [...weekdays].sort((a, b) => b.wasteRatePct - a.wasteRatePct)[0]
  const bestWeekday = [...weekdays].sort((a, b) => a.wasteRatePct - b.wasteRatePct)[0]
  const firstWeek = weeks[0]
  const lastWeek = weeks.at(-1)

  return (
    <>
      <PageHeader eyebrow="Analiz" title="Zaman Analizi" description="Günlük ve haftalık israf değişimleri, en çok israf yapılan günler ve dönemsel eğilimler."
        actions={<Segmented label="Metrik" options={METRICS} value={metric} onChange={setMetric} />} />
      <div className="kpi-grid kpi-4">
        <StatCard label="En Çok İsraf Edilen Gün" value={fmtDateShort(worstDay.date)} icon={CalendarX} accent="red" hint={`${WEEKDAY_NAMES[worstDay.weekday]} · ${fmtKg(worstDay.wasteKg)} · ${fmtPctValue(worstDay.wasteRatePct)}`} />
        <StatCard label="Riskli Gün" value={worstWeekday.name} icon={Activity} accent="orange" hint={`Ortalama israf oranı ${fmtPctValue(worstWeekday.wasteRatePct)}`} />
        <StatCard label="En Verimli Gün" value={bestWeekday.name} icon={CalendarCheck} accent="green" hint={`Ortalama israf oranı ${fmtPctValue(bestWeekday.wasteRatePct)}`} />
        <StatCard label="Dönem Eğilimi" value={`${fmtPctValue(firstWeek.wasteRatePct)} → ${fmtPctValue(lastWeek.wasteRatePct)}`} icon={TrendingDown} accent="blue" hint="İlk haftadan son haftaya israf oranı" />
      </div>
      <DailyTrend series={series} metric={metric} />
      <div className="grid-2">
        <WeeklyBars weeks={weeks} />
        <WeekdayBars data={weekdays} />
      </div>
      <Heatmap rows={heatmap(allDays)} />
    </>
  )
}
