import React, { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { getAreas } from '../utils/api'
import {
  LayoutDashboard, ChevronRight, Table2, Menu, X,
  Sun, Moon, TrendingUp
} from 'lucide-react'

export default function Layout({ children }) {
  const [areas, setAreas] = useState([])
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light')
  const location = useLocation()

  useEffect(() => {
    getAreas().then(setAreas).catch(console.error)
  }, [])

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light'
    setTheme(next)
    localStorage.setItem('theme', next)
    document.documentElement.setAttribute('data-theme', next)
  }

  const isActive = (path) => location.pathname === path
  const isAreaActive = (id) => location.pathname === `/area/${id}`

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--bg-primary)' }}>

      {/* ── Sidebar ── */}
      <aside
        className="flex-shrink-0 flex flex-col overflow-hidden transition-all duration-300"
        style={{
          width: sidebarOpen ? 272 : 0,
          background: 'var(--bg-sidebar)',
          borderRight: '1px solid var(--border)',
        }}
      >
        {/* Logo header */}
        <div className="px-4 py-5 flex-shrink-0" style={{ borderBottom: '1px solid var(--border)' }}>
          <img src="/logo-idexud.png" alt="IDEXUD" className="w-full object-contain" style={{ maxHeight: 72 }} />
        </div>

        {/* Nav links */}
        <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-0.5">
          <NavItem to="/" icon={<LayoutDashboard size={15} />} label="Resumen general" active={isActive('/')} />
          <NavItem to="/tabla" icon={<Table2 size={15} />} label="Tabla de registros" active={isActive('/tabla')} />

          <div className="pt-4 pb-1 px-3">
            <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Areas</p>
          </div>

          {areas.map(area => (
            <Link
              key={area.id}
              to={`/area/${area.id}`}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all group"
              style={isAreaActive(area.id)
                ? { background: area.color_hex + '22', color: area.color_hex, fontWeight: 500 }
                : { color: 'var(--text-secondary)' }
              }
              onMouseEnter={e => { if (!isAreaActive(area.id)) e.currentTarget.style.background = 'var(--bg-tertiary)' }}
              onMouseLeave={e => { if (!isAreaActive(area.id)) e.currentTarget.style.background = '' }}
            >
              <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: area.color_hex }} />
              <span className="truncate flex-1">{area.nombre}</span>
              <ChevronRight size={12} style={{ color: 'var(--text-muted)' }} />
            </Link>
          ))}
        </nav>

        {/* Footer sidebar */}
        <div className="px-4 py-3 flex-shrink-0" style={{ borderTop: '1px solid var(--border)' }}>
          <img src="/logo-ud.png" alt="Universidad Distrital" className="w-full object-contain"
            style={{ maxHeight: 44, opacity: 0.6}} />
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">

        {/* Topbar */}
        <header className="flex-shrink-0 flex items-center gap-3 px-5 py-3"
          style={{ background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
          <button onClick={() => setSidebarOpen(v => !v)}
            className="p-1.5 rounded-lg transition-colors"
            style={{ color: 'var(--text-muted)' }}
            onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-tertiary)'}
            onMouseLeave={e => e.currentTarget.style.background = ''}
          >
            {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
          </button>

          <Breadcrumb areas={areas} location={location} />

          <div className="ml-auto flex items-center gap-2">
            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
              style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}
              title={theme === 'light' ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
            >
              {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
              {theme === 'light' ? 'Oscuro' : 'Claro'}
            </button>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-6" style={{ background: 'var(--bg-primary)' }}>
          {children}
        </main>

        {/* ── Footer ── */}
        <footer className="flex-shrink-0 px-6 py-3 flex items-center justify-between"
          style={{ background: 'var(--bg-secondary)', borderTop: '1px solid var(--border)' }}>
          <div className="flex items-center gap-2">
            <TrendingUp size={13} style={{ color: 'var(--accent)' }} />
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Desarrollado por el <span className="font-semibold" style={{ color: 'var(--text-secondary)' }}>Area de Innovacion y Desarrollo Tecnologico</span> · Oficina de Extension IDEXUD
            </p>
          </div>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Universidad Distrital Francisco Jose de Caldas · {new Date().getFullYear()}
          </p>
        </footer>
      </div>
    </div>
  )
}

function NavItem({ to, icon, label, active }) {
  return (
    <Link to={to}
      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all"
      style={active
        ? { background: 'var(--accent-light)', color: 'var(--accent)', fontWeight: 500 }
        : { color: 'var(--text-secondary)' }
      }
      onMouseEnter={e => { if (!active) e.currentTarget.style.background = 'var(--bg-tertiary)' }}
      onMouseLeave={e => { if (!active) e.currentTarget.style.background = '' }}
    >
      {icon}
      {label}
    </Link>
  )
}

function Breadcrumb({ areas, location }) {
  const parts = []
  if (location.pathname === '/') {
    parts.push({ label: 'Resumen general' })
  } else if (location.pathname === '/tabla') {
    parts.push({ label: 'Tabla de registros' })
  } else if (location.pathname.startsWith('/area/')) {
    const id = parseInt(location.pathname.split('/')[2])
    const area = areas.find(a => a.id === id)
    parts.push({ label: 'Areas', href: '/' })
    if (area) parts.push({ label: area.nombre, color: area.color_hex })
  } else if (location.pathname.startsWith('/indicador/')) {
    parts.push({ label: 'Indicadores' })
  }
  return (
    <nav className="flex items-center gap-1.5 text-sm">
      {parts.map((p, i) => (
        <React.Fragment key={i}>
          {i > 0 && <ChevronRight size={13} style={{ color: 'var(--text-muted)' }} />}
          {p.href
            ? <Link to={p.href} className="transition-colors hover:underline" style={{ color: 'var(--text-muted)' }}>{p.label}</Link>
            : <span className="font-semibold" style={p.color ? { color: p.color } : { color: 'var(--text-primary)' }}>{p.label}</span>
          }
        </React.Fragment>
      ))}
    </nav>
  )
}
