// Tanıtım videosunda kullanılan örnek veriler. Gerçek kamera / model bağlantısı yok;
// tüm değerler sahneleri anlatmak için seçilmiş simülasyon değerleridir.

// Sahne geometrisi (1920×1080 sahne koordinatları)
export const TRAY_W = 300
export const TRAY_H = 200
export const TRAYS_TOP = 580 // tepsilerin bant üzerindeki üst kenarı
export const TRAY_SPAWN_X = -340 // belt mesafesi = tepsi ofseti olduğunda tepsinin x'i
export const SCAN_LEFT = 370 // kameranın tam altındaki tepsinin sol kenarı
export const TRAY_GAP = 420 // ardışık tepsiler arası mesafe
export const scanDist = (k) => k * TRAY_GAP + (SCAN_LEFT - TRAY_SPAWN_X)

export const DISHES4 = [
  { id: 'pilav', name: 'Pirinç Pilavı', short: 'Pilav', portion: 200, color: '#f07a45', basePct: 0.24, conf: 97 },
  { id: 'et', name: 'Tavuk Sote', short: 'Et', portion: 200, color: '#2cc78e', basePct: 0.09, conf: 95 },
  { id: 'corba', name: 'Mercimek Çorbası', short: 'Çorba', portion: 250, color: '#4d9bf0', basePct: 0.12, conf: 98 },
  { id: 'sebze', name: 'Taze Fasulye', short: 'Sebze', portion: 200, color: '#ec86ad', basePct: 0.42, conf: 93 },
]

export const MENU = [
  ...DISHES4.map((d) => ({ id: d.id, name: d.id === 'sebze' ? 'Zeytinyağlı Taze Fasulye' : d.name, color: d.color })),
  { id: 'sutlac', name: 'Fırın Sütlaç', color: '#9b8cf0' },
]

// Tepsi içindeki bölmeler (tabldot) — tepsi koordinatları (300×200)
export const COMP = {
  pilav: { x: 14, y: 14, w: 132, h: 80 },
  et: { x: 154, y: 14, w: 132, h: 80 },
  sebze: { x: 14, y: 106, w: 162, h: 80 },
  corba: { x: 186, y: 106, w: 100, h: 80 },
}
export const compCenter = (id) => ({ x: COMP[id].x + COMP[id].w / 2, y: COMP[id].y + COMP[id].h / 2 })

// Kameradan geçen ve analiz edilen tepsiler (kalan %: pilav, et, çorba, sebze)
const ANALYZED = [
  [40, 15, 10, 65], // kahraman tepsi — ayrıntılı analiz edilir
  [20, 0, 5, 80],
  [55, 10, 0, 40],
  [0, 0, 20, 90],
  [35, 25, 15, 50],
  [10, 0, 0, 70],
]
export const ANALYZED_COUNT = ANALYZED.length

export function rng(seed) {
  let s = (seed >>> 0) || 1
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

function clock(k) {
  const base = 12 * 3600 + 46 * 60 + 39 + k * 7
  const h = Math.floor(base / 3600)
  const m = Math.floor((base % 3600) / 60)
  const s = base % 60
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':')
}

export const BELT_TRAYS = []
for (let k = -3; k <= 9; k++) {
  const analyzed = k >= 0 && k < ANALYZED.length
  const r = rng(1000 + (k + 5) * 77)
  const pcts = analyzed ? ANALYZED[k] : DISHES4.map(() => (r() < 0.3 ? 0 : Math.round(10 + r() * 70)))
  const items = DISHES4.map((d, i) => ({ ...d, pct: pcts[i], grams: Math.round((d.portion * pcts[i]) / 100) }))
  BELT_TRAYS.push({
    k,
    o: k * TRAY_GAP,
    seed: 31 + (k + 5) * 13,
    analyzed,
    hero: k === 0,
    id: `#0${4821 + k}`,
    time: clock(k),
    items,
    totalG: items.reduce((s, i) => s + i.grams, 0),
  })
}
export const HERO = BELT_TRAYS.find((t) => t.hero)
export const HERO_PORTION = DISHES4.reduce((s, d) => s + d.portion, 0)
export const HERO_CONSUMPTION = Math.round((1 - HERO.totalG / HERO_PORTION) * 100)
export const FEED = BELT_TRAYS.filter((t) => t.analyzed).reverse()

