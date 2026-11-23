import { useState, useEffect, useMemo } from 'react'
import {
  Search,
  CheckCircle2,
  Clock,
  Wallet,
  Filter,
  RefreshCw
} from 'lucide-react'
import { pensionesService } from '../../services/pensionesService'

const MESES = {
  3: 'Marzo',
  4: 'Abril',
  5: 'Mayo',
  6: 'Junio',
  7: 'Julio',
  8: 'Agosto',
  9: 'Septiembre',
  10: 'Octubre',
  11: 'Noviembre',
  12: 'Diciembre'
}

export default function GestionPensiones() {
  const [pensiones, setPensiones] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Filtros
  const [mesFiltro, setMesFiltro] = useState(11) // Noviembre por defecto
  const [estadoFiltro, setEstadoFiltro] = useState('TODOS')
  const [busqueda, setBusqueda] = useState('')

  useEffect(() => {
    cargarPensiones()
  }, [])

  const cargarPensiones = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await pensionesService.getTodasLasPensiones(2026)
      setPensiones(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const pensionesFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase()

    return pensiones.filter((p) => {
      if (mesFiltro !== 'TODOS' && Number(p.mes) !== Number(mesFiltro)) return false
      if (estadoFiltro !== 'TODOS' && p.estado !== estadoFiltro) return false

      if (q) {
        const nombrePadre = `${p.apoderados?.usuarios?.nombre || ''} ${p.apoderados?.usuarios?.apellido || ''}`.toLowerCase()
        const dniPadre = (p.apoderados?.usuarios?.dni || '').toLowerCase()
        const hijos = (p.detalle_hijos || '').toLowerCase()
        const operacion = (p.codigo_operacion || '').toLowerCase()

        return (
          nombrePadre.includes(q) ||
          dniPadre.includes(q) ||
          hijos.includes(q) ||
          operacion.includes(q)
        )
      }

      return true
    })
  }, [pensiones, mesFiltro, estadoFiltro, busqueda])

  // KPIs calculados sobre el mes seleccionado
  const resumenMes = useMemo(() => {
    const base =
      mesFiltro === 'TODOS'
        ? pensiones
        : pensiones.filter((p) => Number(p.mes) === Number(mesFiltro))

    const canceladas = base.filter((p) => p.estado === 'CANCELADO')
    const pendientes = base.filter((p) => p.estado === 'PENDIENTE')
    const totalRecaudado = canceladas.reduce((acc, p) => acc + Number(p.monto || 0), 0)

    return {
      totalRecaudado,
      cantCanceladas: canceladas.length,
      cantPendientes: pendientes.length
    }
  }, [pensiones, mesFiltro])

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Control de Pensiones</h1>
          <p className="text-sm text-slate-500">
            Supervisión de mensualidades consolidadas por familia • Año 2026
          </p>
        </div>

        <button
          type="button"
          onClick={cargarPensiones}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 shadow-2xs cursor-pointer self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Actualizar</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700 font-medium">
          {error}
        </div>
      )}

      {/* 3 KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-400">
              Recaudado ({mesFiltro === 'TODOS' ? 'Año 2026' : MESES[mesFiltro]})
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-extrabold font-mono text-slate-900 mt-3">
            S/ {resumenMes.totalRecaudado.toFixed(2)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Ingresos confirmados en el periodo</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-400">Pensiones Canceladas</span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-extrabold font-mono text-emerald-600 mt-3">
            {resumenMes.cantCanceladas}
          </p>
          <p className="text-xs text-slate-500 mt-1">Familias al día en este periodo</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-400">Pensiones Pendientes</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-extrabold font-mono text-amber-600 mt-3">
            {resumenMes.cantPendientes}
          </p>
          <p className="text-xs text-slate-500 mt-1">Familias con cuota por pagar</p>
        </div>
      </div>

      {/* Barra de Filtros y Buscador Dual (Padre o Alumno) */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre o DNI del padre, nombre del alumno o N° operación..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 px-2">
            <Filter className="w-3.5 h-3.5" />
            <span>Filtros:</span>
          </div>

          <select
            value={mesFiltro}
            onChange={(e) => setMesFiltro(e.target.value === 'TODOS' ? 'TODOS' : Number(e.target.value))}
            className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:border-blue-500"
          >
            <option value="TODOS">Todos los meses</option>
            {Object.entries(MESES).map(([num, nombre]) => (
              <option key={num} value={num}>
                {nombre} 2026
              </option>
            ))}
          </select>

          <select
            value={estadoFiltro}
            onChange={(e) => setEstadoFiltro(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:border-blue-500"
          >
            <option value="TODOS">Todos los estados</option>
            <option value="CANCELADO">Cancelados</option>
            <option value="PENDIENTE">Pendientes</option>
          </select>
        </div>
      </div>

      {/* Tabla de Resultados */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500">Cargando registros de pensiones...</div>
        ) : pensionesFiltradas.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            No se encontraron registros con los filtros aplicados.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-3.5 px-4">Apoderado</th>
                  <th className="py-3.5 px-4">Estudiante(s) Cubierto(s)</th>
                  <th className="py-3.5 px-4">Periodo</th>
                  <th className="py-3.5 px-4">Monto</th>
                  <th className="py-3.5 px-4">Método / Operación</th>
                  <th className="py-3.5 px-4">Fecha Pago</th>
                  <th className="py-3.5 px-4 text-right">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {pensionesFiltradas.map((p) => {
                  const nombrePadre = `${p.apoderados?.usuarios?.nombre || ''} ${p.apoderados?.usuarios?.apellido || ''}`.trim()
                  const isCancelado = p.estado === 'CANCELADO'

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-slate-900">{nombrePadre || 'Sin nombre'}</p>
                        <p className="text-[11px] font-mono text-slate-500">
                          DNI: {p.apoderados?.usuarios?.dni || '—'}
                        </p>
                      </td>

                      <td className="py-3.5 px-4">
                        <p className="font-medium text-slate-800">{p.detalle_hijos}</p>
                        <span className="text-[11px] text-slate-400">
                          {p.cantidad_hijos} {p.cantidad_hijos === 1 ? 'alumno' : 'alumnos'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-semibold text-slate-700">
                        {MESES[p.mes]} {p.anio}
                      </td>

                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                        S/ {Number(p.monto).toFixed(2)}
                      </td>

                      <td className="py-3.5 px-4">
                        {isCancelado ? (
                          <div>
                            <p className="font-semibold text-slate-800">{p.metodo_pago}</p>
                            <p className="text-[11px] font-mono text-slate-500">{p.codigo_operacion}</p>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 font-mono text-slate-600">
                        {p.fecha_pago
                          ? new Date(p.fecha_pago).toLocaleDateString('es-PE')
                          : '—'}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                            isCancelado
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {isCancelado ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" /> Cancelado
                            </>
                          ) : (
                            <>
                              <Clock className="w-3.5 h-3.5" /> Pendiente
                            </>
                          )}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}