import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import {
  LayoutDashboard, Trash2, UtensilsCrossed, CalendarRange, Sparkles, Wallet, FileText,
  Bell, Camera, Leaf, Menu, X, Clapperboard, ScanLine,
} from 'lucide-react'
import { useData } from '../context/DataContext.jsx'
import { fmtDateLong } from '../utils/format.js'

export const NAV = [
  { to: '/', label: 'Genel Bakış', icon: LayoutDashboard },
  { to: '/tarama', label: 'Tabak Tarama', icon: ScanLine, badge: 'Canlı' },
  { to: '/israf', label: 'İsraf Analizi', icon: Trash2 },
  { to: '/yemekler', label: 'Yemek Performansı', icon: UtensilsCrossed },
  { to: '/zaman', label: 'Zaman Analizi', icon: CalendarRange },
  { to: '/oneriler', label: 'AI Önerileri', icon: Sparkles, badge: 'Yeni' },
  { to: '/maliyet', label: 'Maliyet & Tasarruf', icon: Wallet },
  { to: '/raporlar', label: 'Raporlar', icon: FileText },
]

function Sidebar({ isOpen, onClose }) {
  const { cafeteria } = useData()
  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Ana menü">
      <div className="brand">
        <span className="brand-mark" aria-hidden>
          <Leaf size={18} />
        </span>
        <div>
          <strong>Tepsi</strong>
          <span>Akıllı Yemekhane</span>
        </div>
        <button type="button" className="icon-btn sidebar-close" onClick={onClose} aria-label="Menüyü kapat">
          <X size={18} />
        </button>
      </div>
      <nav aria-label="Panel bölümleri">
        <p className="nav-caption">Panel</p>
        {NAV.map(({ to, label, icon: Icon, badge }) => (
          <NavLink key={to} to={to} end={to === '/'} className="nav-link" onClick={onClose}>
            <Icon size={18} aria-hidden />
            <span>{label}</span>
            {badge && <em className="nav-badge">{badge}</em>}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-foot">
        <div className="camera-status">
          <span className="pulse-dot" aria-hidden />
          <div>
            <strong>Kamera aktif</strong>
            <span>{cafeteria.name} · Bant 1</span>
          </div>
          <Camera size={16} aria-hidden />
        </div>
        <NavLink to="/tanitim" className="nav-link" onClick={onClose}>
          <Clapperboard size={18} aria-hidden />
          <span>Tanıtım Videosu</span>
        </NavLink>
        <p className="sidebar-note">Demo modu · Örnek veriler</p>
      </div>
    </aside>
  )
}

function Topbar({ onMenu }) {
  const { cafeteria, cafeterias, setCafeteriaId, today } = useData()
  return (
    <header className="topbar">
      <button type="button" className="icon-btn menu-btn" onClick={onMenu} aria-label="Menüyü aç">
        <Menu size={20} />
      </button>
      <div className="topbar-context">
        <label className="select-wrap">
          <span className="sr-only">Yemekhane seçin</span>
          <select value={cafeteria.id} onChange={(e) => setCafeteriaId(e.target.value)}>
            {cafeterias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} — {c.campus}
              </option>
            ))}
          </select>
        </label>
        <span className="topbar-date">Son servis: {fmtDateLong(today.date)}</span>
      </div>
      <div className="topbar-right">
        <button type="button" className="icon-btn has-dot" aria-label="Bildirimler (3 yeni)">
          <Bell size={18} />
        </button>
        <div className="user-chip">
          <span className="avatar" aria-hidden>SK</span>
          <div>
            <strong>Selin Kaya</strong>
            <span>Yemekhane Müdürü</span>
          </div>
        </div>
      </div>
    </header>
  )
}

export default function Layout() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])
  return (
    <div className="shell">
      <Sidebar isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
      {isMenuOpen && <div className="scrim" onClick={() => setIsMenuOpen(false)} aria-hidden />}
      <div className="main">
        <Topbar onMenu={() => setIsMenuOpen(true)} />
        <main className="content" key={pathname}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