// Panel değerleri: öğle servisinin o ana kadarki durumu + her yeni tepsi
export const BASE_TRAYS = 1284
export const SNAPSHOTS = (() => {
  const left = Object.fromEntries(DISHES4.map((d) => [d.id, BASE_TRAYS * d.portion * d.basePct]))
  let trays = BASE_TRAYS
  const snap = () => {
    const totalLeft = Object.values(left).reduce((a, b) => a + b, 0)
    const v = { total: totalLeft / 1000, trays, cons: (1 - totalLeft / (trays * HERO_PORTION)) * 100 }
    for (const d of DISHES4) {
      v[`w_${d.id}`] = left[d.id] / 1000
      v[`c_${d.id}`] = (1 - left[d.id] / (trays * d.portion)) * 100
    }
    return v
  }
  const out = [snap()]
  for (const t of BELT_TRAYS.filter((x) => x.analyzed)) {
    trays += 1
    for (const it of t.items) left[it.id] += it.grams
    out.push(snap())
  }
  return out
})()

// Yapay zekâ üretim önerisi (kg) — örnek veri
export const OPT = [
  { name: 'Pirinç Pilavı', color: '#f07a45', today: 220, rec: 185 },
  { name: 'Tavuk Sote', color: '#2cc78e', today: 260, rec: 268 },
  { name: 'Mercimek Çorbası', color: '#4d9bf0', today: 310, rec: 290 },
  { name: 'Taze Fasulye', color: '#ec86ad', today: 240, rec: 175 },
]
export const OPT_MAX = 320
export const OPT_SAVED_KG = OPT.reduce((s, o) => s + Math.max(0, o.today - o.rec), 0) - OPT.reduce((s, o) => s + Math.max(0, o.rec - o.today), 0)

// Öğrenci (tepsi) sayısı: son 10 servis gerçekleşen + 3 servis tahmin
export const FORECAST = {
  actual: [2310, 2380, 2290, 2405, 2150, 2330, 2360, 2275, 2390, 2120],
  predicted: [2290, 2340, 2180],
  band: 90,
}

// --- Tepsi çizimi: yemek şekilleri (deterministik) ---

function blobPath(cx, cy, rx, ry, r, n = 11, jitter = 0.2) {
  const pts = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (r() - 0.5) * 0.25
    const k = 1 - jitter + r() * jitter * 1.6
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k])
  }
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
  let d = `M${mid(pts[n - 1], pts[0]).map((v) => v.toFixed(1)).join(' ')}`
  for (let i = 0; i < n; i++) {
    const p = pts[i]
    const m = mid(p, pts[(i + 1) % n])
    d += ` Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)}`
  }
  return `${d} Z`
}

function inEllipse(cx, cy, rx, ry, r) {
  const t = r() * Math.PI * 2
  const u = Math.sqrt(r())
  return [cx + Math.cos(t) * rx * u, cy + Math.sin(t) * ry * u]
}

