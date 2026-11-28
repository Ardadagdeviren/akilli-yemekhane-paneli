// Tepsi iade bandı kamera akışının simülasyonu: periyodik olarak yeni tepsi
// tespitleri üretir ve tabakta kalan yemek oranlarını gösterir.
import { useEffect, useRef, useState } from 'react'
import { ScanLine } from 'lucide-react'
import { DISH_BY_ID, CATEGORY_BY_ID } from '../data/dishes.js'
import { Badge } from './ui.jsx'

const SCAN_INTERVAL_MS = 2600
const MAX_FEED = 6

function randomTray(menu, id) {
  const now = new Date()
  const items = menu
    .filter(() => Math.random() > 0.18)
    .map((dishId) => {
      const dish = DISH_BY_ID[dishId]
      const roll = Math.random()
      const left = roll < 0.55 ? 0 : Math.round(Math.min(95, dish.plateWaste * 100 * (0.5 + Math.random() * 2.2)))
      return { dishId, name: dish.name, color: CATEGORY_BY_ID[dish.category].color, left }
    })
  const wasteG = items.reduce((s, i) => s + (DISH_BY_ID[i.dishId].portionG * i.left) / 100, 0)
  return {
    id,
    time: now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    items,
    wasteG: Math.round(wasteG),
    confidence: 88 + Math.floor(Math.random() * 11),
  }
}

function TrayVisual({ tray }) {
  return (
    <div className="tray-visual" aria-hidden>
      <div className="tray">
        {tray.items.slice(0, 4).map((item, idx) => (
          <span key={item.dishId} className={`plate plate-${idx}`}>
            <span className="plate-food" style={{ background: item.color, transform: `scale(${0.18 + (item.left / 100) * 0.82})` }} />
            <em className="bbox"><span>{item.left > 0 ? `%${item.left}` : '✓'}</span></em>
          </span>
        ))}
      </div>
      <span className="scanline" />
    </div>
  )
}

export default function LiveCamera({ menu }) {
  const [feed, setFeed] = useState(() => [randomTray(menu, 1)])
  const nextId = useRef(2)

  useEffect(() => {
    const timer = setInterval(() => {
      const tray = randomTray(menu, nextId.current)
      nextId.current += 1
      setFeed((f) => [tray, ...f].slice(0, MAX_FEED))
    }, SCAN_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [menu])

  const latest = feed[0]
  return (
    <div className="live-camera">
      <div className="camera-frame">
        <div className="camera-hud">
          <span className="rec"><span className="pulse-dot" /> CANLI</span>
          <span>BANT-1 · 1080p · 24fps</span>
        </div>
        <TrayVisual key={latest.id} tray={latest} />
        <div className="camera-foot">
          <ScanLine size={14} aria-hidden /> Tepsi #{String(4810 + latest.id).padStart(5, '0')} · güven %{latest.confidence}
        </div>
      </div>
      <ul className="feed" aria-live="polite" aria-label="Son tespit edilen tepsiler">
        {feed.map((t) => (
          <li key={t.id} className="feed-item">
            <div className="feed-head">
              <strong>Tepsi #{String(4810 + t.id).padStart(5, '0')}</strong>
              <span>{t.time}</span>
              {t.wasteG === 0 ? <Badge tone="good">Temiz tabak</Badge> : <Badge tone={t.wasteG > 150 ? 'critical' : 'warning'}>{t.wasteG} g artık</Badge>}
            </div>
            <div className="feed-items">
              {t.items.filter((i) => i.left > 0).map((i) => (
                <span key={i.dishId} className="chip">
                  <span className="chip-dot" style={{ background: i.color }} />
                  {i.name} %{i.left}
                </span>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
