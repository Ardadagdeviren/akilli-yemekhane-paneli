import { CheckCircle2, CircleDashed } from 'lucide-react'
import { dishColor } from './scanApi.js'

function SummaryRow({ item, color }) {
  const isFinished = item.status === 'finished'
  return (
    <li className={`sum-row ${isFinished ? 'is-finished' : ''}`} style={{ '--dish': color }}>
      <div className="sum-head">
        <span className="chip-dot" aria-hidden />
        <strong>{item.dish}</strong>
        {isFinished ? (
          <span className="sum-status good"><CheckCircle2 size={14} aria-hidden /> Bitmiş</span>
        ) : (
          <span className="sum-status warn"><CircleDashed size={14} aria-hidden /> %{item.fullPct} dolu</span>
        )}
      </div>
      <div className="sum-bar" role="meter" aria-valuenow={item.eatenPct} aria-valuemin={0} aria-valuemax={100} aria-label={`${item.dish} yenme oranı`}>
        <span style={{ transform: `scaleX(${item.eatenPct / 100})` }} />
      </div>
      <div className="sum-meta">
        <span><b>%{item.eatenPct}</b> yenmiş</span>
        <span>
          {item.plates === 0 ? 'Fotoğrafta bulunamadı → tükenmiş sayıldı' : `${item.plates} tabakta görüldü`}
        </span>
      </div>
    </li>
  )
}

export default function ScanResults({ result }) {
  const { summary, detections, menu, model } = result
  const avgEaten = Math.round(summary.reduce((s, i) => s + i.eatenPct, 0) / summary.length)
  const record = {
    trayId: `T-${String(Date.now()).slice(-5)}`,
    timestamp: new Date().toISOString().slice(0, 19),
    items: summary.map((s) => ({ dish: s.dish, leftPct: s.fullPct, eatenPct: s.eatenPct, plates: s.plates })),
  }

  return (
    <div className="scan-results">
      <div className="result-hero">
        <div>
          <span className="eyebrow">Ortalama yenme oranı</span>
          <strong>%{avgEaten}</strong>
        </div>
        <p>
          {summary.filter((s) => s.status === 'finished').length} / {menu.length} yemek bitmiş ·{' '}
          {detections.length} tabak tespit edildi
        </p>
      </div>
      <ul className="sum-list">
        {summary.map((item) => (
          <SummaryRow key={item.dish} item={item} color={dishColor(menu.indexOf(item.dish))} />
        ))}
      </ul>
      {detections.length > 0 && (
        <details className="det-notes">
          <summary>Tabak tabak gözlemler ({detections.length})</summary>
          <ol>
            {detections.map((d, i) => (
              <li key={i}>
                <b>{d.dish}</b> · %{d.fullPct} dolu · güven %{Math.round(d.confidence * 100)}
                {d.note && <span> — {d.note}</span>}
              </li>
            ))}
          </ol>
        </details>
      )}
      <details className="det-notes">
        <summary>Veritabanına yazılacak kayıt (JSON)</summary>
        <pre>{JSON.stringify(record, null, 2)}</pre>
      </details>
      <p className="result-foot">Model: {model} · Yüzdeler görsel tahmindir, tartım değildir.</p>
    </div>
  )
}
