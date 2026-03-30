import React, { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { getAreas, getIndicadoresPorArea, getTablаRegistros } from '../utils/api'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import {
  Filter, X, ExternalLink, Download, ChevronLeft, ChevronRight,
  CheckCircle2, AlertCircle, XCircle, Circle, Loader2, FileText
} from 'lucide-react'

const SEMAFORO_CONFIG = {
  verde:    { label: 'En meta',       dot: 'bg-green-500',  text: 'text-green-700',  bg: 'bg-green-50'  },
  amarillo: { label: 'En riesgo',     dot: 'bg-yellow-500', text: 'text-yellow-700', bg: 'bg-yellow-50' },
  rojo:     { label: 'Fuera de meta', dot: 'bg-red-500',    text: 'text-red-700',    bg: 'bg-red-50'    },
  sin_dato: { label: 'Sin dato',      dot: 'bg-gray-400',   text: 'text-gray-500',   bg: 'bg-gray-50'   },
}

export default function TablaRegistros() {
  const [areas, setAreas] = useState([])
  const [indicadores, setIndicadores] = useState([])
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const [filtros, setFiltros] = useState({
    area_id: '', indicador_id: '', semaforo: '', fecha_desde: '', fecha_hasta: '', page: 1
  })

  // Cargar areas al inicio
  useEffect(() => { getAreas().then(setAreas) }, [])

  // Cargar indicadores cuando cambia el area
  useEffect(() => {
    if (filtros.area_id) {
      getIndicadoresPorArea(filtros.area_id).then(setIndicadores)
      setFiltros(f => ({ ...f, indicador_id: '', page: 1 }))
    } else {
      setIndicadores([])
      setFiltros(f => ({ ...f, indicador_id: '', page: 1 }))
    }
  }, [filtros.area_id])

  // Cargar registros cuando cambian filtros
  const cargar = useCallback(() => {
    setLoading(true)
    const params = {}
    if (filtros.area_id) params.area_id = filtros.area_id
    if (filtros.indicador_id) params.indicador_id = filtros.indicador_id
    if (filtros.semaforo) params.semaforo = filtros.semaforo
    if (filtros.fecha_desde) params.fecha_desde = filtros.fecha_desde
    if (filtros.fecha_hasta) params.fecha_hasta = filtros.fecha_hasta
    params.page = filtros.page
    params.per_page = 20
    getTablаRegistros(params)
      .then(setData)
      .finally(() => setLoading(false))
  }, [filtros])

  useEffect(() => { cargar() }, [cargar])

  const setFiltro = (key, value) => setFiltros(f => ({ ...f, [key]: value, page: 1 }))
  const limpiar = () => setFiltros({ area_id: '', indicador_id: '', semaforo: '', fecha_desde: '', fecha_hasta: '', page: 1 })
  const hayFiltros = filtros.area_id || filtros.indicador_id || filtros.semaforo || filtros.fecha_desde || filtros.fecha_hasta

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Tabla de registros</h1>
        <p className="text-gray-500 mt-1 text-sm">
          {data ? `${data.total} registros encontrados` : 'Cargando...'}
        </p>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-5">
        <div className="flex items-center gap-2 mb-3">
          <Filter size={14} className="text-gray-400" />
          <span className="text-sm font-medium text-gray-700">Filtros</span>
          {hayFiltros && (
            <button onClick={limpiar} className="ml-auto flex items-center gap-1 text-xs text-gray-400 hover:text-red-500 transition-colors">
              <X size={12} />Limpiar filtros
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {/* Area */}
          <div>
            <label className="block text-xs text-gray-500 mb-1">Area</label>
            <select
              value={filtros.area_id}
              onChange={e => setFiltro('area_id', e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-200"
            >
              <option value="">Todas las areas</option>
              {areas.map(a => <option key={a.id} value={a.id}>{a.nombre}</option>)}
            </select>
          </div>

          {/* Indicador */}
          <div>
            <label className="block text-xs text-gray-500 mb-1">Indicador</label>
            <select
              value={filtros.indicador_id}
              onChange={e => setFiltro('indicador_id', e.target.value)}
              disabled={!filtros.area_id}
              className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:opacity-40"
            >
              <option value="">Todos</option>
              {indicadores.map(i => <option key={i.id} value={i.id}>{i.nombre}</option>)}
            </select>
          </div>

          {/* Semaforo */}
          <div>
            <label className="block text-xs text-gray-500 mb-1">Estado</label>
            <select
              value={filtros.semaforo}
              onChange={e => setFiltro('semaforo', e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-200"
            >
              <option value="">Todos los estados</option>
              {Object.entries(SEMAFORO_CONFIG).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>

          {/* Fecha desde */}
          <div>
            <label className="block text-xs text-gray-500 mb-1">Desde</label>
            <input type="date" value={filtros.fecha_desde}
              onChange={e => setFiltro('fecha_desde', e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-200" />
          </div>

          {/* Fecha hasta */}
          <div>
            <label className="block text-xs text-gray-500 mb-1">Hasta</label>
            <input type="date" value={filtros.fecha_hasta}
              onChange={e => setFiltro('fecha_hasta', e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-200" />
          </div>
        </div>
      </div>

      {/* Tabla */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20 gap-2 text-gray-400">
            <Loader2 size={18} className="animate-spin" />
            <span className="text-sm">Cargando registros...</span>
          </div>
        ) : !data || data.registros.length === 0 ? (
          <div className="text-center py-20">
            <FileText size={32} className="text-gray-300 mx-auto mb-3" />
            <p className="text-gray-400 text-sm">No hay registros con los filtros seleccionados.</p>
          </div>
        ) : (
          <>
            {/* Header tabla */}
            <div className="grid grid-cols-12 gap-2 px-4 py-2.5 bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wide">
              <div className="col-span-2">Fecha</div>
              <div className="col-span-2">Area</div>
              <div className="col-span-3">Indicador</div>
              <div className="col-span-1">Valor</div>
              <div className="col-span-1">Estado</div>
              <div className="col-span-3">Evidencia</div>
            </div>

            {/* Filas */}
            {data.registros.map((reg, idx) => {
              const sem = SEMAFORO_CONFIG[reg.semaforo] || SEMAFORO_CONFIG.sin_dato
              const fecha = format(new Date(reg.fecha_registro), "d MMM yyyy", { locale: es })
              const hora  = format(new Date(reg.fecha_registro), "HH:mm", { locale: es })
              return (
                <div key={reg.id}
                  className={`grid grid-cols-12 gap-2 px-4 py-3 border-b border-gray-100 text-xs hover:bg-gray-50 transition-colors ${idx % 2 === 0 ? '' : 'bg-gray-50/40'}`}
                >
                  {/* Fecha */}
                  <div className="col-span-2">
                    <p className="font-medium text-gray-700">{fecha}</p>
                    <p className="text-gray-400">{hora}</p>
                  </div>

                  {/* Area */}
                  <div className="col-span-2 flex items-start gap-1.5 min-w-0">
                    <span className="w-2 h-2 rounded-full flex-shrink-0 mt-0.5" style={{ backgroundColor: reg.area_color }} />
                    <span className="text-gray-600 truncate">{reg.area}</span>
                  </div>

                  {/* Indicador */}
                  <div className="col-span-3 min-w-0">
                    <Link to={`/indicador/${reg.indicador_id}`}
                      className="text-blue-600 hover:text-blue-800 hover:underline line-clamp-2 leading-snug">
                      {reg.indicador}
                    </Link>
                  </div>

                  {/* Valor */}
                  <div className="col-span-1">
                    {reg.valor_numerico !== null && reg.valor_numerico !== undefined ? (
                      <span className="font-bold text-gray-800">
                        {reg.valor_numerico.toLocaleString('es-CO')}
                        {reg.tipo_medicion === 'porcentaje' ? '%' : ''}
                      </span>
                    ) : reg.valor_texto ? (
                      <span className="text-gray-500 line-clamp-2">{reg.valor_texto.slice(0, 40)}{reg.valor_texto.length > 40 ? '...' : ''}</span>
                    ) : (
                      <span className="text-gray-300">—</span>
                    )}
                  </div>

                  {/* Estado semaforo */}
                  <div className="col-span-1">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${sem.bg} ${sem.text}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${sem.dot}`} />
                      {sem.label}
                    </span>
                  </div>

                  {/* Evidencia */}
                  <div className="col-span-3 flex flex-col gap-1">
                    {reg.url_evidencia && (
                      <a href={reg.url_evidencia} target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 hover:underline truncate">
                        <ExternalLink size={11} className="flex-shrink-0" />
                        <span className="truncate">{reg.url_evidencia.replace(/^https?:\/\//, '').slice(0, 40)}</span>
                      </a>
                    )}
                    {reg.archivo_nombre && (
                      <a href={`/uploads/${reg.archivo_path}`} target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-gray-500 hover:text-blue-600 hover:underline truncate">
                        <Download size={11} className="flex-shrink-0" />
                        <span className="truncate">{reg.archivo_nombre}</span>
                      </a>
                    )}
                    {!reg.url_evidencia && !reg.archivo_nombre && (
                      <span className="text-gray-300">—</span>
                    )}
                  </div>
                </div>
              )
            })}

            {/* Paginacion */}
            <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-t border-gray-200">
              <p className="text-xs text-gray-500">
                Mostrando {((filtros.page - 1) * 20) + 1}–{Math.min(filtros.page * 20, data.total)} de {data.total} registros
              </p>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setFiltros(f => ({ ...f, page: f.page - 1 }))}
                  disabled={filtros.page === 1}
                  className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft size={14} />
                </button>
                {[...Array(Math.min(data.pages, 7))].map((_, i) => {
                  const p = i + 1
                  return (
                    <button key={p} onClick={() => setFiltros(f => ({ ...f, page: p }))}
                      className={`w-7 h-7 rounded-lg text-xs font-medium transition-colors ${filtros.page === p ? 'bg-blue-600 text-white' : 'border border-gray-200 hover:bg-gray-100 text-gray-600'}`}>
                      {p}
                    </button>
                  )
                })}
                {data.pages > 7 && <span className="text-gray-400 text-xs px-1">...</span>}
                <button
                  onClick={() => setFiltros(f => ({ ...f, page: f.page + 1 }))}
                  disabled={filtros.page >= data.pages}
                  className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
