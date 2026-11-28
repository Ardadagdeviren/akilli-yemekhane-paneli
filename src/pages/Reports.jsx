import { useState } from 'react'
import { FileText, Printer, Download, Calendar, CheckCircle2, Leaf } from 'lucide-react'
import { useData } from '../context/DataContext.jsx'
import { summarizeDays, byCategory, byDish, weekdayAverages, MONTHS } from '../data/analytics.js'
import { parseIso } from '../data/generator.js'
import { dishRecommendations } from '../data/recommendations.js'
import { PageHeader, Card, Badge, Segmented } from '../components/ui.jsx'
import { fmtKg, fmtTl, fmtPctValue, fmtInt, fmtDateShort, fmtDateLong, wasteLevel } from '../utils/format.js'

const TYPES = [{ id: 'weekly', label: 'Haftalık' }, { id: 'monthly', label: 'Aylık' }, { id: 'all', label: 'Dönem' }]

function buildReports(days) {
  const weeks = []
  days.forEach((d) => {
    const last = weeks.at(-1)
    const dt = parseIso(d.date)
    if (last && dt.getUTCDay() > parseIso(last.days.at(-1).date).getUTCDay()) last.days.push(d)
    else weeks.push({ days: [d] })
  })
  const weekly = weeks.map((w, idx) => ({
    id: `w-${w.days[0].date}`,
    type: 'weekly',
    title: `Haftalık İsraf Raporu #${idx + 1}`,
    period: `${fmtDateShort(w.days[0].date)} – ${fmtDateShort(w.days.at(-1).date)}`,
    days: w.days,
  }))
  const months = [...new Set(days.map((d) => d.date.slice(0, 7)))].filter((m) => days.filter((d) => d.date.startsWith(m)).length > 5)
  const monthly = months.map((m) => ({
    id: `m-${m}`,
    type: 'monthly',
    title: `Aylık Yönetim Raporu — ${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`,
    period: `${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}${m === '2026-11' ? ' (ay devam ediyor)' : ''}`,
    days: days.filter((d) => d.date.startsWith(m)),
  }))
  const all = [{ id: 'all', type: 'all', title: 'Güz Dönemi Ara Değerlendirme Raporu', period: `${fmtDateShort(days[0].date)} – ${fmtDateShort(days.at(-1).date)}`, days }]
  return [...weekly.reverse(), ...monthly.reverse(), ...all]
}

function toCsv(report) {
  const header = 'Tarih;Yemek;Hazırlanan (kg);Tüketilen (kg);Tabak artığı (kg);Servis fazlası (kg);İsraf maliyeti (TL)'
  const rows = report.days.flatMap((d) => d.items.map((i) => [d.date, i.dishId, i.preparedKg, i.consumedKg, i.plateWasteKg, i.leftoverKg, i.wasteCost].join(';')))
  return [header, ...rows].join('\n')
}

