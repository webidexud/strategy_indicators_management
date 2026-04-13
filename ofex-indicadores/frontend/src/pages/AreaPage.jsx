import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getAreas, getIndicadoresConConteo } from '../utils/api'
import { ChevronRight, Clock, FileText } from 'lucide-react'

const TIPO_CONFIG = {
  porcentaje: { label: '%',     bg: '#e0f2fe', color: '#0369a1' },
  numero:     { label: 'N°',   bg: '#ede9fe', color: '#6d28d9' },
  texto:      { label: 'Txt',  bg: '#fef3c7', color: '#92400e' },
}

export default function AreaPage() {
  const { areaId } = useParams()
  const [area, setArea] = useState(null)
  const [indicadores, setIndicadores] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([getAreas(), getIndicadoresConConteo(areaId)]).then(([areas, inds]) => {
      setArea(areas.find(a => a.id === parseInt(areaId)))
      setIndicadores(inds)
      setLoading(false)
    })
  }, [areaId])

  if (loading) return (
    <div className="max-w-4xl mx-auto space-y-3">
      {[...Array(5)].map((_, i) => <div key={i} className="h-24 rounded-xl animate-pulse" style={{ background: 'var(--bg-tertiary)' }} />)}
    </div>
  )
  if (!area) return <p style={{ color: 'var(--text-muted)' }}>Area no encontrada.</p>

  const totalRegistros = indicadores.reduce((s, i) => s + i.total_registros, 0)

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-7 flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: area.color_hex + '20' }}>
          <span className="w-5 h-5 rounded-full" style={{ backgroundColor: area.color_hex }} />
        </div>
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>{area.nombre}</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {indicadores.length} indicadores &nbsp;·&nbsp; {totalRegistros} registros
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {indicadores.map((ind, idx) => {
          const tipo = TIPO_CONFIG[ind.tipo_medicion] || TIPO_CONFIG.texto
          return (
            <Link key={ind.id} to={`/indicador/${ind.id}`}
              className="card p-4 flex items-center gap-4 group hover:scale-[1.005] transition-all"
              style={{ textDecoration: 'none' }}
            >
              {/* Numero */}
              <span className="w-9 h-9 rounded-lg flex items-center justify-center text-sm font-bold flex-shrink-0"
                style={{ backgroundColor: area.color_hex + '18', color: area.color_hex }}>
                {idx + 1}
              </span>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm leading-snug" style={{ color: 'var(--text-primary)' }}>{ind.nombre}</p>
                <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>{ind.descripcion}</p>
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: tipo.bg, color: tipo.color }}>{tipo.label}</span>
                  <span className="flex items-center gap-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                    <Clock size={10} />{ind.frecuencia}
                  </span>
                </div>
              </div>

              {/* Contador */}
              <div className="flex flex-col items-end flex-shrink-0 gap-0.5">
                <span className="text-2xl font-bold leading-none"
                  style={{ color: ind.total_registros > 0 ? area.color_hex : 'var(--border-strong)' }}>
                  {ind.total_registros}
                </span>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {ind.total_registros === 1 ? 'registro' : 'registros'}
                </span>
              </div>

              <ChevronRight size={15} style={{ color: 'var(--text-muted)' }} />
            </Link>
          )
        })}
      </div>
    </div>
  )
}
