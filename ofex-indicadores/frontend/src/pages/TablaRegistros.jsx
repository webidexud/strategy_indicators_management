import React, { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { getAreas, getIndicadoresPorArea, getTablаRegistros } from '../utils/api'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import {
  Filter, X, ExternalLink, Download,
  ChevronLeft, ChevronRight, Loader2, FileText
} from 'lucide-react'

const SEM = {
  verde:    { label: 'En meta',       cls: 'sem-verde'    },
  amarillo: { label: 'En riesgo',     cls: 'sem-amarillo' },
  rojo:     { label: 'Fuera de meta', cls: 'sem-rojo'     },
  sin_dato: { label: 'Sin dato',      cls: 'sem-sin_dato' },
}

export default function TablaRegistros() {
  const [areas, setAreas] = useState([])
  const [indicadores, setIndicadores] = useState([])
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [filtros, setFiltros] = useState({
    area_id: '', indicador_id: '', semaforo: '', fecha_desde: '', fecha_hasta: '', page: 1
  })

  useEffect(() => { getAreas().then(setAreas) }, [])

  useEffect(() => {
    if (filtros.area_id) {
      getIndicadoresPorArea(filtros.area_id).then(setIndicadores)
      setFiltros(f => ({ ...f, indicador_id: '', page: 1 }))
    } else {
      setIndicadores([])
      setFiltros(f => ({ ...f, indicador_id: '', page: 1 }))
    }
  }, [filtros.area_id])

  const cargar = useCallback(() => {
    setLoading(true)
    const params = { page: filtros.page, per_page: 20 }
    if (filtros.area_id) params.area_id = filtros.area_id
    if (filtros.indicador_id) params.indicador_id = filtros.indicador_id
    if (filtros.semaforo) params.semaforo = filtros.semaforo
    if (filtros.fecha_desde) params.fecha_desde = filtros.fecha_desde
    if (filtros.fecha_hasta) params.fecha_hasta = filtros.fecha_hasta
    getTablаRegistros(params).then(setData).finally(() => setLoading(false))
  }, [filtros])

  useEffect(() => { cargar() }, [cargar])

  const set = (key, value) => setFiltros(f => ({ ...f, [key]: value, page: 1 }))
  const limpiar = () => setFiltros({ area_id: '', indicador_id: '', semaforo: '', fecha_desde: '', fecha_hasta: '', page: 1 })
  const hayFiltros = filtros.area_id || filtros.indicador_id || filtros.semaforo || filtros.fecha_desde || filtros.fecha_hasta

  const selectCls = "w-full rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 border"
  const selectStyle = { background: 'var(--bg-primary)', color: 'var(--text-primary)', borderColor: 'var(--border)' }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Tabla de registros</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
          {data ? `${data.total} registros encontrados` : 'Cargando...'}
        </p>
      </div>

      {/* Filtros */}
      <div className="card p-4 mb-5">
        <div className="flex items-center gap-2 mb-3">
          <Filter size={13} style={{ color: 'var(--text-muted)' }} />
          <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Filtros</span>
          {hayFiltros && (
            <button onClick={limpiar} className="ml-auto flex items-center gap-1 text-xs transition-colors hover:text-red-500" style={{ color: 'var(--text-muted)' }}>
              <X size={11} />Limpiar
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Area</label>
            <select value={filtros.area_id} onChange={e => set('area_id', e.target.value)} className={selectCls} style={selectStyle}>
              <option value="">Todas</option>
              {areas.map(a => <option key={a.id} value={a.id}>{a.nombre}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Indicador</label>
            <select value={filtros.indicador_id} onChange={e => set('indicador_id', e.target.value)}
              disabled={!filtros.area_id} className={selectCls} style={{ ...selectStyle, opacity: !filtros.area_id ? 0.4 : 1 }}>
              <option value="">Todos</option>
              {indicadores.map(i => <option key={i.id} value={i.id}>{i.nombre}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Estado</label>
            <select value={filtros.semaforo} onChange={e => set('semaforo', e.target.value)} className={selectCls} style={selectStyle}>
              <option value="">Todos</option>
              {Object.entries(SEM).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Desde</label>
            <input type="date" value={filtros.fecha_desde} onChange={e => set('fecha_desde', e.target.value)} className={selectCls} style={selectStyle} />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Hasta</label>
            <input type="date" value={filtros.fecha_hasta} onChange={e => set('fecha_hasta', e.target.value)} className={selectCls} style={selectStyle} />
          </div>
        </div>
      </div>

      {/* Tabla */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20 gap-2" style={{ color: 'var(--text-muted)' }}>
            <Loader2 size={18} className="animate-spin" /><span className="text-sm">Cargando...</span>
          </div>
        ) : !data || data.registros.length === 0 ? (
          <div className="text-center py-20">
            <FileText size={32} className="mx-auto mb-3" style={{ color: 'var(--border-strong)' }} />
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Sin registros con los filtros seleccionados.</p>
          </div>
        ) : (
          <>
            {/* Cabecera */}
            <div className="grid grid-cols-12 gap-2 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide"
              style={{ background: 'var(--bg-tertiary)', borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
              <div className="col-span-2">Fecha</div>
              <div className="col-span-2">Area</div>
              <div className="col-span-3">Indicador</div>
              <div className="col-span-1">Valor</div>
              <div className="col-span-2">Estado</div>
              <div className="col-span-2">Evidencia</div>
            </div>

            {data.registros.map((reg, idx) => {
              const sem = SEM[reg.semaforo] || SEM.sin_dato
              return (
                <div key={reg.id}
                  className="grid grid-cols-12 gap-2 px-4 py-3 text-xs transition-colors"
                  style={{
                    borderBottom: '1px solid var(--border)',
                    background: idx % 2 === 0 ? 'transparent' : 'var(--bg-tertiary)'
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--accent-light)'}
                  onMouseLeave={e => e.currentTarget.style.background = idx % 2 === 0 ? 'transparent' : 'var(--bg-tertiary)'}
                >
                  <div className="col-span-2">
                    <p className="font-medium" style={{ color: 'var(--text-primary)' }}>
                      {format(new Date(reg.fecha_registro), 'd MMM yyyy', { locale: es })}
                    </p>
                    <p style={{ color: 'var(--text-muted)' }}>
                      {format(new Date(reg.fecha_registro), 'HH:mm', { locale: es })}
                    </p>
                  </div>

                  <div className="col-span-2 flex items-start gap-1.5 min-w-0">
                    <span className="w-2 h-2 rounded-full flex-shrink-0 mt-0.5" style={{ backgroundColor: reg.area_color }} />
                    <span className="truncate" style={{ color: 'var(--text-secondary)' }}>{reg.area}</span>
                  </div>

                  <div className="col-span-3 min-w-0">
                    <Link to={`/indicador/${reg.indicador_id}`}
                      className="hover:underline line-clamp-2 leading-snug"
                      style={{ color: 'var(--accent)' }}>
                      {reg.indicador}
                    </Link>
                  </div>

                  <div className="col-span-1">
                    {reg.valor_numerico != null ? (
                      <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                        {reg.valor_numerico.toLocaleString('es-CO')}
                        {reg.tipo_medicion === 'porcentaje' ? '%' : ''}
                      </span>
                    ) : reg.valor_texto ? (
                      <span style={{ color: 'var(--text-secondary)' }}>{reg.valor_texto.slice(0, 30)}...</span>
                    ) : <span style={{ color: 'var(--border-strong)' }}>—</span>}
                  </div>

                  <div className="col-span-2">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${sem.cls}`}>
                      {sem.label}
                    </span>
                  </div>

                  <div className="col-span-2 flex flex-col gap-1 min-w-0">
                    {reg.url_evidencia && (
                      <a href={reg.url_evidencia} target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:underline truncate"
                        style={{ color: 'var(--accent)' }}>
                        <ExternalLink size={10} className="flex-shrink-0" />
                        <span className="truncate">{reg.url_evidencia.replace(/^https?:\/\//, '').slice(0, 30)}</span>
                      </a>
                    )}
                    {reg.archivo_nombre && (
                      <a href={`/uploads/${reg.archivo_path}`} target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:underline truncate"
                        style={{ color: 'var(--text-secondary)' }}>
                        <Download size={10} className="flex-shrink-0" />
                        <span className="truncate">{reg.archivo_nombre}</span>
                      </a>
                    )}
                    {!reg.url_evidencia && !reg.archivo_nombre && <span style={{ color: 'var(--border-strong)' }}>—</span>}
                  </div>
                </div>
              )
            })}

            {/* Paginacion */}
            <div className="flex items-center justify-between px-4 py-3"
              style={{ background: 'var(--bg-tertiary)', borderTop: '1px solid var(--border)' }}>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {((filtros.page - 1) * 20) + 1}–{Math.min(filtros.page * 20, data.total)} de {data.total} registros
              </p>
              <div className="flex items-center gap-1">
                <PagBtn onClick={() => setFiltros(f => ({ ...f, page: f.page - 1 }))} disabled={filtros.page === 1}>
                  <ChevronLeft size={13} />
                </PagBtn>
                {[...Array(Math.min(data.pages, 7))].map((_, i) => (
                  <PagBtn key={i + 1} active={filtros.page === i + 1}
                    onClick={() => setFiltros(f => ({ ...f, page: i + 1 }))}>
                    {i + 1}
                  </PagBtn>
                ))}
                {data.pages > 7 && <span className="text-xs px-1" style={{ color: 'var(--text-muted)' }}>...</span>}
                <PagBtn onClick={() => setFiltros(f => ({ ...f, page: f.page + 1 }))} disabled={filtros.page >= data.pages}>
                  <ChevronRight size={13} />
                </PagBtn>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function PagBtn({ children, onClick, disabled, active }) {
  return (
    <button onClick={onClick} disabled={disabled}
      className="min-w-[28px] h-7 px-1.5 rounded-lg text-xs font-medium transition-all disabled:opacity-40 disabled:cursor-not-allowed"
      style={active
        ? { background: 'var(--accent)', color: '#fff' }
        : { background: 'var(--bg-secondary)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }
      }>
      {children}
    </button>
  )
}
