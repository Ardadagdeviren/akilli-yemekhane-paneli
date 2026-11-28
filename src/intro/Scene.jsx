// Tanıtım videosunun sahne öğeleri (1920×1080 sabit sahne). Hareketleri engine.js yönetir.
import { memo, useMemo } from 'react'
import { Leaf, Trash2, EyeOff, CircleHelp, Sparkles, Check, ScanLine, ChartColumn, TrendingDown, Wallet, Cpu } from 'lucide-react'
import {
  BELT_TRAYS, DISHES4, MENU, FEED, HERO, OPT, OPT_MAX, OPT_SAVED_KG, FORECAST, QUEUE, SNAPSHOTS, COMP, trayGeometry,
} from './demoData.js'

// Servis sonunda tüketimi en düşük yemek (paneldeki öne çıkan bilgi)
const LAST = SNAPSHOTS[SNAPSHOTS.length - 1]
const WORST = DISHES4.reduce((a, d) => (LAST[`c_${d.id}`] < LAST[`c_${a.id}`] ? d : a))
const PILAV = OPT.find((o) => o.name === 'Pirinç Pilavı')
// Günlük tasarruf: azaltılan kg × birim maliyet (TL/kg, dishes.js ile aynı ölçek)
const COST_PER_KG = { 'Etli Güveç': 330, 'Pirinç Pilavı': 58, 'Kuru Fasulye': 98, 'Mercimek Çorbası': 36 }
const OPT_TL = OPT.reduce((s, o) => s + Math.max(0, o.today - o.rec) * COST_PER_KG[o.name], 0)

// Etiket merkezleri (tepsi koordinatı): yan yana iki etiket çakışmasın diye dışa doğru kaydırılır.
const LABEL_X = { guvec: 48, pilav: 252, fasulye: 48, corba: 252 }
const STEPS = ['Görüntü alma', 'Yemek tanıma', 'Kalan miktar', 'Veri aktarımı', 'Üretim optimizasyonu']

function Defs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <defs>
        <linearGradient id="iv-steel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#dfe5ea" />
          <stop offset=".45" stopColor="#b3bdc6" />
          <stop offset=".7" stopColor="#cfd6dc" />
          <stop offset="1" stopColor="#8f9aa5" />
        </linearGradient>
        <linearGradient id="iv-well" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8d98a3" />
          <stop offset=".25" stopColor="#bcc5cd" />
          <stop offset="1" stopColor="#d3d9de" />
        </linearGradient>
        <radialGradient id="iv-bowl" cx=".4" cy=".35" r=".75">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".8" stopColor="#e9e6df" />
          <stop offset="1" stopColor="#bdb8ad" />
        </radialGradient>
        <radialGradient id="iv-soup" cx=".4" cy=".35" r=".8">
          <stop offset="0" stopColor="#f4a748" />
          <stop offset=".7" stopColor="#e07f26" />
          <stop offset="1" stopColor="#c4661b" />
        </radialGradient>
        <pattern id="iv-gridpat" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="rgba(110,230,255,.35)" strokeWidth=".6" />
        </pattern>
      </defs>
    </svg>
  )
}

function Part({ p }) {
  const tr = p.rot != null ? `rotate(${p.rot.toFixed(0)} ${(p.cx ?? p.x + p.w / 2).toFixed(1)} ${(p.cy ?? p.y + p.h / 2).toFixed(1)})` : undefined
  if (p.t === 'circle') return <circle cx={p.cx} cy={p.cy} r={p.r} fill={p.fill} stroke={p.stroke} strokeWidth={p.sw} opacity={p.opacity} />
  if (p.t === 'ellipse') return <ellipse cx={p.cx} cy={p.cy} rx={p.rx} ry={p.ry} fill={p.fill} opacity={p.opacity} transform={tr} />
  if (p.t === 'rect') return <rect x={p.x} y={p.y} width={p.w} height={p.h} rx={p.rx} fill={p.fill} transform={tr} />
  return <path d={p.d} fill={p.fill} opacity={p.opacity} />
}

