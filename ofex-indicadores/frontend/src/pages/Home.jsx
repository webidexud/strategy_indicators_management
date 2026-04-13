import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAreas, getIndicadoresPorArea } from '../utils/api'
import api from '../utils/api'
import { AlertCircle, CheckCircle2, Loader2, RefreshCw, ChevronRight, Zap } from 'lucide-react'

export default function Home() {
  const [areas, setAreas] = useState([])
  const [conteos, setConteos] = useState({})
  const [loading, setLoading] = useState(true)
  const [health, setHealth] = useState(null)
  const [error, setError] = useState(null)

  const checkHealth = async () => {
    try {
      const res = await api.get('/health')
      setHealth(res.data)
      return res.data.estado === 'OK'
    } catch (e) {
      setHealth(e.response?.data || { estado: 'ERROR', mensaje: 'No se pudo contactar el backend', diagnostico: 'Verifica que los contenedores esten corriendo.' })
      return false
    }
  }

  const loadData = async () => {
    setLoading(true); setError(null)
    const ok = await checkHealth()
    if (!ok) { setLoading(false); return }
    try {
      const areasData = await getAreas()
      setAreas(areasData)
      const c = {}
      await Promise.all(areasData.map(async a => { const inds = await getIndicadoresPorArea(a.id); c[a.id] = inds.length }))
      setConteos(c)
    } catch (e) { setError('Error cargando datos: ' + e.message) }
    finally { setLoading(false) }
  }

  useEffect(() => { loadData() }, [])
  const total = Object.values(conteos).reduce((s, v) => s + v, 0)

  if (loading) return (
    <div className="max-w-5xl mx-auto pt-4">
      <div className="flex items-center gap-2 mb-8" style={{ color: 'var(--text-muted)' }}>
        <Loader2 size={16} className="animate-spin" />
        <span className="text-sm">Verificando conexion...</span>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[...Array(4)].map((_, i) => <div key={i} className="h-24 rounded-xl animate-pulse" style={{ background: 'var(--bg-tertiary)' }} />)}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[...Array(8)].map((_, i) => <div key={i} className="h-32 rounded-xl animate-pulse" style={{ background: 'var(--bg-tertiary)' }} />)}
      </div>
    </div>
  )

  if (health?.estado === 'ERROR') return (
    <div className="max-w-xl mx-auto mt-10">
      <div className="card p-6">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
            <AlertCircle size={20} className="text-red-500" />
          </div>
          <div>
            <p className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>Error de conexion</p>
            <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>{health.mensaje}</p>
          </div>
        </div>
        <div className="rounded-lg p-3 mb-4 text-sm" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}>
          {health.diagnostico}
        </div>
        {health.error_detalle && (
          <pre className="text-xs rounded-lg p-3 mb-4 overflow-x-auto" style={{ background: '#0d1117', color: '#7ee787' }}>{health.error_detalle}</pre>
        )}
        <button onClick={loadData} className="flex items-center gap-2 text-sm font-medium text-white px-4 py-2 rounded-lg transition-opacity hover:opacity-90" style={{ background: 'var(--accent)' }}>
          <RefreshCw size={14} />Reintentar
        </button>
      </div>
    </div>
  )

  return (
    <div className="max-w-5xl mx-auto">
      {/* Page header */}
      <div className="mb-7 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Indicadores estrategicos</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            Oficina de Extension — IDEXUD &nbsp;·&nbsp; {areas.length} areas &nbsp;·&nbsp; {total} indicadores
          </p>
        </div>
        {health?.estado === 'OK' && (
          <div className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full font-medium flex-shrink-0"
            style={{ background: '#dcfce7', color: '#166534', border: '1px solid #bbf7d0' }}>
            <CheckCircle2 size={12} />BD conectada · {health.latencia_ms}ms
          </div>
        )}
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Areas', value: areas.length, color: '#185FA5' },
          { label: 'Indicadores', value: total, color: '#0F6E56' },
          { label: 'Registros', value: health?.base_de_datos?.registros ?? 0, color: '#534AB7' },
          { label: 'Estado BD', value: health?.estado === 'OK' ? 'Activa' : 'Error', color: health?.estado === 'OK' ? '#0F6E56' : '#DC2626' },
        ].map((s, i) => (
          <div key={i} className="card p-4">
            <p className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>{s.label}</p>
            <p className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
          </div>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg px-4 py-3 mb-6 text-sm sem-rojo">
          <AlertCircle size={14} />{error}
        </div>
      )}

      {/* Areas grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {areas.map(area => {
          const count = conteos[area.id] || 0
          return (
            <Link key={area.id} to={`/area/${area.id}`}
              className="card p-5 flex flex-col gap-4 group transition-all hover:scale-[1.01]"
              style={{ textDecoration: 'none' }}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: area.color_hex }} />
                  <h2 className="font-semibold text-sm leading-snug" style={{ color: 'var(--text-primary)' }}>{area.nombre}</h2>
                </div>
                <ChevronRight size={15} style={{ color: 'var(--text-muted)' }} />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-5xl font-bold leading-none" style={{ color: area.color_hex }}>{count}</span>
                <span className="text-sm" style={{ color: 'var(--text-muted)' }}>indicadores</span>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
