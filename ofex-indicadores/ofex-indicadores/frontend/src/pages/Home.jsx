import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAreas, getIndicadoresPorArea } from '../utils/api'
import api from '../utils/api'
import { ChevronRight, AlertCircle, CheckCircle2, Loader2, RefreshCw, Database } from 'lucide-react'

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
      const data = e.response?.data
      setHealth(data || { estado: 'ERROR', mensaje: 'No se pudo contactar el backend', diagnostico: 'Verifica que los contenedores esten corriendo.' })
      return false
    }
  }

  const loadData = async () => {
    setLoading(true)
    setError(null)
    const ok = await checkHealth()
    if (!ok) { setLoading(false); return }
    try {
      const areasData = await getAreas()
      setAreas(areasData)
      const c = {}
      await Promise.all(areasData.map(async a => {
        const inds = await getIndicadoresPorArea(a.id)
        c[a.id] = inds.length
      }))
      setConteos(c)
    } catch (e) {
      setError('Error cargando los datos: ' + (e.message || 'desconocido'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  const total = Object.values(conteos).reduce((s, v) => s + v, 0)

  if (loading) return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <Loader2 size={20} className="animate-spin text-blue-500" />
        <span className="text-gray-500 text-sm">Verificando conexion a la base de datos...</span>
      </div>
      <LoadingSkeleton />
    </div>
  )

  if (health?.estado === 'ERROR') return (
    <div className="max-w-2xl mx-auto mt-10">
      <div className="bg-white rounded-xl border border-red-200 overflow-hidden">
        <div className="bg-red-50 px-6 py-4 flex items-start gap-3 border-b border-red-200">
          <AlertCircle size={22} className="text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-red-800 text-sm">Error de conexion a la base de datos</p>
            <p className="text-red-600 text-sm mt-0.5">{health.mensaje}</p>
          </div>
        </div>
        <div className="px-6 py-4 space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-1">Diagnostico</p>
            <p className="text-sm text-amber-800">{health.diagnostico}</p>
          </div>
          {health.error_tipo && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Tipo de error</p>
              <code className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">{health.error_tipo}</code>
            </div>
          )}
          {health.error_detalle && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Detalle tecnico</p>
              <pre className="text-xs bg-gray-900 text-green-400 rounded-lg p-3 overflow-x-auto whitespace-pre-wrap break-all">{health.error_detalle}</pre>
            </div>
          )}
          <button
            onClick={loadData}
            className="flex items-center gap-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg transition-colors"
          >
            <RefreshCw size={14} />
            Reintentar conexion
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Indicadores estrategicos</h1>
          <p className="text-gray-500 mt-1 text-sm">
            Oficina de Extension — IDEXUD · {areas.length} areas · {total} indicadores
          </p>
        </div>
        {health?.estado === 'OK' && (
          <div className="flex items-center gap-1.5 text-xs text-green-700 bg-green-50 border border-green-200 px-3 py-1.5 rounded-full">
            <CheckCircle2 size={13} />
            BD conectada · {health.latencia_ms}ms
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label="Areas" value={areas.length} color="#185FA5" />
        <StatCard label="Indicadores totales" value={total} color="#0F6E56" />
        <StatCard label="Registros" value={health?.base_de_datos?.registros ?? 0} color="#534AB7" />
        <StatCard label="BD operativa" value={health?.estado === 'OK' ? 'Si' : 'No'} color={health?.estado === 'OK' ? '#0F6E56' : '#993C1D'} />
      </div>

      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-6">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {areas.map(area => (
          <Link
            key={area.id}
            to={`/area/${area.id}`}
            className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-all group"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: area.color_hex }} />
                <h2 className="font-semibold text-gray-800 text-sm leading-tight">{area.nombre}</h2>
              </div>
              <ChevronRight size={16} className="text-gray-300 group-hover:text-gray-500 transition-colors mt-0.5" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold" style={{ color: area.color_hex }}>
                {conteos[area.id] || 0}
              </span>
              <span className="text-xs text-gray-400">indicadores</span>
            </div>
            <div className="mt-3 h-1 rounded-full bg-gray-100 overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{ backgroundColor: area.color_hex, width: `${Math.min(100, ((conteos[area.id] || 0) / 8) * 100)}%` }}
              />
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}

function StatCard({ label, value, color }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      <p className="text-2xl font-bold" style={{ color }}>{value}</p>
    </div>
  )
}

function LoadingSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[...Array(4)].map((_, i) => <div key={i} className="h-20 bg-gray-200 rounded-xl" />)}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[...Array(8)].map((_, i) => <div key={i} className="h-28 bg-gray-200 rounded-xl" />)}
      </div>
    </div>
  )
}
