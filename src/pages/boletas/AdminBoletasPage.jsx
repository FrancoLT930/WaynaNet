import { useState, useEffect, useMemo } from 'react'
import {
  FileText,
  Upload,
  Eye,
  Download,
  RefreshCw,
  Trash2,
  Search,
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  X,
  Clock,
  Users,
  History
} from 'lucide-react'
import { boletasService } from '../../services/boletasService'

const MESES = [
  { id: 1, nombre: 'Enero' },
  { id: 2, nombre: 'Febrero' },
  { id: 3, nombre: 'Marzo' },
  { id: 4, nombre: 'Abril' },
  { id: 5, nombre: 'Mayo' },
  { id: 6, nombre: 'Junio' },
  { id: 7, nombre: 'Julio' },
  { id: 8, nombre: 'Agosto' },
  { id: 9, nombre: 'Septiembre' },
  { id: 10, nombre: 'Octubre' },
  { id: 11, nombre: 'Noviembre' },
  { id: 12, nombre: 'Diciembre' }
]

const nombreMes = (m) => MESES.find((item) => item.id === Number(m))?.nombre || `Mes ${m}`

export default function AdminBoletasPage() {
  const hoy = new Date()
  const anioActual = hoy.getFullYear()
  const mesActual = hoy.getMonth() + 1

  const aniosDisponibles = useMemo(() => {
    const lista = []
    for (let a = anioActual + 1; a >= anioActual - 3; a--) lista.push(a)
    return lista
  }, [anioActual])

  // Pestaña activa: 'GESTION' (periodo mensual) | 'HISTORIAL' (todas las boletas)
  const [vistaActiva, setVistaActiva] = useState('GESTION')

  // Filtros de periodo
  const [anioSeleccionado, setAnioSeleccionado] = useState(anioActual)
  const [mesSeleccionado, setMesSeleccionado] = useState(mesActual)

  // Datos y estados de UI
  const [personalEstado, setPersonalEstado] = useState([])
  const [historialCompleto, setHistorialCompleto] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState(null)

  // Filtros de búsqueda
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('TODOS') // TODOS | PUBLICADOS | PENDIENTES
  const [filtroHistorialAnio, setFiltroHistorialAnio] = useState('TODOS')

  // Modal subir / reemplazar PDF
  const [modalSubida, setModalSubida] = useState(null) // { trabajador, esReemplazo, anio, mes }
  const [archivoPDF, setArchivoPDF] = useState(null)
  const [subiendo, setSubiendo] = useState(false)

  // Modal eliminar boleta
  const [boletaAEliminar, setBoletaAEliminar] = useState(null) // { boleta, trabajadorNombre, periodoTexto }
  const [eliminando, setEliminando] = useState(false)

  // Acción de archivo en curso (para evitar doble clic)
  const [procesandoId, setProcesandoId] = useState(null)

  useEffect(() => {
    if (vistaActiva === 'GESTION') {
      cargarGestionMensual()
    } else {
      cargarHistorialCompleto()
    }
  }, [vistaActiva, anioSeleccionado, mesSeleccionado])

  const cargarGestionMensual = async () => {
    try {
      setLoading(true)
      const data = await boletasService.getEstadoMensualPersonal(anioSeleccionado, mesSeleccionado)
      setPersonalEstado(data)
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setLoading(false)
    }
  }

  const cargarHistorialCompleto = async () => {
    try {
      setLoading(true)
      const data = await boletasService.getHistorialCompletoAdmin()
      setHistorialCompleto(data)
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setLoading(false)
    }
  }

  // --- Acciones PDF ---
  const handleVerPDF = async (boleta) => {
    try {
      setProcesandoId(boleta.id)
      const url = await boletasService.getUrlTemporalPDF(boleta.url_pdf, { descargar: false })
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setProcesandoId(null)
    }
  }

  const handleDescargarPDF = async (boleta, nombreTrabajador = 'trabajador') => {
    try {
      setProcesandoId(boleta.id)
      const nombreLimpio = nombreTrabajador.replace(/[^a-zA-Z0-9_-]/g, '_')
      const nombreArchivo = `Boleta_${nombreLimpio}_${nombreMes(boleta.mes)}_${boleta.anio}.pdf`
      const url = await boletasService.getUrlTemporalPDF(boleta.url_pdf, {
        descargar: true,
        nombreDescarga: nombreArchivo
      })
      const link = document.createElement('a')
      link.href = url
      link.download = nombreArchivo
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setProcesandoId(null)
    }
  }

  const abrirModalSubida = (item, esReemplazo = false) => {
    setArchivoPDF(null)
    setModalSubida({
      trabajadorId: item.trabajador_id,
      trabajadorNombre: item.nombreCorto || item.trabajadorNombre,
      cargo: item.cargo,
      esReemplazo,
      anio: item.anio || anioSeleccionado,
      mes: item.mes || mesSeleccionado
    })
  }

  const handleConfirmarSubida = async (e) => {
    e.preventDefault()
    if (!modalSubida || !archivoPDF) return

    try {
      setSubiendo(true)
      setMessage(null)
      await boletasService.publicarOReemplazarBoleta({
        trabajadorId: modalSubida.trabajadorId,
        anio: modalSubida.anio,
        mes: modalSubida.mes,
        file: archivoPDF
      })

      setMessage({
        type: 'success',
        text: modalSubida.esReemplazo
          ? `Boleta de ${modalSubida.trabajadorNombre} reemplazada correctamente.`
          : `Boleta de ${modalSubida.trabajadorNombre} publicada correctamente.`
      })
      setModalSubida(null)
      setArchivoPDF(null)

      if (vistaActiva === 'GESTION') {
        cargarGestionMensual()
      } else {
        cargarHistorialCompleto()
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setSubiendo(false)
    }
  }

  const handleConfirmarEliminacion = async () => {
    if (!boletaAEliminar?.boleta) return
    try {
      setEliminando(true)
      setMessage(null)
      await boletasService.eliminarBoleta(boletaAEliminar.boleta)
      setMessage({ type: 'success', text: 'Boleta eliminada correctamente.' })
      setBoletaAEliminar(null)

      if (vistaActiva === 'GESTION') {
        cargarGestionMensual()
      } else {
        cargarHistorialCompleto()
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setEliminando(false)
    }
  }

  // --- Métricas y filtros ---
  const totalActivos = personalEstado.length
  const totalPublicados = personalEstado.filter((p) => Boolean(p.boleta)).length
  const totalPendientes = totalActivos - totalPublicados

  const personalFiltrado = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return personalEstado.filter((item) => {
      const coincideTexto =
        !q ||
        item.nombreCompleto.toLowerCase().includes(q) ||
        item.dni.toLowerCase().includes(q) ||
        item.cargo.toLowerCase().includes(q)

      const coincideEstado =
        filtroEstado === 'TODOS' ||
        (filtroEstado === 'PUBLICADOS' && Boolean(item.boleta)) ||
        (filtroEstado === 'PENDIENTES' && !item.boleta)

      return coincideTexto && coincideEstado
    })
  }, [personalEstado, busqueda, filtroEstado])

  const historialFiltrado = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return historialCompleto.filter((b) => {
      const coincideTexto =
        !q ||
        b.trabajadorNombre.toLowerCase().includes(q) ||
        b.dni.toLowerCase().includes(q) ||
        b.cargo.toLowerCase().includes(q)

      const coincideAnio =
        filtroHistorialAnio === 'TODOS' || Number(b.anio) === Number(filtroHistorialAnio)

      return coincideTexto && coincideAnio
    })
  }, [historialCompleto, busqueda, filtroHistorialAnio])

  return (
    <div className="space-y-6 p-6 max-w-350 mx-auto">
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Boletas de Pago</h1>
          <p className="text-sm text-slate-500">
            Publicación y gestión de boletas en PDF para docentes y personal administrativo
          </p>
        </div>

        {/* Selector de Vista: Gestión Mensual vs Historial Completo */}
        <div className="flex bg-slate-100 p-1 rounded-xl w-max border border-slate-200/70">
          <button
            onClick={() => setVistaActiva('GESTION')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              vistaActiva === 'GESTION'
                ? 'bg-white shadow-xs text-blue-700'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="h-4 w-4" />
            <span>Gestión por Periodo</span>
          </button>
          <button
            onClick={() => setVistaActiva('HISTORIAL')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              vistaActiva === 'HISTORIAL'
                ? 'bg-white shadow-xs text-blue-700'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <History className="h-4 w-4" />
            <span>Historial Completo</span>
          </button>
        </div>
      </div>

      {message && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between gap-3 text-xs font-bold ${
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          <div className="flex items-center gap-3">
            {message.type === 'success' ? (
              <CheckCircle className="h-5 w-5 shrink-0" />
            ) : (
              <AlertCircle className="h-5 w-5 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
          <button onClick={() => setMessage(null)}>
            <X className="h-4 w-4 opacity-50 hover:opacity-100 cursor-pointer" />
          </button>
        </div>
      )}

      {vistaActiva === 'GESTION' ? (
        <>
          {/* Tarjetas Resumen del Periodo */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase">Personal Activo</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">{totalActivos}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Users className="h-5 w-5" />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase">
                  Publicadas ({nombreMes(mesSeleccionado)})
                </p>
                <p className="text-2xl font-extrabold text-emerald-600 mt-1">{totalPublicados}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle className="h-5 w-5" />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase">Pendientes de Subir</p>
                <p className="text-2xl font-extrabold text-amber-600 mt-1">{totalPendientes}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Clock className="h-5 w-5" />
              </div>
            </div>
          </div>

          {/* Barra de Filtros */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-col lg:flex-row gap-4 lg:items-end justify-between">
            <div className="flex flex-wrap gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Año</label>
                <select
                  value={anioSeleccionado}
                  onChange={(e) => setAnioSeleccionado(Number(e.target.value))}
                  className="px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-600"
                >
                  {aniosDisponibles.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Mes</label>
                <select
                  value={mesSeleccionado}
                  onChange={(e) => setMesSeleccionado(Number(e.target.value))}
                  className="px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-600"
                >
                  {MESES.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Estado</label>
                <div className="flex bg-slate-100 p-1 rounded-xl">
                  {[
                    { id: 'TODOS', label: 'Todos' },
                    { id: 'PUBLICADOS', label: 'Publicados' },
                    { id: 'PENDIENTES', label: 'Pendientes' }
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setFiltroEstado(tab.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        filtroEstado === tab.id
                          ? 'bg-white shadow-2xs text-blue-700'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar por nombre, DNI o cargo..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:bg-white focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          {/* Tabla de Personal y Estado de Boleta */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            {loading ? (
              <div className="p-12 text-center text-slate-500 font-medium text-sm">
                Cargando boletas de {nombreMes(mesSeleccionado)} {anioSeleccionado}...
              </div>
            ) : personalFiltrado.length === 0 ? (
              <div className="p-12 text-center text-slate-400">
                <FileText className="h-10 w-10 mx-auto text-slate-300 mb-2" />
                <p className="text-sm font-bold text-slate-600">No se encontraron trabajadores</p>
                <p className="text-xs mt-1">Prueba cambiando los filtros o el término de búsqueda.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                      <th className="py-3.5 px-4">Trabajador</th>
                      <th className="py-3.5 px-4">DNI</th>
                      <th className="py-3.5 px-4">Cargo / Rol</th>
                      <th className="py-3.5 px-4">Estado ({nombreMes(mesSeleccionado)})</th>
                      <th className="py-3.5 px-4 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {personalFiltrado.map((item) => {
                      const publicada = Boolean(item.boleta)
                      const busy = procesandoId === item.boleta?.id

                      return (
                        <tr key={item.trabajador_id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-4 font-bold text-slate-900">{item.nombreCompleto}</td>
                          <td className="py-3.5 px-4 font-medium text-slate-600">{item.dni}</td>
                          <td className="py-3.5 px-4">
                            <span className="font-semibold text-slate-800 block">{item.cargo}</span>
                            <span className="text-[10px] font-bold text-slate-400 uppercase">
                              {item.rolNombre === 'PROFESOR' ? 'Docente' : 'Administrativo'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            {publicada ? (
                              <div className="space-y-0.5">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-[11px]">
                                  <CheckCircle className="h-3.5 w-3.5" />
                                  Publicado
                                </span>
                                {item.boleta.fecha_emision && (
                                  <span className="block text-[10px] text-slate-400 pl-1">
                                    Emitida: {item.boleta.fecha_emision}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 font-bold text-[11px]">
                                <Clock className="h-3.5 w-3.5" />
                                Pendiente
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center justify-end gap-2">
                              {!publicada ? (
                                <button
                                  onClick={() => abrirModalSubida(item, false)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer"
                                >
                                  <Upload className="h-3.5 w-3.5" />
                                  Subir PDF
                                </button>
                              ) : (
                                <>
                                  <button
                                    disabled={busy}
                                    onClick={() => handleVerPDF(item.boleta)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-[11px] disabled:opacity-50 cursor-pointer"
                                    title="Ver PDF"
                                  >
                                    <Eye className="h-3.5 w-3.5 text-blue-600" />
                                    Ver
                                  </button>
                                  <button
                                    disabled={busy}
                                    onClick={() => handleDescargarPDF(item.boleta, item.nombreCorto)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-[11px] disabled:opacity-50 cursor-pointer"
                                    title="Descargar PDF"
                                  >
                                    <Download className="h-3.5 w-3.5 text-emerald-600" />
                                    Descargar
                                  </button>
                                  <button
                                    disabled={busy}
                                    onClick={() => abrirModalSubida(item, true)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50/70 hover:bg-amber-100 text-amber-800 font-bold text-[11px] disabled:opacity-50 cursor-pointer"
                                    title="Reemplazar archivo PDF"
                                  >
                                    <RefreshCw className="h-3.5 w-3.5" />
                                    Reemplazar
                                  </button>
                                  <button
                                    disabled={busy}
                                    onClick={() =>
                                      setBoletaAEliminar({
                                        boleta: item.boleta,
                                        trabajadorNombre: item.nombreCorto,
                                        periodoTexto: `${nombreMes(mesSeleccionado)} ${anioSeleccionado}`
                                      })
                                    }
                                    className="p-1.5 rounded-lg border border-red-200 bg-red-50/70 hover:bg-red-100 text-red-600 disabled:opacity-50 cursor-pointer"
                                    title="Eliminar boleta"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : (
        /* VISTA SECUNDARIA: HISTORIAL COMPLETO SIN LÍMITE DE 3 MESES */
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-4 sm:items-center justify-between">
            <div className="flex items-center gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Filtrar por Año</label>
                <select
                  value={filtroHistorialAnio}
                  onChange={(e) => setFiltroHistorialAnio(e.target.value)}
                  className="px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-600"
                >
                  <option value="TODOS">Todos los años</option>
                  {aniosDisponibles.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              <div className="pt-4 text-xs font-bold text-slate-500">
                {historialFiltrado.length} registros en archivo histórico
              </div>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar trabajador o DNI..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:bg-white focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            {loading ? (
              <div className="p-12 text-center text-slate-500 font-medium text-sm">
                Cargando historial completo...
              </div>
            ) : historialFiltrado.length === 0 ? (
              <div className="p-12 text-center text-slate-400">
                <History className="h-10 w-10 mx-auto text-slate-300 mb-2" />
                <p className="text-sm font-bold text-slate-600">No hay boletas registradas</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                      <th className="py-3.5 px-4">Periodo</th>
                      <th className="py-3.5 px-4">Trabajador</th>
                      <th className="py-3.5 px-4">DNI</th>
                      <th className="py-3.5 px-4">Cargo</th>
                      <th className="py-3.5 px-4">Fecha Emisión</th>
                      <th className="py-3.5 px-4 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {historialFiltrado.map((b) => {
                      const busy = procesandoId === b.id
                      return (
                        <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-4 font-extrabold text-blue-700">
                            {nombreMes(b.mes)} {b.anio}
                          </td>
                          <td className="py-3.5 px-4 font-bold text-slate-900">{b.trabajadorNombre}</td>
                          <td className="py-3.5 px-4 text-slate-600">{b.dni}</td>
                          <td className="py-3.5 px-4 text-slate-700">{b.cargo}</td>
                          <td className="py-3.5 px-4 text-slate-500">{b.fecha_emision || '—'}</td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                disabled={busy}
                                onClick={() => handleVerPDF(b)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-[11px] disabled:opacity-50 cursor-pointer"
                              >
                                <Eye className="h-3.5 w-3.5 text-blue-600" />
                                Ver
                              </button>
                              <button
                                disabled={busy}
                                onClick={() => handleDescargarPDF(b, b.trabajadorNombre)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-[11px] disabled:opacity-50 cursor-pointer"
                              >
                                <Download className="h-3.5 w-3.5 text-emerald-600" />
                                Descargar
                              </button>
                              <button
                                disabled={busy}
                                onClick={() =>
                                  setBoletaAEliminar({
                                    boleta: b,
                                    trabajadorNombre: b.trabajadorNombre,
                                    periodoTexto: `${nombreMes(b.mes)} ${b.anio}`
                                  })
                                }
                                className="p-1.5 rounded-lg border border-red-200 bg-red-50/70 hover:bg-red-100 text-red-600 disabled:opacity-50 cursor-pointer"
                                title="Eliminar boleta"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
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
      )}

      {/* MODAL: Subir o Reemplazar PDF */}
      {modalSubida && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="text-sm font-bold text-slate-900">
                {modalSubida.esReemplazo ? 'Reemplazar Boleta PDF' : 'Publicar Boleta PDF'}
              </h3>
              <button
                onClick={() => setModalSubida(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmarSubida} className="p-5 space-y-4">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                <p className="text-xs font-extrabold text-slate-900">{modalSubida.trabajadorNombre}</p>
                <p className="text-[11px] text-slate-500">
                  {modalSubida.cargo} • Periodo:{' '}
                  <span className="font-bold text-blue-700">
                    {nombreMes(modalSubida.mes)} {modalSubida.anio}
                  </span>
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5">
                  Seleccionar Archivo (Solo PDF)
                </label>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  required
                  onChange={(e) => setArchivoPDF(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-700 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 border border-slate-300 rounded-xl p-1.5 cursor-pointer"
                />
                {archivoPDF && (
                  <p className="text-[11px] font-semibold text-emerald-700 mt-1.5">
                    Archivo listo: {archivoPDF.name} ({(archivoPDF.size / 1024).toFixed(0)} KB)
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  disabled={subiendo}
                  onClick={() => setModalSubida(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={subiendo || !archivoPDF}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/20 disabled:opacity-50 transition-all cursor-pointer"
                >
                  {subiendo
                    ? 'Subiendo...'
                    : modalSubida.esReemplazo
                    ? 'Reemplazar Boleta'
                    : 'Publicar Boleta'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Eliminar Boleta */}
      {boletaAEliminar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-sm w-full p-6 space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900">¿Eliminar boleta publicada?</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Se eliminará el PDF y el registro de{' '}
                  <span className="font-bold text-slate-900">{boletaAEliminar.trabajadorNombre}</span>{' '}
                  correspondiente a{' '}
                  <span className="font-bold text-slate-900">{boletaAEliminar.periodoTexto}</span>.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={eliminando}
                onClick={() => setBoletaAEliminar(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                Mantener
              </button>
              <button
                type="button"
                disabled={eliminando}
                onClick={handleConfirmarEliminacion}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {eliminando ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}