function cornerPath([x, y, w, h], l = 10) {
  return `M${x} ${y + l}V${y}H${x + l} M${x + w - l} ${y}H${x + w}V${y + l} M${x + w} ${y + h - l}V${y + h}H${x + w - l} M${x + l} ${y + h}H${x}V${y + h - l}`
}

function Tray({ tray }) {
  const geo = useMemo(() => trayGeometry(tray), [tray])
  return (
    <div className="iv-tray" data-o={tray.o} data-k={tray.k} data-hero={tray.hero ? '1' : undefined}>
      <svg className="iv-tray-svg" viewBox="0 0 300 200" width="300" height="200" aria-hidden>
        <rect x="4" y="8" width="296" height="194" rx="18" fill="rgba(0,0,0,.45)" />
        <rect x="0" y="0" width="300" height="196" rx="18" fill="url(#iv-steel)" stroke="rgba(255,255,255,.55)" strokeWidth="1.2" />
        {Object.entries(COMP).map(([id, c]) => (
          <rect key={id} x={c.x} y={c.y} width={c.w} height={c.h} rx="12" fill="url(#iv-well)" stroke="rgba(60,70,80,.35)" strokeWidth="1" />
        ))}
        <g className="iv-food">
          {geo.map((g) => (
            <g key={g.id}>{g.parts.map((p, i) => <Part key={i} p={p} />)}</g>
          ))}
        </g>
        <path d="M8 10 Q150 -2 292 10" stroke="rgba(255,255,255,.7)" strokeWidth="1.5" fill="none" />
      </svg>

      {tray.hero && (
        <div className="iv-hero-ov">
          <svg viewBox="0 0 300 200" width="300" height="200" className="iv-ov-svg" aria-hidden>
            <rect className="iv-grid" x="0" y="0" width="300" height="196" rx="18" fill="url(#iv-gridpat)" />
            {geo.map((g) => g.seg && (
              <path key={`s-${g.id}`} className="iv-seg" d={g.seg} pathLength="1" stroke={g.color} fill={`${g.color}40`} />
            ))}
            {geo.map((g) => g.box && (
              <path key={`b-${g.id}`} className="iv-box" d={cornerPath(g.box)} stroke={g.color} />
            ))}
          </svg>
          <i className="iv-sweep" />
          {geo.map((g) => (
            <div key={`l-${g.id}`} className={`iv-label ${g.top ? 'up' : 'down'}`} style={{ left: LABEL_X[g.id], '--c': g.color }}>
              <div className="iv-label-head">
                <span className="dot" />
                <b>{g.name}</b>
                <em>%{g.conf}</em>
              </div>
              <div className="iv-label-amt">
                <div className="row">
                  <span>Kalan</span>
                  <b>%<span className="iv-amt-pct">0</span></b>
                  <span className="g"><span className="iv-amt-g">0</span> g</span>
                </div>
                <div className="iv-amt-bar"><i /></div>
              </div>
            </div>
          ))}
          <div className="iv-mini-tag"><Check size={13} /> {tray.id} · {tray.totalG} g artık</div>
        </div>
      )}

      {tray.analyzed && !tray.hero && (
        <div className="iv-mini-ov">
          <svg viewBox="0 0 300 200" width="300" height="200" aria-hidden>
            <rect className="iv-grid" x="0" y="0" width="300" height="196" rx="18" fill="url(#iv-gridpat)" />
            {geo.filter((g) => g.box).map((g) => (
              <rect key={g.id} className="iv-mini-box" x={g.box[0]} y={g.box[1]} width={g.box[2]} height={g.box[3]} rx="8" stroke={g.color} fill={`${g.color}2a`} />
            ))}
          </svg>
          <i className="iv-sweep" />
          {geo.map((g) => (
            <span key={g.id} className={`iv-mini-chip ${g.pct ? '' : 'clean'}`} style={{ left: g.cx, top: g.cy, '--c': g.color }}>
              {g.short} {g.pct ? `%${g.pct}` : '✓'}
            </span>
          ))}
          <div className="iv-mini-tag"><Check size={13} /> {tray.id} · {tray.totalG} g artık</div>
        </div>
      )}
      {tray.analyzed && <span className="iv-qnum" data-qnum={tray.k}>{tray.k + 1}</span>}
    </div>
  )
}

