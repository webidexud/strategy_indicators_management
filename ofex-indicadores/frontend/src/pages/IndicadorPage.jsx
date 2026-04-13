import React, { useEffect, useState, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getIndicador, crearRegistro, eliminarRegistro } from '../utils/api'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import {
  ArrowLeft, Target, Clock, Plus, Paperclip, Trash2,
  Download, ChevronDown, ChevronUp, Info, Link2,
  ExternalLink, TrendingUp, XCircle
} from 'lucide-react'

const SEM = {
  verde:    { label: 'En meta',       cls: 'sem-verde',    dot: '#22c55e' },
  amarillo: { label: 'En riesgo',     cls: 'sem-amarillo', dot: '#eab308' },
  rojo:     { label: 'Fuera de meta', cls: 'sem-rojo',     dot: '#ef4444' },
  sin_dato: { label: 'Sin dato',      cls: 'sem-sin_dato', dot: '#9ca3af' },
}

export default function IndicadorPage() {
  const { indicadorId } = useParams()
  const [indicador, setIndicador] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [showDesc, setShowDesc] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const reload = () => getIndicador(indicadorId).then(d => { setIndicador(d); setLoading(false) })
  useEffect(() => { reload() }, [indicadorId])

  const handleDelete = async (id) => {
    if (!confirm('¿Eliminar este registro?')) return
    setDeletingId(id)
    try { await eliminarRegistro(id); await reload() } finally { setDeletingId(null) }
  }

  if (loading) return (
    <div className="max-w-3xl mx-auto space-y-4 animate-pulse">
      <div className="h-4 rounded w-32" style={{ background: 'var(--bg-tertiary)' }} />
      <div className="h-44 rounded-xl" style={{ background: 'var(--bg-tertiary)' }} />
      <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="h-28 rounded-xl" style={{ background: 'var(--bg-tertiary)' }} />)}</div>
    </div>
  )
  if (!indicador) return <p style={{ color: 'var(--text-muted)' }}>Indicador no encontrado.</p>

  const color = indicador.area?.color_hex || '#185FA5'
  const registros = indicador.registros || []
  const ultimo = registros[0] || null
  const numericos = registros.filter(r => r.valor_numerico != null).slice(0, 10).reverse()
  const tieneGrafica = indicador.tipo_medicion !== 'texto' && numericos.length >= 2

  return (
    <div className="max-w-3xl mx-auto">
      <Link to={`/area/${indicador.area_id}`}
        className="inline-flex items-center gap-1.5 text-sm mb-5 transition-colors hover:underline"
        style={{ color: 'var(--text-muted)' }}>
        <ArrowLeft size={14} />{indicador.area?.nombre}
      </Link>

      {/* Ficha */}
      <div className="card overflow-hidden mb-4">
        <div className="h-1" style={{ backgroundColor: color }} />
        <div className="p-6">
          <div className="flex items-start justify-between gap-3 mb-4">
            <h1 className="text-lg font-bold leading-snug" style={{ color: 'var(--text-primary)' }}>{indicador.nombre}</h1>
            {ultimo && <SemTag s={ultimo.semaforo} />}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-start gap-2 rounded-lg p-3" style={{ background: 'var(--bg-tertiary)' }}>
              <Target size={14} style={{ color: 'var(--text-muted)', marginTop: 2, flexShrink: 0 }} />
              <div>
                <p className="text-xs font-medium mb-0.5" style={{ color: 'var(--text-muted)' }}>Meta</p>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{indicador.meta}</p>
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-lg p-3" style={{ background: 'var(--bg-tertiary)' }}>
              <Clock size={14} style={{ color: 'var(--text-muted)', marginTop: 2, flexShrink: 0 }} />
              <div>
                <p className="text-xs font-medium mb-0.5" style={{ color: 'var(--text-muted)' }}>Frecuencia</p>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{indicador.frecuencia}</p>
              </div>
            </div>
          </div>
          <button onClick={() => setShowDesc(v => !v)}
            className="mt-3 flex items-center gap-1.5 text-xs transition-colors"
            style={{ color: 'var(--text-muted)' }}>
            <Info size={11} />
            {showDesc ? 'Ocultar descripcion' : 'Ver descripcion completa'}
            {showDesc ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
          </button>
          {showDesc && (
            <p className="mt-2 text-sm leading-relaxed rounded-lg p-3" style={{ background: 'var(--accent-light)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
              {indicador.descripcion}
            </p>
          )}
        </div>
      </div>

      {/* Grafica */}
      {tieneGrafica && (
        <div className="card p-5 mb-4">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp size={15} style={{ color }} />
            <h3 className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>Evolucion del indicador</h3>
            <span className="text-xs ml-auto" style={{ color: 'var(--text-muted)' }}>{numericos.length} registros</span>
          </div>
          <MiniChart registros={numericos} color={color} tipo={indicador.tipo_medicion} />
          <SemaforoBar registros={registros.slice(0, 10).reverse()} />
        </div>
      )}

      {/* Header trazabilidad */}
      <div className="flex items-center justify-between mb-3">
        <div>
          <h2 className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>Trazabilidad</h2>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{registros.length} {registros.length === 1 ? 'registro' : 'registros'}</p>
        </div>
        <button onClick={() => setShowForm(v => !v)}
          className="inline-flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-lg text-white transition-opacity hover:opacity-90"
          style={{ background: color }}>
          <Plus size={14} />Nuevo registro
        </button>
      </div>

      {showForm && (
        <RegistroForm indicador={indicador} color={color}
          onSuccess={async () => { setShowForm(false); await reload() }}
          onCancel={() => setShowForm(false)}
          submitting={submitting} setSubmitting={setSubmitting} />
      )}

      {registros.length === 0 ? (
        <div className="card p-12 text-center border-dashed">
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Sin registros aun. Agrega el primero con el boton de arriba.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {registros.map((reg, idx) => (
            <RegCard key={reg.id} reg={reg} idx={idx} tipo={indicador.tipo_medicion}
              color={color} onDelete={() => handleDelete(reg.id)} deleting={deletingId === reg.id} />
          ))}
        </div>
      )}
    </div>
  )
}

function SemTag({ s }) {
  const cfg = SEM[s] || SEM.sin_dato
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full flex-shrink-0 ${cfg.cls}`}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: cfg.dot }} />{cfg.label}
    </span>
  )
}

function MiniChart({ registros, color, tipo }) {
  const vals = registros.map(r => parseFloat(r.valor_numerico))
  const min = Math.min(...vals), max = Math.max(...vals), rng = max - min || 1
  const W = 500, H = 80, p = 14
  const pts = vals.map((v, i) => `${p + (i / (vals.length - 1)) * (W - p * 2)},${H - p - ((v - min) / rng) * (H - p * 2)}`).join(' ')
  const area = `${p},${H - p} ${pts} ${W - p},${H - p}`
  return (
    <div className="mb-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: 80 }}>
        <defs>
          <linearGradient id="cg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.25" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <polygon points={area} fill="url(#cg)" />
        <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {vals.map((v, i) => {
          const x = p + (i / (vals.length - 1)) * (W - p * 2)
          const y = H - p - ((v - min) / rng) * (H - p * 2)
          return (
            <g key={i}>
              <circle cx={x} cy={y} r="3.5" fill="white" stroke={color} strokeWidth="2" />
              <text x={x} y={y - 8} textAnchor="middle" fontSize="9" fill="var(--text-muted)" fontFamily="sans-serif">
                {v % 1 === 0 ? v : v.toFixed(1)}{tipo === 'porcentaje' ? '%' : ''}
              </text>
            </g>
          )
        })}
      </svg>
      <div className="flex justify-between text-xs px-1 mt-1" style={{ color: 'var(--text-muted)' }}>
        {registros.map((r, i) => (
          <span key={i} style={{ width: `${100 / registros.length}%`, textAlign: 'center' }}>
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
      <p className="text-xs mb-1.5" style={{ color: 'var(--text-muted)' }}>Historial de estado</p>
      <div className="flex gap-1">
        {registros.map((r, i) => (
          <div key={i} title={SEM[r.semaforo]?.label}
            className="flex-1 h-3 rounded-sm" style={{ backgroundColor: colors[r.semaforo] }} />
        ))}
      </div>
    </div>
  )
}

function RegistroForm({ indicador, color, onSuccess, onCancel, submitting, setSubmitting }) {
  const [semaforo, setSemaforo] = useState('')
  const [valorNum, setValorNum] = useState('')
  const [valorTxt, setValorTxt] = useState('')
  const [comentario, setComentario] = useState('')
  const [archivo, setArchivo] = useState(null)
  const [url, setUrl] = useState('')
  const [errors, setErrors] = useState({})
  const fileRef = useRef()

  const validate = () => {
    const e = {}
    if (indicador.tipo_medicion === 'texto' && !valorTxt.trim()) e.valor = 'Obligatorio'
    if (indicador.tipo_medicion !== 'texto' && !valorNum) e.valor = 'Obligatorio'
    if (!semaforo) e.semaforo = 'Selecciona un estado'
    if (!url.trim()) e.url = 'Obligatorio'
    else if (!/^https?:\/\/.+/.test(url.trim())) e.url = 'Debe comenzar con https://'
    if (!archivo) e.archivo = 'Adjunta un archivo soporte'
    return e
  }

  const submit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length > 0) { setErrors(errs); return }
    setSubmitting(true)
    try {
      const fd = new FormData()
      fd.append('semaforo', semaforo)
      fd.append('comentario', comentario)
      fd.append('url_evidencia', url.trim())
      if (indicador.tipo_medicion === 'texto') fd.append('valor_texto', valorTxt)
      else fd.append('valor_numerico', valorNum)
      fd.append('archivo', archivo)
      await crearRegistro(indicador.id, fd)
      onSuccess()
    } catch { alert('Error al guardar.') }
    finally { setSubmitting(false) }
  }

  const field = (label, required, err, children) => (
    <div>
      <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {err && <p className="text-xs text-red-500 mt-1">{err}</p>}
    </div>
  )

  const inputCls = (err) => `w-full rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 border ${err ? 'border-red-400 ring-red-100' : 'border-[var(--border)] focus:ring-[var(--accent-light)]'}`

  return (
    <form onSubmit={submit} className="card p-5 mb-4" style={{ borderColor: color + '40', borderWidth: 2 }}>
      <h3 className="font-semibold text-sm mb-5" style={{ color: 'var(--text-primary)' }}>Nuevo registro de avance</h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        {field(
          indicador.tipo_medicion === 'porcentaje' ? 'Valor (%)' : indicador.tipo_medicion === 'numero' ? 'Valor numerico' : 'Descripcion del avance',
          true, errors.valor,
          indicador.tipo_medicion === 'texto'
            ? <textarea rows={3} value={valorTxt} onChange={e => { setValorTxt(e.target.value); setErrors(v => ({...v, valor:''})) }}
                placeholder="Describe el estado actual..." className={inputCls(errors.valor)} style={{ resize: 'none' }} />
            : <input type="number" step="0.01" value={valorNum} onChange={e => { setValorNum(e.target.value); setErrors(v => ({...v, valor:''})) }}
                placeholder={indicador.tipo_medicion === 'porcentaje' ? 'ej. 85.5' : 'ej. 12'} className={inputCls(errors.valor)} />
        )}

        <div>
          <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
            Estado <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(SEM).map(([k, v]) => (
              <button key={k} type="button" onClick={() => { setSemaforo(k); setErrors(e => ({...e, semaforo:''})) }}
                className={`flex items-center gap-1.5 text-xs px-2.5 py-2 rounded-lg border transition-all ${semaforo === k ? v.cls + ' font-medium' : 'border-[var(--border)]'}`}
                style={semaforo !== k ? { color: 'var(--text-secondary)' } : {}}>
                <span className="w-2 h-2 rounded-full" style={{ background: semaforo === k ? v.dot : 'var(--border-strong)' }} />
                {v.label}
              </button>
            ))}
          </div>
          {errors.semaforo && <p className="text-xs text-red-500 mt-1">{errors.semaforo}</p>}
        </div>
      </div>

      {field('Comentario / observaciones', false, null,
        <textarea rows={2} value={comentario} onChange={e => setComentario(e.target.value)}
          placeholder="Acciones tomadas, contexto..." className={inputCls(false)} style={{ resize: 'none' }} />
      )}

      <div className="mt-4">
        {field('Enlace de evidencia', true, errors.url,
          <div className={`flex items-center gap-2 rounded-lg px-3 py-2 border ${errors.url ? 'border-red-400' : 'border-[var(--border)]'} focus-within:ring-2 focus-within:ring-[var(--accent-light)]`}>
            <Link2 size={13} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
            <input type="url" value={url} onChange={e => { setUrl(e.target.value); setErrors(v => ({...v, url:''})) }}
              placeholder="https://idexud.udistrital.edu.co/owncloud_ofex/s/..."
              className="flex-1 text-sm outline-none" style={{ background: 'transparent' }} />
          </div>
        )}
      </div>

      <div className="mt-4">
        {field('Archivo soporte', true, errors.archivo,
          <div onClick={() => fileRef.current?.click()}
            className={`border border-dashed rounded-lg p-3 flex items-center gap-3 cursor-pointer transition-colors ${errors.archivo ? 'border-red-400' : 'border-[var(--border-strong)]'}`}
            style={{ background: errors.archivo ? '#fff1f2' : 'var(--bg-tertiary)' }}>
            <Paperclip size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
            <span className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
              {archivo ? archivo.name : 'Adjuntar PDF, imagen u otro archivo (max. 20 MB)'}
            </span>
            {archivo && <XCircle size={14} style={{ marginLeft: 'auto', color: 'var(--text-muted)', flexShrink: 0 }}
              onClick={e => { e.stopPropagation(); setArchivo(null); setErrors(v => ({...v, archivo:''})) }} />}
          </div>
        )}
        <input ref={fileRef} type="file" className="hidden"
          onChange={e => { setArchivo(e.target.files[0] || null); setErrors(v => ({...v, archivo:''})) }} />
      </div>

      <div className="flex items-center justify-end gap-2 mt-5">
        <button type="button" onClick={onCancel} className="px-4 py-2 text-sm transition-colors" style={{ color: 'var(--text-muted)' }}>Cancelar</button>
        <button type="submit" disabled={submitting}
          className="px-5 py-2 text-sm font-medium text-white rounded-lg transition-opacity hover:opacity-90 disabled:opacity-50"
          style={{ background: color }}>
          {submitting ? 'Guardando...' : 'Guardar registro'}
        </button>
      </div>
    </form>
  )
}

function RegCard({ reg, idx, tipo, color, onDelete, deleting }) {
  const fecha = format(new Date(reg.fecha_registro), "d 'de' MMMM yyyy · HH:mm", { locale: es })
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5" style={{ background: 'var(--bg-tertiary)', borderBottom: '1px solid var(--border)' }}>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>{fecha}</span>
          {idx === 0 && <span className="text-xs px-1.5 py-0.5 rounded font-medium" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>Ultimo</span>}
        </div>
        <div className="flex items-center gap-2">
          <SemTag s={reg.semaforo} />
          <button onClick={onDelete} disabled={deleting}
            className="p-1 rounded transition-colors hover:text-red-500 disabled:opacity-40"
            style={{ color: 'var(--text-muted)' }}>
            <Trash2 size={13} />
          </button>
        </div>
      </div>
      <div className="p-4 space-y-3">
        {reg.valor_numerico != null && (
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-bold" style={{ color }}>{parseFloat(reg.valor_numerico).toLocaleString('es-CO')}</span>
            {tipo === 'porcentaje' && <span className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>%</span>}
          </div>
        )}
        {reg.valor_texto && <p className="text-sm leading-relaxed rounded-lg p-3" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}>{reg.valor_texto}</p>}
        {reg.comentario && (
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>Comentario</p>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{reg.comentario}</p>
          </div>
        )}
        {reg.url_evidencia && (
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>Enlace de evidencia</p>
            <a href={reg.url_evidencia} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-colors hover:opacity-80 break-all"
              style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
              <ExternalLink size={11} className="flex-shrink-0" />
              {reg.url_evidencia.length > 70 ? reg.url_evidencia.slice(0, 70) + '...' : reg.url_evidencia}
            </a>
          </div>
        )}
        {reg.archivo_nombre && (
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>Soporte adjunto</p>
            <a href={`/uploads/${reg.archivo_path}`} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-colors hover:opacity-80"
              style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
              <Download size={11} />{reg.archivo_nombre}
            </a>
          </div>
        )}
      </div>
    </div>
  )
}