// Her yemek için çizim parçaları + segmentasyon yolu + sınır kutusu döndürür.
export function trayGeometry(tray) {
  const r = rng(tray.seed)
  return tray.items.map((it) => {
    const c = COMP[it.id]
    const { x: cx, y: cy } = compCenter(it.id)
    const s = it.pct > 0 ? Math.max(0.28, Math.sqrt(it.pct / 100)) : 0
    const parts = []
    let seg = null
    let box = null

    if (it.id === 'corba') {
      parts.push({ t: 'circle', cx, cy: cy + 2, r: 37, fill: 'rgba(0,0,0,.35)' })
      parts.push({ t: 'circle', cx, cy, r: 36, fill: 'url(#iv-bowl)' })
      parts.push({ t: 'circle', cx, cy, r: 29, fill: '#e2ddd3' })
      if (s > 0) {
        const sr = 9 + 19 * s
        parts.push({ t: 'circle', cx, cy, r: sr, fill: 'url(#iv-soup)' })
        for (let i = 0; i < 6; i++) {
          const [px, py] = inEllipse(cx, cy, sr * 0.7, sr * 0.7, r)
          parts.push({ t: 'circle', cx: px, cy: py, r: 0.8 + r() * 1.4, fill: i % 2 ? '#b8321a' : '#6a8f3a', opacity: 0.8 })
        }
        seg = `M${cx - sr} ${cy} a${sr} ${sr} 0 1 0 ${sr * 2} 0 a${sr} ${sr} 0 1 0 ${-sr * 2} 0 Z`
        box = [cx - sr - 5, cy - sr - 5, sr * 2 + 10, sr * 2 + 10]
      } else {
        parts.push({ t: 'circle', cx, cy, r: 26, fill: 'none', stroke: '#d9a066', sw: 2, opacity: 0.35 })
      }
    } else {
      const rx = (c.w / 2 - 9) * s
      const ry = (c.h / 2 - 8) * s
      if (s > 0) {
        if (it.id === 'pilav') {
          seg = blobPath(cx, cy, rx, ry, r)
          parts.push({ t: 'path', d: seg, fill: '#eadcb8' })
          const n = Math.round(30 + 70 * s * s)
          for (let i = 0; i < n; i++) {
            const [px, py] = inEllipse(cx, cy, rx * 0.92, ry * 0.9, r)
            parts.push({ t: 'ellipse', cx: px, cy: py, rx: 2.6, ry: 1.15, rot: r() * 180, fill: r() > 0.25 ? '#fbf6e8' : '#f3e2b0' })
          }
        } else if (it.id === 'et') {
          seg = blobPath(cx, cy, rx, ry, r, 10, 0.24)
          parts.push({ t: 'path', d: seg, fill: '#a9481f' })
          const n = Math.round(4 + 12 * s)
          for (let i = 0; i < n; i++) {
            const [px, py] = inEllipse(cx, cy, rx * 0.75, ry * 0.7, r)
            const w = 9 + r() * 6
            parts.push({ t: 'rect', x: px - w / 2, y: py - 4, w, h: 8 + r() * 3, rx: 3, rot: r() * 180, fill: r() > 0.4 ? '#d48a52' : '#bf6e3a' })
          }
          for (let i = 0; i < n; i++) {
            const [px, py] = inEllipse(cx, cy, rx * 0.8, ry * 0.75, r)
            parts.push({ t: 'rect', x: px - 3, y: py - 1.5, w: 6, h: 3, rx: 1.5, rot: r() * 180, fill: i % 2 ? '#4f9a35' : '#d63a26' })
          }
        } else if (it.id === 'sebze') {
          seg = blobPath(cx, cy, rx, ry, r, 12, 0.18)
          parts.push({ t: 'path', d: seg, fill: '#c0682f', opacity: 0.85 })
          const n = Math.round(6 + 20 * s)
          for (let i = 0; i < n; i++) {
            const [px, py] = inEllipse(cx, cy, rx * 0.8, ry * 0.72, r)
            const w = 18 + r() * 12
            parts.push({ t: 'rect', x: px - w / 2, y: py - 2.6, w, h: 5.2, rx: 2.6, rot: r() * 180, fill: r() > 0.3 ? '#5c9a37' : '#77b04a' })
          }
          for (let i = 0; i < 4; i++) {
            const [px, py] = inEllipse(cx, cy, rx * 0.7, ry * 0.7, r)
            parts.push({ t: 'circle', cx: px, cy: py, r: 2.4, fill: '#d4432c' })
          }
        }
        box = [cx - rx * 1.08 - 4, cy - ry * 1.08 - 4, rx * 2.16 + 8, ry * 2.16 + 8]
      } else {
        // boş tabak: hafif sos izleri
        for (let i = 0; i < 3; i++) {
          const [px, py] = inEllipse(cx, cy, c.w / 3, c.h / 4, r)
          parts.push({ t: 'ellipse', cx: px, cy: py, rx: 6 + r() * 8, ry: 2 + r() * 3, rot: r() * 180, fill: it.id === 'pilav' ? '#d8cba4' : '#a9562b', opacity: 0.25 })
        }
      }
    }
    return { ...it, cx, cy, top: c.y < 60, parts, seg, box }
  })
}