function Environment() {
  return (
    <>
      <div className="iv-wall" />
      <div className="iv-ceiling">
        <i className="iv-lamp" style={{ left: 120 }} />
        <i className="iv-lamp" style={{ left: 760 }} />
        <i className="iv-lamp" style={{ left: 1400 }} />
      </div>
      <div className="iv-backsplash" />
      <div className="iv-sign">
        <span>TEPSİ İADE</span>
        <b>BANT 1</b>
        <em>→</em>
      </div>
      <div className="iv-hatch">
        <div className="iv-hatch-in" />
        <span className="iv-hatch-label">BULAŞIKHANE</span>
      </div>
      <div className="iv-floor" />
      {[70, 560, 1040].map((x) => <i key={x} className="iv-leg" style={{ left: x }} />)}
    </>
  )
}

function Belt() {
  return (
    <div className="iv-belt">
      <div className="iv-rail top" />
      <div className="iv-belt-surface" />
      <div className="iv-rail bottom" />
      <div className="iv-belt-front">
        {Array.from({ length: 15 }, (_, i) => (
          <i key={i} className="iv-roller" style={{ left: 20 + i * 76 }} />
        ))}
      </div>
    </div>
  )
}

function Camera() {
  return (
    <>
      <div className="iv-ceil-rail" />
      <div className="iv-cam">
        <i className="iv-cam-pole" />
        <div className="iv-cam-body">
          <span className="iv-cam-brand">AI·CAM</span>
          <i className="iv-cam-led" />
          <i className="iv-cam-vent" />
        </div>
        <div className="iv-cam-lens"><i /></div>
      </div>
      <div className="iv-beam" />
      <div className="iv-flash" />
      <div className="iv-viewfinder">
        <i className="c tl" /><i className="c tr" /><i className="c bl" /><i className="c br" />
        <i className="cross" />
      </div>
      <div className="iv-caminfo">
        <div className="top"><span className="rec"><i />REC</span> CAM-01 · Bant 1 <span className="iv-caminfo-count">1 / {QUEUE.length}</span></div>
        <div className="mid"><ScanLine size={16} /> Tepsi <b className="iv-caminfo-id">{HERO.id}</b> <span>en net kare seçildi</span></div>
        <div className="iv-caminfo-total">
          Toplam artık <b><span className="iv-total-g">0</span> g</b> · Tüketim <b>%<span className="iv-total-c">0</span></b>
        </div>
      </div>
    </>
  )
}

function Menu() {
  return (
    <div className="iv-menu">
      <h5><Cpu size={15} /> Günün menüsüyle eşleştirme</h5>
      {MENU.map((m) => (
        <div key={m.id} className="iv-menu-item" data-menu={m.id}>
          <i className="hl" />
          <i className="match" style={{ background: `${m.color}22`, borderColor: `${m.color}88` }} />
          <span className="dot" style={{ background: m.color }} />
          <span className="name">{m.name}</span>
          <Check className="iv-menu-check" size={16} style={{ color: m.color }} />
        </div>
      ))}
      <p>Aday sınıflar yalnızca günün 5 yemeği</p>
    </div>
  )
}

function Queue() {
  return (
    <div className="iv-queue">
      <h5><ScanLine size={15} /> Tarama sırası · Bant 1</h5>
      {QUEUE.map((t, i) => (
        <div key={t.k} className="iv-q-row" data-q={t.k}>
          <span className="n">{i + 1}</span>
          <b>Tepsi {t.id}</b>
          <span className="st">
            <em className="wait">Sırada</em>
            <em className="act">Taranıyor…</em>
            <em className="done"><Check size={13} /> {t.totalG} g</em>
          </span>
        </div>
      ))}
    </div>
  )
}

