import React, { useEffect, useState, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getIndicador, crearRegistro, eliminarRegistro } from '../utils/api'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import {
  ArrowLeft, Target, Clock, Plus, Paperclip, Trash2,
  Download, ChevronDown, ChevronUp, Circle, CheckCircle2,
  AlertCircle, XCircle, Info, Link2, ExternalLink, TrendingUp
} from 'lucide-react'

const SEMAFORO_CONFIG = {
  verde:    { label: 'En meta',       bg: 'bg-green-100',  text: 'text-green-800',  border: 'border-green-300',  dot: 'bg-green-500' },
  amarillo: { label: 'En riesgo',     bg: 'bg-yellow-100', text: 'text-yellow-800', border: 'border-yellow-300', dot: 'bg-yellow-500' },
  rojo:     { label: 'Fuera de meta', bg: 'bg-red-100',    text: 'text-red-800',    border: 'border-red-300',    dot: 'bg-red-500' },
  sin_dato: { label: 'Sin dato',      bg: 'bg-gray-100',   text: 'text-gray-500',   border: 'border-gray-300',   dot: 'bg-gray-400' },
}

export default function IndicadorPage() {
  const { indicadorId } = useParams()
  const [indicador, setIndicador] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [showDesc, setShowDesc] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const reload = () =>
    getIndicador(indicadorId).then(d => { setIndicador(d); setLoading(false) })

  useEffect(() => { reload() }, [indicadorId])

  const handleDelete = async (regId) => {
    if (!confirm('¿Eliminar este registro?')) return
    setDeletingId(regId)
    try { await eliminarRegistro(regId); await reload() }
    finally { setDeletingId(null) }
  }

  if (loading) return <LoadingSkeleton />
  if (!indicador) return <p className="text-gray-500">Indicador no encontrado.</p>

  const areaColor = indicador.area?.color_hex || '#185FA5'
  const registros = indicador.registros || []
  const ultimoRegistro = registros[0] || null

  // Graficas solo si hay >= 2 registros numericos
  const registrosNumericos = registros
    .filter(r => r.valor_numerico !== null && r.valor_numerico !== undefined)
    .slice(0, 10).reverse()
  const tieneGrafica = indicador.tipo_medicion !== 'texto' && registrosNumericos.length >= 2

  return (
    <div className="max-w-3xl mx-auto">
      <Link to={`/area/${indicador.area_id}`} className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-700 mb-5 transition-colors">
        <ArrowLeft size={14} />{indicador.area?.nombre}
      </Link>

      {/* Ficha */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden mb-4">
        <div className="h-1.5" style={{ backgroundColor: areaColor }} />
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <h1 className="text-lg font-bold text-gray-900 leading-snug flex-1">{indicador.nombre}</h1>
            {ultimoRegistro && <SemaforoTag semaforo={ultimoRegistro.semaforo} />}
          </div>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex items-start gap-2 bg-gray-50 rounded-lg p-3">
              <Target size={14} className="text-gray-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-gray-400 font-medium mb-0.5">Meta</p>
                <p className="text-xs text-gray-700 leading-snug">{indicador.meta}</p>
              </div>
            </div>
            <div className="flex items-start gap-2 bg-gray-50 rounded-lg p-3">
              <Clock size={14} className="text-gray-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-gray-400 font-medium mb-0.5">Frecuencia</p>
                <p className="text-xs text-gray-700">{indicador.frecuencia}</p>
              </div>
            </div>
          </div>
          <button onClick={() => setShowDesc(v => !v)} className="mt-3 flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-600 transition-colors">
            <Info size={12} />
            {showDesc ? 'Ocultar descripcion' : 'Ver descripcion completa'}
            {showDesc ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
          {showDesc && (
            <p className="mt-2 text-sm text-gray-600 leading-relaxed bg-blue-50 rounded-lg p-3 border border-blue-100">{indicador.descripcion}</p>
          )}
        </div>
      </div>

      {/* Grafica condicional */}
      {tieneGrafica && (
        <div className="bg-white rounded-xl border border-gray-200 p-5 mb-4">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp size={16} style={{ color: areaColor }} />
            <h3 className="font-semibold text-gray-800 text-sm">Evolucion del indicador</h3>
            <span className="text-xs text-gray-400 ml-auto">{registrosNumericos.length} registros</span>
          </div>
          <MiniChart registros={registrosNumericos} color={areaColor} tipo={indicador.tipo_medicion} />
          <SemaforoBar registros={registros.slice(0, 10).reverse()} />
        </div>
      )}

      {/* Trazabilidad */}
      <div className="flex items-center justify-between mb-3">
        <div>
          <h2 className="font-semibold text-gray-800 text-sm">Trazabilidad</h2>
          <p className="text-xs text-gray-400">{registros.length} {registros.length === 1 ? 'registro' : 'registros'}</p>
        </div>
        <button
          onClick={() => setShowForm(v => !v)}
          className="inline-flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-lg text-white transition-colors"
          style={{ backgroundColor: areaColor }}
        >
          <Plus size={15} />Nuevo registro
        </button>
      </div>

      {showForm && (
        <RegistroForm
          indicador={indicador}
          areaColor={areaColor}
          onSuccess={async () => { setShowForm(false); await reload() }}
          onCancel={() => setShowForm(false)}
          submitting={submitting}
          setSubmitting={setSubmitting}
        />
      )}

      {registros.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-gray-300 p-10 text-center">
          <p className="text-gray-400 text-sm">Sin registros aun.</p>
          <p className="text-xs text-gray-300 mt-1">Agrega el primer registro con el boton de arriba.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {registros.map((reg, idx) => (
            <RegistroCard key={reg.id} reg={reg} idx={idx} tipo={indicador.tipo_medicion}
              areaColor={areaColor} onDelete={() => handleDelete(reg.id)} deleting={deletingId === reg.id} />
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Grafica SVG ──────────────────────────────────────────────────────────────
function MiniChart({ registros, color, tipo }) {
  const valores = registros.map(r => parseFloat(r.valor_numerico))
  const min = Math.min(...valores)
  const max = Math.max(...valores)
  const rango = max - min || 1
  const W = 500, H = 80, pad = 14

  const points = valores.map((v, i) => {
    const x = pad + (i / (valores.length - 1)) * (W - pad * 2)
    const y = H - pad - ((v - min) / rango) * (H - pad * 2)
    return `${x},${y}`
  }).join(' ')

  const areaPoints = `${pad},${H - pad} ${points} ${W - pad},${H - pad}`

  return (
    <div className="mb-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: 80 }}>
        <defs>
          <linearGradient id="cg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.2" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <polygon points={areaPoints} fill="url(#cg)" />
        <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {valores.map((v, i) => {
          const x = pad + (i / (valores.length - 1)) * (W - pad * 2)
          const y = H - pad - ((v - min) / rango) * (H - pad * 2)
          return (
            <g key={i}>
              <circle cx={x} cy={y} r="3.5" fill="white" stroke={color} strokeWidth="2" />
              <text x={x} y={y - 8} textAnchor="middle" fontSize="9" fill="#888" fontFamily="sans-serif">
                {v % 1 === 0 ? v : v.toFixed(1)}{tipo === 'porcentaje' ? '%' : ''}
              </text>
            </g>
          )
        })}
      </svg>
      <div className="flex justify-between text-xs text-gray-400 mt-1 px-1">
        {registros.map((r, i) => (
          <span key={i} className="text-center" style={{ width: `${100 / registros.length}%` }}>
            {format(new Date(r.fecha_registro), 'd MMM', { locale: es })}
          </span>
        ))}
      </div>
    </div>
  )
}

function SemaforoBar({ registros }) {
  const colors = { verde: '#22c55e', amarillo: '#eab308', rojo: '#ef4444', sin_dato: '#d1d5db' }
  return (
    <div>
      <p className="text-xs text-gray-400 mb-1.5">Historial de estado</p>
      <div className="flex gap-1">
        {registros.map((r, i) => (
          <div key={i} title={SEMAFORO_CONFIG[r.semaforo]?.label}
            className="flex-1 h-3 rounded-sm" style={{ backgroundColor: colors[r.semaforo] }} />
        ))}
      </div>
      <div className="flex gap-3 mt-2 flex-wrap">
        {Object.entries(colors).map(([k, c]) => (
          <span key={k} className="flex items-center gap-1 text-xs text-gray-500">
            <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ backgroundColor: c }} />
            {SEMAFORO_CONFIG[k]?.label}
          </span>
        ))}
      </div>
    </div>
  )
}

function SemaforoTag({ semaforo }) {
  const cfg = SEMAFORO_CONFIG[semaforo] || SEMAFORO_CONFIG.sin_dato
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border ${cfg.bg} ${cfg.text} ${cfg.border} flex-shrink-0`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  )
}

// ─── Formulario ───────────────────────────────────────────────────────────────
function RegistroForm({ indicador, areaColor, onSuccess, onCancel, submitting, setSubmitting }) {
  const [semaforo, setSemaforo] = useState('')
  const [valorNum, setValorNum] = useState('')
  const [valorTxt, setValorTxt] = useState('')
  const [comentario, setComentario] = useState('')
  const [archivo, setArchivo] = useState(null)
  const [urlEvidencia, setUrlEvidencia] = useState('')
  const [errors, setErrors] = useState({})
  const fileRef = useRef()

  const validate = () => {
    const e = {}
    if (indicador.tipo_medicion === 'texto' && !valorTxt.trim()) e.valor = 'Este campo es obligatorio'
    if (indicador.tipo_medicion !== 'texto' && !valorNum) e.valor = 'Este campo es obligatorio'
    if (!semaforo) e.semaforo = 'Selecciona un estado'
    if (!urlEvidencia.trim()) e.url = 'El enlace de evidencia es obligatorio'
    else if (!/^https?:\/\/.+/.test(urlEvidencia.trim())) e.url = 'Ingresa una URL valida (debe comenzar con http:// o https://)'
    if (!archivo) e.archivo = 'Adjunta un archivo soporte'
    return e
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length > 0) { setErrors(errs); return }
    setSubmitting(true)
    try {
      const fd = new FormData()
      fd.append('semaforo', semaforo)
      fd.append('comentario', comentario)
      fd.append('url_evidencia', urlEvidencia.trim())
      if (indicador.tipo_medicion === 'texto') fd.append('valor_texto', valorTxt)
      else fd.append('valor_numerico', valorNum)
      fd.append('archivo', archivo)
      await crearRegistro(indicador.id, fd)
      onSuccess()
    } catch (err) {
      alert('Error al guardar el registro.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border-2 p-5 mb-4" style={{ borderColor: areaColor + '40' }}>
      <h3 className="font-semibold text-gray-800 text-sm mb-4">Nuevo registro de avance</h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        {/* Valor */}
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            {indicador.tipo_medicion === 'porcentaje' && 'Valor (%)'}{indicador.tipo_medicion === 'numero' && 'Valor numerico'}{indicador.tipo_medicion === 'texto' && 'Descripcion del avance'}
            <span className="text-red-500 ml-0.5">*</span>
          </label>
          {indicador.tipo_medicion === 'texto' ? (
            <textarea value={valorTxt} onChange={e => { setValorTxt(e.target.value); setErrors(v => ({ ...v, valor: '' })) }} rows={3}
              placeholder="Describe el estado actual..."
              className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-200 resize-none ${errors.valor ? 'border-red-400' : 'border-gray-200'}`} />
          ) : (
            <input type="number" step="0.01" value={valorNum} onChange={e => { setValorNum(e.target.value); setErrors(v => ({ ...v, valor: '' })) }}
              placeholder={indicador.tipo_medicion === 'porcentaje' ? 'ej. 85.5' : 'ej. 12'}
              className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-200 ${errors.valor ? 'border-red-400' : 'border-gray-200'}`} />
          )}
          {errors.valor && <p className="text-xs text-red-500 mt-1">{errors.valor}</p>}
        </div>

        {/* Semaforo */}
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Estado del indicador <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(SEMAFORO_CONFIG).map(([key, cfg]) => (
              <button key={key} type="button" onClick={() => { setSemaforo(key); setErrors(v => ({ ...v, semaforo: '' })) }}
                className={`flex items-center gap-1.5 text-xs px-2.5 py-2 rounded-lg border transition-all ${semaforo === key ? `${cfg.bg} ${cfg.text} ${cfg.border} font-medium` : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
                <span className={`w-2 h-2 rounded-full ${semaforo === key ? cfg.dot : 'bg-gray-300'}`} />
                {cfg.label}
              </button>
            ))}
          </div>
          {errors.semaforo && <p className="text-xs text-red-500 mt-1">{errors.semaforo}</p>}
        </div>
      </div>

      {/* Comentario — opcional */}
      <div className="mb-4">
        <label className="block text-xs font-medium text-gray-600 mb-1">
          Comentario / observaciones <span className="text-xs text-gray-400 font-normal">(opcional)</span>
        </label>
        <textarea value={comentario} onChange={e => setComentario(e.target.value)} rows={2}
          placeholder="Acciones tomadas, contexto, observaciones relevantes..."
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-200 resize-none" />
      </div>

      {/* URL Evidencia — obligatorio */}
      <div className="mb-4">
        <label className="block text-xs font-medium text-gray-600 mb-1">
          Enlace de evidencia <span className="text-red-500">*</span>
        </label>
        <div className={`flex items-center gap-2 border rounded-lg px-3 py-2 focus-within:ring-2 focus-within:ring-blue-200 ${errors.url ? 'border-red-400' : 'border-gray-200'}`}>
          <Link2 size={14} className="text-gray-400 flex-shrink-0" />
          <input
            type="url"
            value={urlEvidencia}
            onChange={e => { setUrlEvidencia(e.target.value); setErrors(v => ({ ...v, url: '' })) }}
            placeholder="https://idexud.udistrital.edu.co/owncloud_ofex/s/..."
            className="flex-1 text-sm outline-none bg-transparent"
          />
        </div>
        {errors.url && <p className="text-xs text-red-500 mt-1">{errors.url}</p>}
      </div>

      {/* Archivo — obligatorio */}
      <div className="mb-5">
        <label className="block text-xs font-medium text-gray-600 mb-1">
          Archivo soporte <span className="text-red-500">*</span>
        </label>
        <div
          className={`border border-dashed rounded-lg p-3 flex items-center gap-3 cursor-pointer hover:bg-gray-50 transition-colors ${errors.archivo ? 'border-red-400 bg-red-50' : 'border-gray-300'}`}
          onClick={() => fileRef.current?.click()}
        >
          <Paperclip size={15} className="text-gray-400 flex-shrink-0" />
          <span className="text-xs text-gray-500 truncate">
            {archivo ? archivo.name : 'Adjuntar PDF, imagen u otro archivo (max. 20 MB)'}
          </span>
          {archivo && (
            <button type="button" className="ml-auto text-gray-300 hover:text-red-400 transition-colors"
              onClick={e => { e.stopPropagation(); setArchivo(null); setErrors(v => ({ ...v, archivo: '' })) }}>
              <XCircle size={15} />
            </button>
          )}
        </div>
        {errors.archivo && <p className="text-xs text-red-500 mt-1">{errors.archivo}</p>}
        <input ref={fileRef} type="file" className="hidden"
          onChange={e => { setArchivo(e.target.files[0] || null); setErrors(v => ({ ...v, archivo: '' })) }} />
      </div>

      <div className="flex items-center gap-2 justify-end">
        <button type="button" onClick={onCancel} className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700 transition-colors">Cancelar</button>
        <button type="submit" disabled={submitting}
          className="px-5 py-2 text-sm font-medium text-white rounded-lg transition-colors disabled:opacity-60"
          style={{ backgroundColor: areaColor }}>
          {submitting ? 'Guardando...' : 'Guardar registro'}
        </button>
      </div>
    </form>
  )
}

// ─── Tarjeta de registro ──────────────────────────────────────────────────────
function RegistroCard({ reg, idx, tipo, areaColor, onDelete, deleting }) {
  const fecha = format(new Date(reg.fecha_registro), "d 'de' MMMM yyyy · HH:mm", { locale: es })
  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-100 bg-gray-50">
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400 font-mono">{fecha}</span>
          {idx === 0 && <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-medium">Ultimo</span>}
        </div>
        <div className="flex items-center gap-2">
          <SemaforoTag semaforo={reg.semaforo} />
          <button onClick={onDelete} disabled={deleting}
            className="p-1 text-gray-300 hover:text-red-400 transition-colors disabled:opacity-40" title="Eliminar registro">
            <Trash2 size={14} />
          </button>
        </div>
      </div>
      <div className="p-4 space-y-3">
        {(reg.valor_numerico !== null && reg.valor_numerico !== undefined) && (
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold" style={{ color: areaColor }}>
              {parseFloat(reg.valor_numerico).toLocaleString('es-CO')}
            </span>
            {tipo === 'porcentaje' && <span className="text-sm text-gray-400 font-medium">%</span>}
          </div>
        )}
        {reg.valor_texto && (
          <p className="text-sm text-gray-700 leading-relaxed bg-gray-50 rounded-lg p-3">{reg.valor_texto}</p>
        )}
        {reg.comentario && (
          <div>
            <p className="text-xs font-medium text-gray-400 mb-1">Comentario</p>
            <p className="text-sm text-gray-600 leading-relaxed">{reg.comentario}</p>
          </div>
        )}
        {reg.url_evidencia && (
          <div>
            <p className="text-xs font-medium text-gray-400 mb-1">Enlace de evidencia</p>
            <a href={reg.url_evidencia} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-800 transition-colors bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg break-all">
              <ExternalLink size={12} className="flex-shrink-0" />
              {reg.url_evidencia.length > 70 ? reg.url_evidencia.slice(0, 70) + '...' : reg.url_evidencia}
            </a>
          </div>
        )}
        {reg.archivo_nombre && (
          <div>
            <p className="text-xs font-medium text-gray-400 mb-1">Soporte adjunto</p>
            <a href={`/uploads/${reg.archivo_path}`} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-800 transition-colors bg-blue-50 px-3 py-1.5 rounded-lg">
              <Download size={12} />{reg.archivo_nombre}
            </a>
          </div>
        )}
      </div>
    </div>
  )
}

function LoadingSkeleton() {
  return (
    <div className="max-w-3xl mx-auto animate-pulse space-y-4">
      <div className="h-4 bg-gray-200 rounded w-32 mb-4" />
      <div className="h-40 bg-gray-200 rounded-xl" />
      <div className="h-8 bg-gray-200 rounded w-48" />
      <div className="space-y-3">
        {[...Array(3)].map((_, i) => <div key={i} className="h-28 bg-gray-200 rounded-xl" />)}
      </div>
    </div>
  )
}