function downloadCsv(report) {
  const blob = new Blob([`﻿${toCsv(report)}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${report.id}-israf-raporu.csv`
  a.click()
  URL.revokeObjectURL(url)
}

function ReportDocument({ report, cafeteria }) {
  const s = summarizeDays(report.days)
  const cats = byCategory(report.days).sort((a, b) => b.wasteCost - a.wasteCost)
  const topDishes = byDish(report.days).slice(0, 5)
  const worstDay = [...weekdayAverages(report.days)].filter((d) => d.avgDiners > 0).sort((a, b) => b.wasteRatePct - a.wasteRatePct)[0]
  const recs = dishRecommendations(report.days).filter((r) => r.action !== 'keep').slice(0, 4)
  const level = wasteLevel(s.wasteRate * 100)
  return (
    <article className="report-doc" id="report-print">
      <header className="doc-head">
        <div className="doc-brand"><span className="brand-mark"><Leaf size={16} /></span><div><strong>Tepsi · Akıllı Yemekhane</strong><span>{cafeteria.name} — {cafeteria.campus}</span></div></div>
        <div className="doc-meta"><span>Rapor tarihi</span><strong>{fmtDateLong('2026-11-28')}</strong></div>
      </header>
      <h2>{report.title}</h2>
      <p className="doc-period"><Calendar size={14} /> {report.period} · {s.days} servis günü · {fmtInt(s.diners)} öğrenci</p>

      <section className="doc-summary">
        <h3>Yönetici özeti</h3>
        <p>
          Bu dönemde toplam <strong>{fmtKg(s.preparedKg)}</strong> yemek hazırlanmış, bunun <strong>{fmtKg(s.consumedKg)}</strong>'ı tüketilmiştir.
          İsraf edilen <strong>{fmtKg(s.wasteKg)}</strong> yemeğin tahmini maliyeti <strong>{fmtTl(s.wasteCost)}</strong>'dir. İsraf oranı <strong>{fmtPctValue(s.wasteRate * 100)}</strong> ile
          {' '}<Badge tone={level.tone}>{level.label}</Badge> seviyededir. En yüksek israf {worstDay?.name} günleri, en maliyetli kategori ise {cats[0]?.name} olmuştur.
        </p>
      </section>

      <div className="doc-kpis">
        <div><span>Hazırlanan</span><strong>{fmtKg(s.preparedKg)}</strong></div>
        <div><span>Tüketilen</span><strong>{fmtKg(s.consumedKg)}</strong></div>
        <div><span>Toplam israf</span><strong>{fmtKg(s.wasteKg)}</strong></div>
        <div><span>İsraf oranı</span><strong>{fmtPctValue(s.wasteRate * 100)}</strong></div>
        <div><span>Maddi kayıp</span><strong>{fmtTl(s.wasteCost)}</strong></div>
      </div>

      <div className="doc-cols">
        <section>
          <h3>Kategori bazında israf</h3>
          <table className="table table-compact">
            <thead><tr><th>Kategori</th><th className="num">İsraf</th><th className="num">Oran</th><th className="num">Maliyet</th></tr></thead>
            <tbody>{cats.map((c) => <tr key={c.id}><td>{c.short}</td><td className="num">{fmtKg(c.wasteKg)}</td><td className="num">{fmtPctValue(c.wasteRatePct)}</td><td className="num">{fmtTl(c.wasteCost)}</td></tr>)}</tbody>
          </table>
        </section>
        <section>
          <h3>En çok israf edilen 5 yemek</h3>
          <table className="table table-compact">
            <thead><tr><th>Yemek</th><th className="num">İsraf</th><th className="num">Oran</th></tr></thead>
            <tbody>{topDishes.map((d) => <tr key={d.id}><td>{d.name}</td><td className="num">{fmtKg(d.wasteKg)}</td><td className="num">{fmtPctValue(d.wasteRatePct)}</td></tr>)}</tbody>
          </table>
        </section>
      </div>

      <section>
        <h3>Önerilen aksiyonlar</h3>
        <ol className="doc-actions">
          {recs.map((r) => <li key={r.id}><CheckCircle2 size={14} /><span><strong>{r.name}:</strong> {r.reason} Önerilen üretim {fmtKg(r.suggestedKg)} ({r.changePct > 0 ? '+' : ''}{r.changePct}%).</span></li>)}
        </ol>
      </section>
      <footer className="doc-foot">Bu rapor tepsi iade bandı kamera verilerinden otomatik oluşturulmuştur. Demo sürümü — örnek veriler.</footer>
    </article>
  )
}

export default function Reports() {
  const { allDays, cafeteria } = useData()
  const reports = buildReports(allDays)
  const [type, setType] = useState('weekly')
  const visible = reports.filter((r) => r.type === type)
  const [selectedId, setSelectedId] = useState(reports[0].id)
  const selected = reports.find((r) => r.id === selectedId) ?? visible[0]

  return (
    <>
      <PageHeader eyebrow="Raporlama" title="Raporlar" description="Yemekhane yönetiminin inceleyebileceği, yazdırılabilir ve dışa aktarılabilir özet raporlar."
        actions={<>
          <button type="button" className="btn btn-outline" onClick={() => downloadCsv(selected)}><Download size={15} /> CSV indir</button>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}><Printer size={15} /> Yazdır / PDF</button>
        </>} />
      <div className="reports-layout">
        <Card title="Rapor arşivi" actions={<Segmented label="Rapor türü" options={TYPES} value={type} onChange={(t) => { setType(t); setSelectedId(reports.find((r) => r.type === t).id) }} />} className="report-list-card">
          <ul className="report-list">
            {visible.map((r) => {
              const s = summarizeDays(r.days)
              return (
                <li key={r.id}>
                  <button type="button" className={`report-item ${selected.id === r.id ? 'active' : ''}`} onClick={() => setSelectedId(r.id)}>
                    <span className="report-icon"><FileText size={16} /></span>
                    <span className="report-text"><strong>{r.title}</strong><span>{r.period}</span></span>
                    <span className="report-figs"><strong>{fmtPctValue(s.wasteRate * 100)}</strong><span>{fmtTl(s.wasteCost)}</span></span>
                  </button>
                </li>
              )
            })}
          </ul>
        </Card>
        <ReportDocument report={selected} cafeteria={cafeteria} />
      </div>
    </>
  )
}