function Steps() {
  return (
    <div className="iv-steps">
      <div className="iv-steps-brand"><span className="iv-mark sm"><Leaf size={14} /></span> Tepsi · AI tabak analizi</div>
      {STEPS.map((s, i) => (
        <div key={s} className="iv-step" data-step={i + 1}>
          <b>0{i + 1}</b>
          <span>{s}</span>
        </div>
      ))}
    </div>
  )
}

function Panel() {
  return (
    <aside className="iv-panel">
      <header className="iv-panel-head">
        <span className="iv-mark sm"><Leaf size={15} /></span>
        <div>
          <strong>Tepsi · Yönetim Paneli</strong>
          <span>Merkez Yemekhane · Öğle servisi</span>
        </div>
        <span className="iv-live"><i /> CANLI</span>
      </header>

      <div className="iv-kpis">
        <div className="iv-kpi" data-kpi="total">
          <i className="iv-glow" />
          <span>Toplam israf</span>
          <strong className="iv-kpi-value"><b data-v="total">0</b> <small>kg</small></strong>
          <em>bugün · tabak artığı</em>
        </div>
        <div className="iv-kpi">
          <i className="iv-glow" />
          <span>Analiz edilen tepsi</span>
          <strong><b data-v="trays">0</b></strong>
          <em>Bant 1 · kamera</em>
        </div>
        <div className="iv-kpi">
          <i className="iv-glow" />
          <span>Ortalama tüketim</span>
          <strong><small>%</small><b data-v="cons">0</b></strong>
          <em>porsiyon bazında</em>
        </div>
      </div>

      <section className="iv-sec">
        <h4>Yemek bazlı analiz <span>tüketim · israf</span></h4>
        {DISHES4.map((d) => (
          <div key={d.id} className="iv-row" data-row={d.id} style={{ '--c': d.color }}>
            <i className="iv-glow" />
            <span className="iv-row-dot" />
            <div className="iv-row-main">
              <div className="iv-row-top">
                <span>{d.name}</span>
                <span className="muted">tüketim %<b data-v={`c-${d.id}`}>0</b></span>
              </div>
              <div className="iv-bar"><span data-bar={d.id} /></div>
            </div>
            <div className="iv-row-kg"><b data-v={`w-${d.id}`}>0</b><small>kg israf</small></div>
          </div>
        ))}
      </section>

      <section className="iv-sec">
        <h4>Son analizler <span>kameradan canlı</span></h4>
        <div className="iv-feed">
          {FEED.map((t) => (
            <div key={t.k} className="iv-feed-row" data-feed={t.k}>
              <div className="iv-feed-inner">
                <div className="l">
                  <strong>Tepsi {t.id}</strong>
                  <span>{t.time}</span>
                </div>
                <div className="chips">
                  {t.items.filter((i) => i.pct > 0).map((i) => (
                    <span key={i.id}><i style={{ background: i.color }} />{i.short} %{i.pct}</span>
                  ))}
                </div>
                <b className={t.totalG > 250 ? 'hi' : ''}>{t.totalG} g</b>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="iv-insight">
        <Sparkles size={18} />
        <div>
          <strong>En çok geri dönen yemek: {WORST.name}</strong>
          <span>Tüketim %{Math.round(LAST[`c_${WORST.id}`])} · porsiyon ve tarif gözden geçirilmeli</span>
        </div>
      </div>
    </aside>
  )
}

function Forecast() {
  const W = 470
  const Hh = 220
  const all = [...FORECAST.actual, ...FORECAST.predicted]
  const n = all.length
  const x = (i) => 20 + (i * (W - 40)) / (n - 1)
  const y = (v) => 20 + ((2500 - v) / (2500 - 2000)) * (Hh - 50)
  const actual = FORECAST.actual.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ')
  const last = FORECAST.actual.length - 1
  const pred = [FORECAST.actual[last], ...FORECAST.predicted]
  const predPath = pred.map((v, j) => `${j ? 'L' : 'M'}${x(last + j).toFixed(1)} ${y(v).toFixed(1)}`).join(' ')
  const band = [
    ...pred.map((v, j) => `${x(last + j)},${y(v + (j ? FORECAST.band : 0))}`),
    ...pred.map((v, j) => `${x(last + j)},${y(v - (j ? FORECAST.band : 0))}`).reverse(),
  ].join(' ')
  const tx = x(last + 1)
  const tyv = y(FORECAST.predicted[0])
  return (
    <svg viewBox={`0 0 ${W} ${Hh}`} width={W} height={Hh} className="iv-fc" aria-hidden>
      <defs>
        <clipPath id="iv-fc-reveal"><rect x="0" y="0" width="0" height={Hh} /></clipPath>
      </defs>
      {[2000, 2250, 2500].map((v) => (
        <g key={v}>
          <line x1="20" x2={W - 20} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,.07)" />
          <text x={W - 18} y={y(v) - 5} textAnchor="end" className="iv-fc-axis">{v.toLocaleString('tr-TR')}</text>
        </g>
      ))}
      <line x1={x(last) + 0.5} x2={x(last) + 0.5} y1="14" y2={Hh - 28} stroke="rgba(255,255,255,.18)" strokeDasharray="3 4" />
      <text x={x(last) - 6} y={Hh - 10} textAnchor="end" className="iv-fc-axis">geçmiş 10 servis</text>
      <text x={x(last) + 8} y={Hh - 10} className="iv-fc-axis hi">tahmin</text>
      <path className="iv-fc-actual" d={actual} pathLength="1" />
      <g className="iv-fc-dots">
        {FORECAST.actual.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r="3.2" />)}
      </g>
      <g clipPath="url(#iv-fc-reveal)">
        <polygon points={band} className="iv-fc-band" />
        <path d={predPath} className="iv-fc-pred" />
        {FORECAST.predicted.map((v, j) => <circle key={j} cx={x(last + 1 + j)} cy={y(v)} r="4" className="iv-fc-pdot" />)}
      </g>
      <g className="iv-fc-note">
        <rect x={tx - 58} y={tyv - 52} width="116" height="36" rx="8" />
        <text x={tx} y={tyv - 37} textAnchor="middle" className="t1">Yarın</text>
        <text x={tx} y={tyv - 22} textAnchor="middle" className="t2">≈ {FORECAST.predicted[0].toLocaleString('tr-TR')} öğrenci</text>
      </g>
    </svg>
  )
}

function Optimization() {
  return (
    <div className="iv-opt">
      <header>
        <span className="iv-chip-ai"><Sparkles size={15} /> Yapay zekâ önerisi</span>
        <h3>Yarınki öğle servisi için üretim planı</h3>
        <p>8 haftalık tepsi analizi verisi ve talep tahmini ile hesaplandı · örnek veri</p>
      </header>
      <div className="iv-opt-grid">
        <section>
          <h4><ChartColumn size={16} /> Yemek bazlı üretim (kg)</h4>
          <div className="iv-opt-legend"><span><i className="today" /> Bugün üretilen</span><span><i className="rec" /> Önerilen</span></div>
          {OPT.map((o) => {
            const delta = Math.round(((o.rec - o.today) / o.today) * 100)
            return (
              <div key={o.name} className="iv-opt-row">
                <div className="name"><i style={{ background: o.color }} />{o.name}</div>
                <div className="bars">
                  <div className="iv-opt-bar today" style={{ '--w': `${(o.today / OPT_MAX) * 100}%` }}><i /><span>{o.today}</span></div>
                  <div className="iv-opt-bar rec" style={{ '--w': `${(o.rec / OPT_MAX) * 100}%` }}><i /><span>{o.rec}</span></div>
                </div>
                <b className={`iv-opt-delta ${delta < 0 ? 'down' : 'up'}`}>{delta > 0 ? '+' : ''}{delta}%</b>
              </div>
            )
          })}
        </section>
        <section>
          <h4><TrendingDown size={16} /> Öğrenci sayısı tahmini</h4>
          <Forecast />
        </section>
      </div>
      <footer>
        <div className="iv-opt-stat"><TrendingDown size={22} /><div><b>−{OPT_SAVED_KG} kg</b><span>günlük üretim fazlası</span></div></div>
        <div className="iv-opt-stat"><Wallet size={22} /><div><b>≈ ₺{(Math.round(OPT_TL / 100) * 100).toLocaleString('tr-TR')}</b><span>günlük maliyet tasarrufu</span></div></div>
        <div className="iv-opt-stat"><Leaf size={22} /><div><b>%{Math.round(((PILAV.today - PILAV.rec) / PILAV.today) * 100)}</b><span>daha az pilav üretimi</span></div></div>
      </footer>
    </div>
  )
}

function Title() {
  return (
    <div className="iv-title">
      <span className="iv-mark lg"><Leaf size={56} /></span>
      <h1 className="iv-word" aria-label="Tepsi">{'Tepsi'.split('').map((c, i) => <span key={i}>{c}</span>)}</h1>
      <p className="iv-title-tag">Yapay zekâ ile tabak analizi ve yemek israfı verisi</p>
      <p className="iv-title-q">Hazırlanan yemeğin ne kadarı gerçekten tüketiliyor?</p>
    </div>
  )
}

function Problems() {
  const items = [
    { icon: Trash2, t: 'Tabakta kalan yemek çöpe gidiyor', d: 'Hazırlanan yemeğin önemli bir kısmı iade bandından geri dönüyor.' },
    { icon: EyeOff, t: 'İsraf ölçülmüyor', d: 'Hangi yemeğin ne kadar artığı kaldığı bilinmiyor; elle tartım sürekli yapılamıyor.' },
    { icon: CircleHelp, t: 'Ölçülmeyen sorun yönetilemez', d: 'Üretim planı veriye değil, alışkanlığa ve tahmine dayanıyor.' },
  ]
  return (
    <div className="iv-problems">
      {items.map(({ icon: Icon, t, d }, i) => (
        <div key={t} className="iv-problem">
          <span className="ic"><Icon size={26} /></span>
          <div>
            <em>0{i + 1} · Problem</em>
            <strong>{t}</strong>
            <p>{d}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

function Outro() {
  return (
    <div className="iv-outro">
      <span className="iv-mark lg"><Leaf size={56} /></span>
      <h1 className="iv-word" aria-label="Tepsi">{'Tepsi'.split('').map((c, i) => <span key={i}>{c}</span>)}</h1>
      <p className="iv-outro-line">Ölçülen israf, yönetilebilir israftır.</p>
      <div className="iv-pillars">
        <div className="iv-pillar"><ScanLine size={26} /><b>Ölç</b><span>Her tepsi, her yemek</span></div>
        <div className="iv-pillar"><ChartColumn size={26} /><b>Analiz et</b><span>Canlı yönetim paneli</span></div>
        <div className="iv-pillar"><Sparkles size={26} /><b>Optimize et</b><span>Yapay zekâ ile üretim planı</span></div>
      </div>
      <p className="iv-outro-foot">Daha az israf. Daha akıllı yemekhaneler.</p>
    </div>
  )
}

// Sahne bir kez çizilir; sonrasında yalnızca GSAP dokunur (React yeniden çizmesin diye memo).
export default memo(function Scene() {
  return (
    <>
      <Defs />
      <Environment />
      <Belt />
      <div className="iv-trays">
        {BELT_TRAYS.map((t) => <Tray key={t.k} tray={t} />)}
      </div>
      <div className="iv-curtain">
        {Array.from({ length: 7 }, (_, i) => <i key={i} style={{ left: i * 21, animationDelay: `${i * -0.37}s` }} />)}
      </div>
      <Camera />
      <div className="iv-vignette" />
      <div className="iv-dim" />
      <Steps />
      <Menu />
      <Queue />
      <Panel />
      <Optimization />
      <Title />
      <Problems />
      <Outro />
      {Array.from({ length: 8 }, (_, i) => <i key={i} className="iv-packet" />)}
    </>
  )
})
